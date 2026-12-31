# Shrenimitra multi-user pilot

## Live visitor edition
https://shrenimitra.deed.page/ is static. It can serve independent browsers. No operator sign-in, remote reporting, or server database runs there. A camera opens https://shrenimitra.deed.page/?s=2&b=17 for station 2, board 17. Board numbers are labels. They do not enforce order or prove physical presence.

Visit https://shrenimitra.deed.page/?qr and expand Create a numbered board. Pick a unique board number and a chapter, press QR and download the PNG. Keep a register of board locations. Reprint if the domain or assignment changes. Use the final host for production signs.

Choose a language, then Save 6 stories offline on the home page. Wait for the ready message before going offline. Test a second station in airplane mode using the same browser. First access requires internet, HTTPS and a supported service worker. Storage eviction, private mode, a different browser or an in-app camera browser can lose access. External reference links need internet.

## Reporting edition on a Windows laptop
Extract this entire ZIP. With Docker Desktop running, open PowerShell in this directory and run
   ./start-pilot.ps1
The first run creates local credentials in .env. Keep that file private and keep DB_PASSWORD unchanged after initialisation. Open http://localhost:3000/admin and enter just the ADMIN_KEY value from .env. Stop with docker compose stop. Restart with docker compose up -d. No public ports or public DNS are created. If scripts are restricted, create .env with two lines ADMIN_KEY=... and DB_PASSWORD=... using two different password-manager-generated 64-character random hex values, then run docker compose up --build -d.

For a local demo use two separate browser profiles. In each, open http://localhost:3000/, choose Usage sharing, grant permission, then open http://localhost:3000/?s=2&b=17 and play audio. Refresh the operator view after a few seconds. Localhost QR codes intentionally use the public visitor host, so use direct local addresses for this test. For testing with physical phones deploy to HTTPS first.

## Hosted pilot
1. Create a managed PostgreSQL database on a private network with backups. Use a dedicated database user that can create the application table and index. Set DATABASE_URL to the provider's connection URL. Use verified TLS for external connections.
2. Deploy the folder containing Dockerfile to an HTTPS container service. Set ADMIN_KEY to a private, randomly generated 64-character hex secret. Never embed secrets in public files. The server reads PORT (default 3000). The operator view uses a shared bearer key held in memory. Rotate the key by redeploying all instances. Restrict /admin and /api/report behind an identity-aware gateway with MFA before production.
3. Point every replica at the same database. Allow 12 pool connections per process plus headroom. Use /healthz for visitor liveness and monitor /api/ready separately. A reporting outage should not remove visitor replicas from service. Run one instance first for schema creation. Set TRUST_PROXY_HOPS only after verifying the exact trusted proxy chain. Configure shared rate limits at the edge. The included per-process limit is not distributed and shared mobile IPs may hit it.
4. Cache /sound, /art and /font at the edge with byte-range support. Bypass caching for /api/*, /admin, /sw.js and the root HTML. Bump service worker and pack version names on asset changes. Use the final domain's /?qr page to generate signs. The existing static signs do not send data to this database.
5. Confirm access and privacy review, permissions for sign placement, native speaker approval of synthetic narration and physical sign inspection. Set rules for provider and proxy logs. Do not collect names or phone numbers. Anonymous reporting is off by default. Reporting starts after consent and prior opens are not backfilled. Disable it using Usage sharing. Server events expire after 30 days with hourly cleanup. The browser retries up to 120 pending events for up to 24 hours while the page is open or on return. Storage eviction or concurrent tabs may lose events. Server timestamps represent receipt. The dashboard refreshes every 30 seconds. Public event submissions are unverified and cannot establish unique visitors or actual footfall.
6. Test actual phones on site, slow links and outages before increasing traffic. Obtain approvals and cost estimates before scaling. Use load tests only on authorised staging infrastructure. Do not assume festival capacity from the sample test.

## Verification
Node 24 and PostgreSQL. Run npm ci then npm start with ADMIN_KEY and DATABASE_URL in the environment. To run npm test set TEST_DATABASE_URL to a disposable database. It writes synthetic events and uses local ports 3801–3803.
