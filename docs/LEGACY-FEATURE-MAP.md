# Legacy feature map and compatibility checklist

Date: 2026-12-21
Source reviewed: repository README on work/independent-audit-2026-12-21

This document records documented behavior that a replacement must preserve or explicitly mark as changed. It is not a claim that the current deployment is active.

## Deployment modes documented by the legacy README

### Cloudflare Workers
- VLESS over WebSocket with TLS.
- Trojan over WebSocket with TLS.
- VLESS over WebSocket without TLS.
- Trojan over WebSocket without TLS.
- README says Workers mode requires a custom domain.

### Cloudflare Pages
- VLESS over WebSocket with TLS.
- Trojan over WebSocket with TLS.

### Published client formats
- Single-node share links.
- Aggregated generic node links and subscriptions.
- sing-box subscription output.
- Clash subscription output.

## Configuration controls documented by the README

### VLESS
- UUID credential.
- Optional global ProxyIP.
- Optional per-node ProxyIP path override.
- Optional preferred IP/domain entries and matching ports for generated subscription nodes.

### Trojan
- Password credential.
- Optional global ProxyIP.
- Optional per-node ProxyIP path override.
- Optional preferred IP/domain entries and matching ports for generated subscription nodes.

### ProxyIP behavior
- README documents IPv4, IPv6, and hostname forms, with optional explicit port.
- A per-node /pyip= path setting overrides the global ProxyIP for that node.
- The legacy source includes a public third-party ProxyIP default. That is an external dependency, not an operator-owned service.
- A self-hosted ProxyIP may be configured by an operator, but the README does not make an operator-owned VPS a requirement.

## Client compatibility
The README lists Android clients including v2rayNG, NekoBox, and Karing; desktop clients including v2rayN and Hiddify; and several iOS/router clients. It also documents TLS/transport compatibility caveats, especially for Trojan+WS in some clients.

## Security changes required before any public release
- Replace the published example UUID and password with private secrets. Never reuse README examples as live credentials.
- Validate ProxyIP host/port strictly. Do not treat arbitrary strings as valid hosts.
- Do not let clients select arbitrary destinations or create an open proxy.
- Keep per-request state local; do not mutate shared module-level proxy configuration.
- Preserve per-node ProxyIP override semantics only after validating the override against an explicit safe policy.
- Remove any third-party default dependency that is unavailable, unauthorized, or unstable; otherwise document it clearly and make it operator-configurable.
- Do not expose private credentials in generated URLs, logs, Pages output, or public subscription endpoints.

## Replacement acceptance checklist
- [ ] Workers deployment supports the documented VLESS+WS and Trojan+WS modes.
- [ ] Pages deployment supports the documented TLS WebSocket modes.
- [ ] UUID/password are secret-backed and not default values.
- [ ] Global ProxyIP and per-node override semantics are tested.
- [ ] Hostname, IP, IPv6, and port parsing tests pass.
- [ ] Single-node share links work in v2rayNG.
- [ ] Aggregate subscription output imports correctly in v2rayNG.
- [ ] sing-box and Clash output are validated against their expected formats.
- [ ] TLS and non-TLS documented modes are tested where the target Cloudflare deployment supports them.
- [ ] No user-owned VPS is required for the Cloudflare-only deployment.
- [ ] External ProxyIP dependency and its permission/availability are explicitly documented.
- [ ] Staging Worker/Pages test and Android end-to-end connection pass before production cutover.

## Explicit non-goals
- Do not merge this project with the ADNANI VPN commercial portal.
- Do not merge this project with the independent V2RayNG subscription publisher repository.
- Do not modify ADNANI FUTURES.
- Do not deploy to or alter any unrelated Cloudflare Worker.
