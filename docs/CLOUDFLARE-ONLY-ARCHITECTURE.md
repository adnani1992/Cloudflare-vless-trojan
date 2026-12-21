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

1. Cloudflare Worker: handles HTTP ingress, WebSocket upgrade, authentication, protocol framing, and Cloudflare-supported outbound socket operations where supported by the selected runtime/API.
2. Cloudflare Pages (optional): static configuration/help page only. It is not a protocol data plane.
3. Worker secrets: private VLESS UUID and/or Trojan password. No credentials in source, repository variables, sample configs, or public defaults.
4. Worker variables: non-secret feature flags and validated operational settings only.
5. Cloudflare DNS/custom hostname: configured only after the account, zone, hostname ownership, and intended routing are verified.
6. Observability: structured logs and traces with credentials, UUIDs, passwords, subscription tokens, and user traffic metadata redacted.

## Important runtime boundary

Cloudflare Workers are not a general-purpose Linux server. The implementation must use supported Worker APIs and Cloudflare's documented socket/WebSocket capabilities. It must not assume arbitrary TCP listeners, UDP support, unrestricted outbound networking, or a persistent daemon. Any protocol feature not supported by the selected Worker runtime must be explicitly marked unsupported rather than silently emulated.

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
- Do not enable a public proxy destination fallback.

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
- Clean-room protocol Worker implemented: no.
- Test Worker deployed: no.
- Android client end-to-end connection verified: no.
- Production release approved: no.

This document is an implementation boundary and plan, not a claim that a working VPN service has been deployed.
