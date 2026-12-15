# API reference

Base URL: `http://localhost:4000/api`. JSON requests. Protected endpoints use `Authorization: Bearer <accessToken>`. Errors use `{ "error": "..." }`; validation errors may include `details`. Auth endpoints are rate-limited.

## Authentication
- `POST /auth/register` — `{name,email,password,phone?}`; creates Customer only.
- `POST /auth/login` — `{email,password}`.
- `POST /auth/refresh` — `{refreshToken}`; rotates/revokes old refresh token.
- `POST /auth/logout` — `{refreshToken}`; revokes session.
- `GET /auth/me` — current user.

## Catalog & cart
- `GET /products?q=&page=&limit=`; `GET /products/:id`.
- `POST /seller/apply` — `{storeName}` (Customer; admin approval required).
- `GET /seller/products`; `POST /seller/products` — `{name,description,sku,price,stock,imageUrl?}`.
- `GET /cart`; `POST /cart/items` — `{productId,quantity}`; `DELETE /cart/items/:id`.
- `POST /checkout` — `{idempotencyKey}`. Checkout uses a serializable DB transaction and conditional stock decrement. Payment is a mock success adapter only.
- `GET /orders`; `GET /orders/:id` (owner/admin/support only).

## Fulfillment, returns & support
- `POST /orders/:id/returns` — `{reason}`; `GET /returns`; `PATCH /returns/:id` — `{status,resolution?}` (support/admin). Refund status transition is simulated in DB; no money transfer.
- `POST /orders/:id/shipments` (warehouse/admin) creates a sandbox tracking record only.
- `POST /orders/:id/disputes` — `{reason}`; `GET /admin/disputes`.
- `POST /webhooks/:provider` accepts `sandbox-payment` or `sandbox-shipping`, signed with HMAC-SHA256 in `x-marketplace-signature`; duplicate provider/event IDs are ignored. Local secret is not production safe.

## Inventory & catalog trust
- `POST /inventory/reservations` — `{productId,quantity,idempotencyKey}`; 15-minute reservation expiry timestamp.
- `POST /inventory/reservations/:id/release`; `POST /inventory/reservations/expire` (admin/warehouse scheduled/manual expiry sweep); `GET /inventory/movements` (warehouse/admin).
- `POST /products/:id/reviews` — `{rating,comment?}` (verified purchase required); `GET /products/:id/reviews`.
- `POST /admin/promotions` — `{code,kind,value,usageLimit?,endsAt?}`; `GET /admin/promotions`.
- `POST /admin/settlements/preview` — `{period:"YYYY-MM",commissionPercent}`. Preview only; no payouts.
- `GET /admin/audit`.

## AI & analytics
- `POST /ai/assistant` — `{question}`; returns answer, authorized source summaries and correlation ID. Deterministic mock provider; no write tools.
- `GET /ai/history` — caller's own run metadata.
- FastAPI recommendations: `POST http://localhost:8000/recommendations`.
- Pricing/feed: `POST http://localhost:8200/commission`, `/promotion/preview`, `/feed/validate`.
- Agent workflow: `POST http://localhost:8100/workflows`, then `POST /workflows/{id}/approval`.

## Health and schemas
- `GET /health`, `GET /ready`, `GET /api/docs` (OpenAPI 3.1 JSON contract). Swagger UI is not bundled in this educational build.

Never send real payment details or personal data. Sandbox adapters and example secrets must be replaced before public deployment.
