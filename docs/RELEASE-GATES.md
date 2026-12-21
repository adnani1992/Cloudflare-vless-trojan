# Release gates and Cloudflare policy review

Review date: 2026-12-21

## Current deployment

- The isolated audit Worker is deployed at `adnani-vless-trojan-audit.tir140412.workers.dev`.
- Its only currently intended public behavior is health/readiness metadata.
- VLESS and Trojan routes exist in code but are explicitly disabled by plain-text flags.
- No VLESS UUID, Trojan password, subscription token, or admin secret is configured.
- No Cloudflare Zone is present in the connected account inventory; no custom domain or Spectrum Worker-origin route can be configured there yet.
- The Worker is an audit/staging deployment, not an accepted production VPN service.

## Cloudflare contractual gate

Cloudflare's published Self-Serve Subscription Agreement page currently states an effective date of January 15, 2027. Section 2.2.1(j) of that agreement says Services may not be used to provide a virtual private network or similar proxy services. Section 2.2.1(a) also restricts renting, leasing, loaning, exporting, or selling access to Services to third parties unless Cloudflare expressly permits it in writing.

The effective date is in the future relative to this review date. This is nevertheless a release-critical upcoming restriction for a project intended for commercial VPN/proxy use. Do not enable, market, or sell VPN access on Cloudflare Workers unless Cloudflare provides written permission or the applicable signed agreement clearly permits the exact use case. Re-check the agreement that actually applies to the account before any launch.

Official agreement: https://www.cloudflare.com/terms-update/

## workers.dev production limitation

Cloudflare's Workers documentation says workers.dev is intended for personal or hobby projects and is not recommended for business-critical production Workers. A commercial launch therefore needs an approved production hostname and a deployment path consistent with Cloudflare's applicable terms. The connected account currently has no Zone available for this.

Official documentation: https://developers.cloudflare.com/workers/configuration/routing/workers-dev/

## Technical acceptance gates

- [ ] Cloudflare written permission or a different provider whose contract permits the intended VPN/proxy use.
- [ ] Production domain/zone and DNS ownership verified, if Cloudflare remains the approved host.
- [ ] VLESS TCP/WebSocket live end-to-end test from a supported client.
- [ ] Trojan TCP/WebSocket live end-to-end test from a supported client.
- [ ] Android v2rayNG import and real connection test.
- [ ] Connection stability, throughput, idle close, concurrent sessions, and Cloudflare limits tested.
- [ ] Secrets stored only in provider secret storage; never committed to Git.
- [ ] Subscription/config publication and access control reviewed.
- [ ] Explicit approval before enabling protocol flags or exposing customer access.

## Supported scope currently implemented

- VLESS TCP over WebSocket with UUID authentication.
- Trojan TCP over WebSocket with SHA-224 password authentication.
- Strict parsing of protocol handshakes and rejection of malformed credentials/addresses.
- Rejects obvious private/reserved destinations and TCP port 25.
- UDP transport is not implemented.
- No user-owned VPS is required by the current Worker/WebSocket design, but this does not override Cloudflare contractual restrictions or runtime limits.

## Project boundaries

- Keep this repository separate from ADNANI VPN commercial portal and the V2RayNG publisher repository.
- Keep ADNANI FUTURES untouched.
- Do not merge this branch or alter `main` until the release gates pass.
