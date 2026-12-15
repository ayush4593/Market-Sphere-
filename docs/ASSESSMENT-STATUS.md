# Project 04 — 15-assessment implementation and evidence matrix

This repository is an advanced educational implementation. A checked item means code/configuration is present; it does **not** imply an independently operated production service or external certification. Run the listed tests and attach your own screenshots/CI/deployment evidence before claiming completion.

| # | Assessment | Included implementation | Evidence / remaining boundary |
|---|---|---|---|
| 01 | Storefront & seller UI | Next.js storefront, auth UI, catalogue, search, cart, checkout; seller APIs | Browser demo + API tests. Seller/admin screens are API-backed starter workflows, not polished separate portals. |
| 02 | Commerce APIs | Express REST, Zod validation, roles, catalog/cart/orders, returns, reviews, promotions, disputes | `docs/API.md`, Postman collection. Validate with seeded DB. |
| 03 | Database model | PostgreSQL/Prisma users, sellers, products, carts, orders, payments, reservations, movements, returns, shipments, reviews, settlements, audit, AI/feed metadata | Prisma migrations; inspect ERD. JSON embedding placeholder, not pgvector similarity search. |
| 04 | Marketplace security | JWT access/refresh revocation, RBAC, seller approval, ownership checks, rate limiting, Helmet, audit events, webhook HMAC example | Security checklist and negative tests. Upload scanning/storage adapter still requires deployment-specific provider configuration. |
| 05 | Python pricing/feed | FastAPI Decimal commission, promotion preview, feed normalization, duplicate SKU detection | `services/pricing/tests`; deterministic local service. |
| 06 | Recommendation service | FastAPI recommendation API, input validation, explainable no-history fallback | `services/recommendations/tests`; deterministic synthetic data. |
| 07 | Inventory reservation | Serializable transaction, conditional stock decrement, unique idempotency key, expiry timestamp, release and movement ledger | Reservation API; expiry worker/scheduler must be enabled for automatic expiry in deployment. Checkout separately protects against overselling. |
| 08 | Third-party integrations | Sandbox shipment records, HMAC webhook validation, webhook dedupe, mock payment adapter | No real payment/carrier/email/object-storage credentials or external provider calls included. Configure sandbox adapters before claiming integration. |
| 09 | Docker environment | Compose: web, API, PostgreSQL, Redis, recommendation, pricing, agent services; persistent DB volume and health checks | Local container run. Worker queue processing and resource limits need environment tuning. |
| 10 | Git collaboration | PR template, CODEOWNERS, branch protection instructions, prompt versioning guidance | Branch protection must be enabled in GitHub repository settings by repository owner. |
| 11 | CI/CD | GitHub Actions tests, type/build checks and Python test jobs | Registry publishing and staging/prod deploy jobs require repository secrets and target hosting. Not activated by default. |
| 12 | Commerce tests | API auth test; pricing/feed tests; agent workflow tests; recommendation tests; transactional checkout/reservation logic | Extend DB-backed concurrency, refund and webhook integration tests in CI against PostgreSQL before release. |
| 13 | API docs | API route reference, OpenAPI JSON endpoint, Postman collection, AI/agent workflow docs | Keep examples synchronized with any future route changes. |
| 14 | Deployment | Docker production-like topology, health/readiness endpoints, env templates, deployment runbook | No public URL/domain/CDN/HTTPS/backups are provisioned by a ZIP. Configure a cloud host, TLS, private DB, backup and restore drill. |
| 15 | Incident simulation | Audit logs, correlation IDs for AI calls, idempotent webhook event records, reservation and checkout guards, incident runbook | Execute tabletop scenarios and attach logs, RCA and regression-test evidence. |

## AI & agentic extension
- Deterministic assistant API uses only the signed-in user's own order summary; records prompt version/provider/correlation ID. It does not issue refunds or place orders.
- Separate FastAPI agent uses explicit states, bounded steps, allowlisted read-only tools, and an approval checkpoint. The demo deliberately performs no consequential mutation.
- Prompt versions live under `prompts/`; fixed regression cases live under `evaluations/`.
- KnowledgeChunk stores tenant/role/source metadata for future retrieval. The current schema uses a JSON embedding placeholder; pgvector, embedding generation, chunk ingestion and similarity retrieval are not claimed as complete.
- AI can be disabled without disabling core commerce. Use deterministic local services for tests; no model API key is required.

## Required evidence capture before submission
1. `docker compose up --build` screenshot and health endpoints.
2. `docker compose exec api npx prisma migrate deploy` and seed output.
3. API/Postman success and forbidden/invalid-input cases.
4. `npm test`, `npm run build`, and all Python `pytest` outputs.
5. Two-session last-item reservation/checkout concurrency test, duplicate webhook test and duplicate refund test.
6. GitHub Actions run, reviewed PRs, branch protection screenshot.
7. HTTPS deployment URL, TLS check, backup and restore evidence (only after you deploy).
8. Incident report with reproduction, impact, root cause, fix, regression test and prevention.
