# Security and AI threat model

| Threat | Control | Verification |
|---|---|---|
| Seller reads/edits another seller's catalog | Resolve seller from authenticated user; never accept sellerId from client | Two-seller negative API test |
| Customer reads another order | Owner check; admin/support exception | Cross-customer 403 test |
| Role escalation at signup | Public registration hardcodes CUSTOMER | Submit role=ADMIN and verify ignored/rejected |
| Checkout replay / oversell | Unique idempotency key, serializable transaction, conditional stock decrement | Parallel PostgreSQL integration test |
| Forged/replayed webhook | HMAC signature + unique provider/event ID | Invalid signature and duplicate event tests |
| Prompt injection / retrieved instruction | Retrieved content is data, not policy; tool allowlist; server-side authorization | Adversarial fixed evaluation dataset |
| AI data leakage | Retrieve only caller-authorized records; minimize prompts; log metadata not prompt body | Tenant/role isolation tests |
| Unsafe agent action | Read-only tool allowlist; explicit human approval checkpoint | Decline/approval state tests |
| Secret leakage | `.env` ignored; `.env.example` placeholders; no provider key in browser | Secret scan in CI |
| Unsafe file upload | Production adapter must enforce MIME/size, malware scan, random object key, private bucket | Upload abuse test before enabling uploads |

Do not treat this educational implementation as a compliance certification or deploy it with real payment/customer data without a professional security review.
