# Architecture and data ownership

- Next.js App Router is the browser UI. It calls the Express REST API; frontend state is never authoritative for price, stock, role or order status.
- Express + Prisma owns users, seller accounts, catalog, cart, stock, orders, payments' local state, returns, shipping records, promotions, settlements, disputes and audit history.
- PostgreSQL is the system of record. Serializable transactions and conditional updates protect checkout/reservations; unique idempotency keys protect repeated requests/events.
- Redis is available for caching/queues. Queue workers are a deployment extension; do not assume a worker is running merely because Redis is present.
- FastAPI recommendation service owns no commerce records and returns explainable recommendations/fallbacks.
- Pricing/feed FastAPI service provides deterministic Decimal calculations and catalog feed validation.
- Agent FastAPI service owns bounded workflow state in its demo process only; production checkpoint persistence must use a durable store.
- AI assistant runs through an API boundary. Current provider is deterministic mock; model credentials are not shipped. Retrieval is not yet pgvector-backed.

## Trust boundaries
Browser → Express (JWT + Zod + RBAC/resource checks) → PostgreSQL. Internal Python services are not exposed to the browser for privileged data. Payment/shipping callbacks require HMAC verification and event dedupe. AI tools are allowlisted and read-only in the demo; consequential actions require normal UI confirmation and a human approval record.

## Transaction choices
Checkout conditionally decrements product stock and creates order/payment snapshot in a serializable transaction. A unique idempotency key makes retries return the original order. Reservation uses the same conditional stock guard, a unique key, expiry timestamp and inventory movement. For production, add a scheduled expiry worker using `FOR UPDATE SKIP LOCKED` or an equivalent safe claim mechanism, plus integration tests under real PostgreSQL concurrency.

## Mermaid service flow
```mermaid
flowchart LR
  Browser[Next.js UI] --> API[Express API]
  API --> DB[(PostgreSQL)]
  API --> Redis[(Redis)]
  API --> Rec[FastAPI Recommendations]
  API --> Price[FastAPI Pricing and Feed]
  API --> Agent[FastAPI Agent Workflow]
  API --> Pay[Payment Sandbox Adapter]
  API --> Ship[Shipping Sandbox Adapter]
```
