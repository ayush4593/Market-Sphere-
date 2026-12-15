# MarketSphere — Project 04

Advanced multi-vendor commerce, inventory and order platform for the Orion LMS assessment. The project includes a Next.js App Router UI, Express/Prisma business API, PostgreSQL, Redis, and separate FastAPI recommendation, pricing/feed and bounded-agent services.

## Feature overview
- Customer registration/login/logout with refresh-session rotation/revocation; signup is Customer-only.
- Seller application and admin approval; seller-owned catalog APIs.
- Searchable storefront, cart, transactional checkout, order history and order privacy checks.
- Inventory reservation with conditional stock decrement, idempotency key, expiry timestamp, release and movement ledger.
- Return request/review/refund-state simulation, disputes, reviews, promotion management, settlement preview and audit events.
- HMAC-verified sandbox webhook example with duplicate event protection; sandbox shipment record.
- AI assistant API/UI grounded in the signed-in user's order summary; separate bounded agent approval workflow; deterministic fallback.
- FastAPI pricing/feed and recommendations services; Docker Compose; CI starter; Postman collection; architecture/security/deployment/incident docs.

## Prerequisites
Docker Desktop with Compose v2 and Git. For non-Docker development: Node.js 20+, Python 3.11+, PostgreSQL 16 and Redis 7.

## Windows quick start
1. Extract the ZIP. Open PowerShell in the `MarketSphere` folder.
2. Copy `.env.example` to `.env`. For local demo, defaults work; replace secrets before sharing or deployment.
3. Start services:
   ```powershell
   docker compose up --build -d
   ```
4. Check status:
   ```powershell
   docker compose ps
   docker compose logs -f api
   ```
   API container starts Prisma migrations and seed before listening.
5. Open:
   - Storefront: http://localhost:3000
   - API health/readiness: http://localhost:4000/api/health and `/api/ready`
   - API OpenAPI JSON: http://localhost:4000/api/docs
   - Recommendations: http://localhost:8000/docs
   - Agent workflow: http://localhost:8100/docs
   - Pricing/feed: http://localhost:8200/docs
6. Stop: `docker compose down`. Keep database volume: `docker compose down` does not delete it. Destructive reset only when you intentionally want to erase local demo data: `docker compose down -v`.

## Demo accounts
- Admin: `admin@marketsphere.local` / `Admin@12345`
- Seller: `seller@marketsphere.local` / `Seller@12345`
- Customer: `customer@marketsphere.local` / `Customer@12345`

All accounts/data are synthetic. Change seeded credentials and secrets before any shared environment. Public signup cannot assign privileged roles.

## Run tests
```powershell
# Python services (run each from repository root)
cd services/recommendations; pip install -r requirements.txt; pytest -q; cd ../..
cd services/pricing; pip install -r requirements.txt; pytest -q; cd ../..
cd services/agent; pip install -r requirements.txt; pytest -q; cd ../..
# API
cd apps/api; npm install; npx prisma generate; npm test; npm run build; cd ../..
# Web
cd apps/web; npm install; npm run build; cd ../..
```

## Documentation and assessment mapping
- `docs/ASSESSMENT-STATUS.md` — all 15 assessments, implementation and remaining evidence.
- `docs/API.md` — route reference and examples.
- `docs/ARCHITECTURE.md` — service/data ownership and transaction choices.
- `docs/SECURITY-THREAT-MODEL.md` — threat/control/test matrix.
- `docs/DEPLOYMENT.md` — production-like release and rollback runbook.
- `docs/INCIDENT-RUNBOOK.md` — capstone simulations and RCA template.
- `prompts/` and `evaluations/` — versioned prompt and deterministic evaluation cases.
- `.github/` — CI, PR template and CODEOWNERS. Enable branch protection in GitHub settings.

## Honest implementation boundaries
This is a substantial educational reference implementation, not a completed production deployment or certification. Payment/refund and shipping are local sandbox simulations; no real money or carrier booking occurs. Email and object storage provider adapters, malware-scanned upload pipeline, automatic reservation-expiry worker, durable distributed agent checkpointing, actual pgvector embeddings/retrieval, full end-to-end browser suite, production CI publishing/deploy secrets, public hosting/domain/CDN/TLS/monitoring/backups and a verified restore drill require environment-specific setup and evidence. See `docs/ASSESSMENT-STATUS.md` before marking each assessment complete.

Never use real payment credentials, personal customer data or production records in this educational project.
