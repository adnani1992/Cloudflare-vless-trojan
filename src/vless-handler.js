import { parseVlessRequest } from "./protocol-vless.js";
import { isValidUuid } from "./security.js";

function json(body, status) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

async function toBytes(data) {
  if (data instanceof ArrayBuffer) return new Uint8Array(data);
  if (ArrayBuffer.isView(data)) return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  if (typeof Blob !== "undefined" && data instanceof Blob) return new Uint8Array(await data.arrayBuffer());
  return null;
}

function appendBytes(left, right) {
  const result = new Uint8Array(left.length + right.length);
  result.set(left);
  result.set(right, left.length);
  return result;
}

export async function handleVlessUpgrade(request, env, ctx, connectSocket, PairImpl = globalThis.WebSocketPair) {
  if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
    return json({ error: "websocket_upgrade_required" }, 426);
  }
  if (env.VLESS_ENABLED !== "true" || env.VLESS_E2E_VERIFIED !== "true" || !isValidUuid(env.VLESS_UUID)) {
    return json({ error: "vless_staging_disabled" }, 503);
  }
  if (typeof PairImpl !== "function") return json({ error: "websocket_runtime_unavailable" }, 503);

  const pair = new PairImpl();
  const [client, server] = Object.values(pair);
  server.accept({ allowHalfOpen: true });

  let state = "handshake";
  let buffered = new Uint8Array(0);
  let socket;
  let writer;
  let reader;
  let queue = Promise.resolve();

  async function closeUpstream() {
    const tasks = [];
    if (writer) tasks.push(writer.close().catch(() => {}));
    if (reader) tasks.push(reader.cancel().catch(() => {}));
    if (socket) tasks.push(socket.close().catch(() => {}));
    await Promise.allSettled(tasks);
  }

  async function shutdown(code = 1000, reason = "closed") {
    if (state === "closed") return;
    state = "closed";
    try { server.close(code, reason); } catch {}
    await closeUpstream();
  }

  async function pumpUpstream() {
    try {
      while (state === "open") {
        const { done, value } = await reader.read();
        if (done) break;
        if (state === "open" && server.readyState === 1) server.send(value);
      }
      await shutdown(1000, "upstream_closed");
    } catch {
      await shutdown(1011, "upstream_error");
    }
  }

  async function processMessage(data) {
    const chunk = await toBytes(data);
    if (!chunk || chunk.length === 0) {
      await shutdown(1008, "binary_vless_frames_required");
      return;
    }

    if (state === "handshake") {
      if (buffered.length + chunk.length > 4096) {
        await shutdown(1009, "handshake_too_large");
        return;
      }
      buffered = appendBytes(buffered, chunk);
      const parsed = parseVlessRequest(buffered, env.VLESS_UUID);
      if (parsed.status === "incomplete") return;
      if (parsed.status !== "ok") {
        await shutdown(1008, "invalid_vless_handshake");
        return;
      }

      state = "connecting";
      socket = connectSocket({ hostname: parsed.host, port: parsed.port }, { allowHalfOpen: true });
      await socket.opened;
      writer = socket.writable.getWriter();
      reader = socket.readable.getReader();
      server.send(parsed.responseHeader);
      if (parsed.initialPayload.length) await writer.write(parsed.initialPayload);
      state = "open";
      ctx.waitUntil(pumpUpstream());
      return;
    }

    if (state === "open") await writer.write(chunk);
  }

  server.addEventListener("message", (event) => {
    queue = queue.then(() => processMessage(event.data)).catch(() => shutdown(1011, "proxy_error"));
    ctx.waitUntil(queue);
  });
  server.addEventListener("close", () => {
    if (state !== "closed") {
      state = "closed";
      ctx.waitUntil(closeUpstream());
    }
  });
  server.addEventListener("error", () => {
    ctx.waitUntil(shutdown(1011, "websocket_error"));
  });

  return new Response(null, { status: 101, webSocket: client });
}
