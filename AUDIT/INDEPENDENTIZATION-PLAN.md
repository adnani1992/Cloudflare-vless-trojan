# Cloudflare VLESS/Trojan: independentization audit

Date: 2026-12-21
Audit branch: work/independent-audit-2026-12-21
Baseline: backup/pre-independent-2026-12-21

## Scope and safety
This is an audit record only. No worker source, UUID/password setting, Cloudflare account, DNS record, deployment, or default branch was changed. The backup branch remains the rollback point.

## Verified findings
- The repository README describes a Cloudflare Workers/Pages VLESS+WS and Trojan+WS deployment and says configuration is intended to be edited locally.
- The README attributes the project to a community of upstream sources and explicitly references yonggekkk/Cloudflare_vless_trojan as the main upstream project.
- The README lists additional source projects including ca110us/epeius, emn178/js-sha256, 3Kmfi6HP/EDtunnel, badafans/Cloudflare-IP-SpeedTest, and XIU2/CloudflareSpeedTest.
- The inspected VLESS and Trojan worker files are very large, minified/obfuscated source files.
- The upstream repository yonggekkk/Cloudflare-vless-trojan reports `license: null` through GitHub repository metadata, and its root LICENSE path returns 404. Redistribution rights for the main Worker code are therefore not established. The upstream README also attributes portions to several other projects, whose licenses must be reviewed individually.
- The README contains example/default credentials. Treat them as public examples, not as secure production credentials.
- No wrangler.toml was found at the expected root path during the earlier inspection. Actual deployment configuration and account ownership remain unverified.
- A source-code ProxyIP default is not proof that the domain or upstream proxy is owned or operated by this repository owner.

## Risks
1. The code cannot yet be safely represented as wholly original or independently owned.
2. Third-party license obligations may differ across bundled components.
3. Public example credentials must be replaced with strong private values before any deployment.
4. The external ProxyIP dependency is not controlled by this repository owner.
5. No live Cloudflare deployment, custom domain, DNS ownership, or end-to-end client test has been verified.

## Additional source inspection
- The upstream provides readable worker variants alongside the large obfuscated variants; both still belong to a repository with no declared license.
- The readable VLESS source contains a public example UUID and references Cloudflare Sockets. The Trojan source contains a public example password. These are not suitable production credentials.
- The upstream README states that the project is assembled from GitHub community code and names ca110us/epeius, emn178/js-sha256, 3Kmfi6HP/EDtunnel, badafans/Cloudflare-IP-SpeedTest, and XIU2/CloudflareSpeedTest.

## Safe implementation sequence
1. Inventory the complete tree and map each worker component to its upstream source and exact revision.
2. Retrieve and review each upstream LICENSE and required notices before copying or modifying code.
3. Prefer a clean-room, minimal Worker implementation or only those components whose licenses permit the intended use.
4. Move credentials into Cloudflare Worker secrets/variables; never commit real UUIDs, passwords, API tokens, or account identifiers.
5. Replace third-party ProxyIP only with a proxy endpoint the owner controls or is explicitly authorized to use.
6. Deploy first to a separate test Worker and test health, authentication, TLS/WS behavior, and client import.
7. Do not change production DNS or subscriptions until the test deployment passes and the owner explicitly approves cutover.

## Acceptance checks
- All included source components have documented provenance and compatible licenses.
- No real credentials are present in Git history or tracked files.
- Worker secrets are configured privately.
- ProxyIP and domain dependencies are owner-controlled or explicitly authorized.
- Test deployment and Android client connection are verified before production cutover.


## Security and operational findings from source review

### VLESS Worker
- The readable source contains a publicly documented example UUID as its default credential. It must be replaced with a newly generated private UUID before any deployment.
- `isValidIP()` uses a regular expression that accepts every string. A value supplied through the `/pyip=` path is therefore not actually validated as an IP address or hostname.
- Proxy destination, port, and credentials are held in module-level mutable variables and are modified while handling requests. Concurrent requests can interfere with one another; request-specific values should remain local to the request.
- The fallback request handler can proxy to a configured hostname and rewrites forwarding headers. This behavior needs an explicit allowlist and privacy review before production use.

### Trojan Worker
- The readable source contains a publicly documented example password as its default credential. It is not a secret and must never be used in a live deployment.
- It has the same permissive `isValidIP()` check and mutable module-level proxy configuration pattern.
- The source includes a hand-written parsing and forwarding path that requires protocol-level tests, malformed-frame tests, and concurrent-request tests before it can be trusted.

### Cloudflare deployment state
- The connected Cloudflare account currently exposes two Worker scripts, both named for an unrelated KuCoin research project. No VLESS/Trojan Worker was identified in the account's script list.
- No Cloudflare Worker was created, modified, or deployed as part of this audit.

### License review status
- The main upstream `yonggekkk/Cloudflare-vless-trojan` repository has no SPDX license declared in GitHub metadata and its root LICENSE path was not found. Treat its code as not cleared for redistribution.
- GitHub metadata reports GPL-2.0 for `ca110us/epeius`, MIT for `emn178/js-sha256`, MIT for `badafans/Cloudflare-IP-SpeedTest`, and GPL-3.0 for `XIU2/CloudflareSpeedTest`.
- The README's historical `3Kmfi6HP/EDtunnel` URL no longer resolves through the connected GitHub API. The current `6Kmfi6HP/EDtunnel` repository declares MIT, and a public fork retaining the older 3Kmfi6HP name also carries an MIT LICENSE. However, the exact commit incorporated into this combined Worker is not pinned in its README, so the MIT license cannot be assumed to cover every copied line without commit-level provenance.
- Because the upstream project combines components with different licenses, a single MIT file at the top level of the user's copy does not establish redistribution permission for the combined codebase. Do not copy or publish upstream Worker code until provenance, exact component versions, and license compatibility are resolved.

## Clean-room implementation gate
A new Worker should be authored independently from protocol specifications and Cloudflare's documented socket APIs, not by editing or copying the unlicensed combined upstream. Before deployment it needs:
1. Per-request immutable configuration and private UUID/password secrets.
2. Strict UUID, hostname, IP, port, path, and WebSocket upgrade validation.
3. No public default credentials, no unrestricted reverse-proxy fallback, and no spoofed client identity headers.
4. VLESS and Trojan handshake tests, invalid-auth tests, malformed-frame tests, concurrency tests, and Cloudflare staging smoke tests.
5. A user-controlled or explicitly authorized outbound proxy endpoint; no third-party proxy endpoint should be assumed to belong to the user.
