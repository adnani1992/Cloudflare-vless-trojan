# Provider migration plan: Cloudflare Worker audit to approved cloud compute

Review date: 2026-12-21
Status: planning only; no provider account, VM, DNS, production secret, or customer traffic created.

## Decision and guardrails

The project owner authorized preparation of a provider migration away from Cloudflare Workers for the VPN data plane. The first candidate for written policy clarification is Hetzner Cloud using a shared-vCPU Cloud Server. This is a virtual machine on shared host hardware, not a dedicated physical server.

Hetzner's published Cloud Server prohibited-actions list currently names cryptocurrency mining, foreign-network/IP scanning, and fake source IP use. Its general terms also allow customers to grant third parties contractual usage rights while keeping responsibility with the customer. These provisions do not expressly grant permission for a commercial VPN/proxy business. Obtain written confirmation from Hetzner before provisioning or enabling commercial traffic.

Official policy references:
- https://www.hetzner.com/legal/terms-and-conditions/
- https://www.hetzner.com/legal/cloud-server/
- https://www.hetzner.com/legal/system-policies/

## Current safe state

- Cloudflare audit Worker remains deployed only for health/readiness checks.
- VLESS and Trojan gates remain false.
- No UUID, Trojan password, subscription token, or admin secret is configured.
- No custom domain, production route, or customer traffic is enabled.
- Keep this repository independent from ADNANI VPN portal and V2RayNG publisher.
- Do not modify ADNANI FUTURES.
- Do not merge this plan branch or change `main`.

## Proposed target architecture

1. **Data plane:** one small Hetzner Cloud shared-vCPU instance running a hardened Linux image and a containerized, independently testable VLESS/Trojan service.
2. **Protocol scope for first release:** TCP only. UDP, multiplexing, and advanced transports remain explicitly unsupported until separately implemented and tested.
3. **Control plane:** keep the existing commercial portal and this protocol repository separate. Any future integration must use a documented, authenticated API contract and a separate PR in each repository.
4. **Subscription publishing:** generate per-user credentials and client profiles only after access-control and revocation tests pass. Never publish shared demo credentials.
5. **Operations:** health endpoint, structured privacy-safe logs, abuse contact/process, rate limits, connection caps, firewall default-deny, automatic security updates, backups, and monitoring.
6. **Secrets:** store credentials in the chosen provider's secure secret mechanism or a dedicated secret manager. Never commit secrets or reuse tokens from other projects.
7. **Network edge:** use a domain and TLS configuration only after ownership and provider approval are verified. Do not rely on Cloudflare proxying the VPN data plane.

## Required written provider approval

Before creating a paid instance, submit the question below through Hetzner's official support channel and retain the written answer with the project records.

> We intend to operate a small, authenticated, subscription-based VPN service for our own customers on a Hetzner Cloud shared-vCPU instance. The service will use VLESS and/or Trojan over TLS/WebSocket, will not be an open proxy, will require individual credentials, and will include abuse handling, rate limits, connection limits, security monitoring, and a published abuse contact. We will be responsible for customer activity and will respond promptly to abuse reports. Does Hetzner permit this exact commercial VPN/proxy use case on Hetzner Cloud shared-vCPU servers? Are there restrictions on protocols, ports, customer resale/access, traffic volume, regions, or required prior approval? Please confirm explicitly in writing before we deploy.

## Release gates

- [ ] Written provider approval for this exact commercial use case.
- [ ] Account and billing eligibility verified by the account owner.
- [ ] Cost ceiling and region selected.
- [ ] Minimal shared-vCPU instance provisioned only after approval.
- [ ] Hardened host, firewall, SSH key-only access, updates, and monitoring configured.
- [ ] Protocol service deployed with no default/demo credentials.
- [ ] Automated parser, auth, abuse, and regression tests pass.
- [ ] VLESS TCP client end-to-end test passes.
- [ ] Trojan TCP client end-to-end test passes.
- [ ] Android v2rayNG import and real connection test passes.
- [ ] Revocation, expiry, concurrent-session limits, restart recovery, and backup restore tested.
- [ ] Privacy notice, abuse handling, and applicable legal requirements reviewed.
- [ ] Explicit owner approval before any customer-facing activation.

## Rollback

The Cloudflare audit Worker remains disabled and unchanged as a reference. If provider approval is denied or technical tests fail, do not enable either data plane. Keep all production traffic off and revise the provider choice only after a new policy review.
