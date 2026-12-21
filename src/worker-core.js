import { isValidUuid, parseProxyEndpoint } from "./security.js";
import { handleVlessUpgrade } from "./vless-handler.js";

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" },
  });
}

export function readiness(env) {
  const vlessConfigured = isValidUuid(env.VLESS_UUID);
  const vlessEnabled = env.VLESS_ENABLED === "true";
  const e2eVerified = env.VLESS_E2E_VERIFIED === "true";
  const trojanConfigured = typeof env.TROJAN_PASSWORD === "string" && env.TROJAN_PASSWORD.length >= 24 && env.TROJAN_PASSWORD.length <= 512;
  const proxyConfigured = !env.PROXYIP || parseProxyEndpoint(env.PROXYIP) !== null;
  const ready = vlessConfigured && vlessEnabled && e2eVerified;
  return {
    ready,
    phase: ready ? "vless_tcp_websocket" : "staging_disabled",
    credentials: {
      vless: vlessConfigured ? "configured" : "missing_or_invalid",
      trojan: trojanConfigured ? "configured_but_not_implemented" : "not_configured_or_not_implemented",
    },
    vless_enabled: vlessEnabled,
    vless_e2e_verified: e2eVerified,
    proxyip: env.PROXYIP ? (proxyConfigured ? "valid_format_unverified_reachability" : "invalid") : "not_configured_optional",
    reason: ready ? "VLESS TCP over WebSocket is enabled after explicit end-to-end verification." : "VLESS remains disabled until a private UUID is configured, the staging flag is enabled, and an end-to-end test is verified.",
  };
}

export function createWorker(connectSocket, PairImpl = globalThis.WebSocketPair) {
  return {
    async fetch(request, env, ctx) {
      const url = new URL(request.url);
      if (request.method === "GET" && url.pathname === "/health") {
        return json({ ok: true, service: "adnani-cloudflare-vless-trojan", mode: "clean-room-vless-tcp-ws-staging" });
      }
      if (request.method === "GET" && url.pathname === "/ready") {
        const state = readiness(env);
        return json(state, state.ready ? 200 : 503);
      }
      if (request.method === "GET" && url.pathname === "/") {
        return json({
          service: "ADNANI Cloudflare VLESS/Trojan",
          status: "staging",
          endpoints: ["/health", "/ready", env.VLESS_PATH || "/vless"],
          protocols: { vless: "tcp_websocket_staging_gate", trojan: "not_enabled" },
        });
      }
      if (url.pathname === (env.VLESS_PATH || "/vless")) {
        return handleVlessUpgrade(request, env, ctx, connectSocket, PairImpl);
      }
      return json({ error: "not_found" }, 404);
    },
  };
}
