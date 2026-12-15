# Deployment and operations runbook

## Before deployment
- Use separate dev/staging/prod databases and credentials. Generate long random JWT/webhook secrets and store them in the host secret manager.
- Put web/API behind a TLS reverse proxy; expose only 80/443. Keep PostgreSQL and Redis on private networks; do not publish database ports.
- Configure allowed CORS origin, secure cookies if switching token transport, provider sandbox keys, object-storage bucket policies and email provider.
- Pin image tags, run dependency/container scans, set CPU/memory limits and non-root users, and configure log retention.

## Release checklist
1. Build and run unit/API/Python tests and migrations against a disposable PostgreSQL instance.
2. Back up staging DB; deploy migration; smoke-test `/api/health`, `/api/ready`, storefront, login, cart, checkout and webhook dedupe.
3. Promote immutable image digest to production only after approval. Keep previous digest and previous prompt version for rollback.
4. Verify TLS, DNS, CDN cache policy (never cache private account/order APIs), rate limits and health probes.
5. Schedule encrypted database backups and perform a restore drill. Monitor API latency/error rate, queue depth, webhook failures, stock conflicts, AI latency/fallback and usage cost.

## Rollback
Disable the affected feature flag, stop the worker/agent if unsafe, preserve logs/correlation IDs, roll back application image and prompt version. Do not blindly roll back destructive DB migrations; use forward-fix or documented restore plan. Reconcile payments and stock against provider events before replaying callbacks.

A ZIP cannot provision a cloud account, domain, TLS certificate, CDN, monitoring account or real provider integration. Attach actual deployment evidence only after performing those steps.
