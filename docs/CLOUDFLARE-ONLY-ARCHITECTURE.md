# Cloudflare-only deployment architecture

Status: design baseline for the independent Cloudflare VLESS/Trojan repository.
Date: 2026-12-21

## Non-negotiable project boundaries

This repository is the standalone Cloudflare VLESS/Trojan project. It is not the ADNANI VPN commercial portal, not the V2RayNG subscription publisher, and not ADNANI FUTURES.

- Do not import this repository's Worker source, secrets, or deployment into another project.
- Do not change the default branch or production DNS as part of this design work.
- Keep the existing backup branch and audit branch.
- No VPS is assumed or required by this project's chosen Cloudflare Workers/Pages architecture.

## Cloudflare-only target topology

1. Cloudflare Worker or Pages Function: handles HTTPS ingress, WebSocket upgrade, authentication, protocol framing, and supported relay behavior. The existing README documents VLESS+WS and Trojan+WS on Workers (custom domain) and Pages deployments.
2. Cloudflare Pages (optional): static configuration/help page only. It is not a protocol data plane.
3. Worker secrets: private VLESS UUID and/or Trojan password. No credentials in source, repository variables, sample configs, or public defaults.
4. Worker variables: non-secret feature flags and validated operational settings only.
5. ProxyIP/upstream: the legacy project treats ProxyIP as optional for some usage, and ships a public third-party default. A user-owned VPS is not required. If a ProxyIP is configured, it must be a reachable endpoint the operator is permitted to use; a public default is an external dependency, not an asset owned by this project. Its availability and terms must be verified. A private/self-hosted proxy is optional, not mandatory.
6. Cloudflare DNS/custom hostname: configured only after the account, zone, hostname ownership, and intended routing are verified.
7. Observability: structured logs and traces with credentials, UUIDs, passwords, subscription tokens, and user traffic metadata redacted.

## Important runtime boundary

Cloudflare Workers are not a general-purpose Linux server. The implementation must use supported Worker APIs and Cloudflare's documented socket/WebSocket capabilities. A public Worker `fetch()`/Pages Function endpoint can accept HTTP/WebSocket traffic; it is not a public raw-TCP listener. A Worker's `connect()` handler can receive inbound TCP/UDP only when routed through a Spectrum application (Public Beta); a service binding is another supported forwarding path. It is not automatically exposed as a raw-TCP listener on a workers.dev URL. Outbound TCP via `cloudflare:sockets` is available but restricted: Cloudflare IP ranges and private/local destinations are blocked, and port 25 is blocked. The existing project's documented client-facing modes are VLESS+WS and Trojan+WS. Cloudflare now also documents inbound TCP and UDP to a Worker `connect()` handler through a Spectrum application (Public Beta). For Pro/Business zones without Spectrum Enterprise, current documentation allows one TCP and one UDP Worker-origin application per zone, each on one port; Enterprise zones require the Spectrum Enterprise add-on. The TCP pass-through mode does not terminate TLS at Spectrum. UDP requires a Worker compatibility date of 2026-12-16 or later. This is a separate architecture path from the existing WS modes and must be tested before selecting it. Cloudflare's documented inbound UDP Worker flow can receive, process, and reply on the inbound flow, but cannot open outbound UDP sockets to a backend; therefore it must not be marketed as unrestricted UDP proxying.

## Account-specific deployment blocker

The connected Cloudflare account's latest read-only zone inventory returned no zones. Therefore no custom hostname or Spectrum application can currently be configured or verified in that account. This is not a VPS requirement; it means a domain zone must be present in Cloudflare before using the documented Spectrum Worker-origin route. Do not create a domain, DNS record, Spectrum app, or production route without the operator's explicit domain choice and approval.

## Clean-room implementation gate

The legacy combined Worker source is obfuscated/minified and its principal upstream repository has no declared license. Do not copy, repackage, or commercially redistribute that source until provenance and all component licenses are established. The replacement must be independently authored from protocol specifications and current Cloudflare documentation.

Required implementation properties:

- Request-local immutable configuration; no mutable module-level request state.
- Strict parsing and validation of UUIDs, passwords, hostnames, ports, WebSocket paths, and protocol frames.
- Constant-time secret comparison using Web Crypto where applicable.
- No public example credentials and no default authentication bypass.
- No arbitrary open-proxy fallback, user-controlled destination, or spoofed forwarding headers.
- Bounded frame sizes, explicit timeouts, backpressure, and clear connection cleanup.
- Explicitly document protocol limitations imposed by Workers and test them on the target compatibility date.
- Never log credentials, subscription tokens, payloads, or sensitive client identifiers.

## Delivery sequence

### Phase A: repository safety
- Keep all work on the existing audit branch.
- Preserve main and the dated backup branch.
- Record source provenance and license findings.
- Add a repeatable static validation workflow.

### Phase B: clean-room Worker
- Implement a small, auditable Worker with health/readiness endpoints and strict route validation first.
- Add protocol handlers only after the Cloudflare runtime capabilities for each required transport are verified.
- Keep VLESS and Trojan authentication isolated and secret-backed.
- Require an explicit, allowlisted, owner-authorized upstream endpoint; never accept arbitrary client-supplied destinations.
- If no authorized upstream is available, readiness must remain false and the Worker must fail closed.

### Phase C: tests
- Unit tests for authentication, UUID/password parsing, path validation, malformed frames, oversized frames, and failure handling.
- Concurrency tests to prove no cross-request state leakage.
- Cloudflare staging smoke tests for HTTP health, WebSocket upgrade, and supported socket behavior.
- Android client import and real connection test before any production cutover.

### Phase D: release
- Deploy to a separate test Worker first.
- Verify secrets and observability.
- Verify DNS and domain ownership.
- Obtain explicit approval before changing production DNS, production Worker routes, or publishing user configurations.

## Current acceptance status

- Cloudflare-only architecture recorded: yes.
- VPS dependency: none assumed.
- Legacy source license/provenance cleared: no.
- VLESS TCP over WebSocket parser and gated relay handler implemented on the audit branch: yes.
- Trojan TCP over WebSocket parser, SHA-224 authentication, and gated relay handler implemented: yes.
- Isolated audit Worker deployed on workers.dev with both VLESS and Trojan routes disabled until private credentials and E2E verification are supplied: yes.
- Android client end-to-end connection verified: no.
- Production release approved: no.

This document is an implementation boundary and plan, not a claim that a working VPN service has been deployed.


## Implementation progress (2026-12-21)

- Clean-room health/security scaffold plus VLESS and Trojan TCP WebSocket handlers committed on the audit branch: yes.
- VLESS TCP over WebSocket: parser and relay handler implemented, intentionally disabled pending private UUID and end-to-end verification.
- Trojan TCP over WebSocket: parser, SHA-224 password authentication, and relay handler implemented, intentionally disabled pending private password and end-to-end verification.
- UDP transport: not implemented; outbound UDP proxying is not claimed.
- Automated local validation: 22 unit tests pass under Node.js 22 (local execution); SHA-224 cross-checked against Node crypto for four inputs.
- GitHub Actions run #81 passed: syntax checks, all 22 unit tests, and live health/readiness smoke tests against the isolated audit Worker.
- Test Worker deployment: isolated audit Worker deployed at `adnani-vless-trojan-audit.tir140412.workers.dev`; VLESS and Trojan routes are gated off; no production route or custom domain.
- Android end-to-end connection: not verified.
- Cloudflare Worker secret bindings: none configured.
- Cloudflare account Zone: none found in latest inventory.
