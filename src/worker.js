import { isValidUuid, parseProxyEndpoint } from "./security.js";

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}

function readiness(env) {
  const vlessConfigured = isValidUuid(env.VLESS_UUID);
  const trojanConfigured = typeof env.TROJAN_PASSWORD === "string" &&
    env.TROJAN_PASSWORD.length >= 24 &&
    env.TROJAN_PASSWORD.length <= 512;
  const proxyConfigured = !env.PROXYIP || parseProxyEndpoint(env.PROXYIP) !== null;

  return {
    ready: false,
    phase: "protocol-implementation",
    credentials: {
      vless: vlessConfigured ? "configured" : "missing_or_invalid",
      trojan: trojanConfigured ? "configured" : "missing_or_invalid",
    },
    proxyip: env.PROXYIP
      ? (proxyConfigured ? "valid_format_unverified_reachability" : "invalid")
      : "not_configured_optional",
    reason: "Protocol data-plane handlers are not enabled in this clean-room scaffold.",
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/health") {
      return json({ ok: true, service: "adnani-cloudflare-vless-trojan", mode: "clean-room-scaffold" });
    }

    if (request.method === "GET" && url.pathname === "/ready") {
      const state = readiness(env);
      return json(state, state.ready ? 200 : 503);
    }

    if (request.method === "GET" && url.pathname === "/") {
      return json({
        service: "ADNANI Cloudflare VLESS/Trojan",
        status: "scaffold_only",
        endpoints: ["/health", "/ready"],
        protocols: { vless: "not_enabled", trojan: "not_enabled" },
      });
    }

    return json({ error: "not_found" }, 404);
  },
};

export { readiness };
