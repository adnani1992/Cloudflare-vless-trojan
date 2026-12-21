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
