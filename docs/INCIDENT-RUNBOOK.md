# Incident simulation and RCA template

## Scenarios
1. **Last item oversell:** seed one unit; run two distinct customer reservations/checkout requests concurrently. Expected: exactly one success, stock never negative.
2. **Stale reservation:** reserve one unit, advance expiry in a test fixture, run expiry worker, verify release ledger and available stock. The current project records expiry but requires the worker to be enabled.
3. **Payment/order mismatch:** deliver a valid signed sandbox event; compare payment/order states and audit event.
4. **Duplicate webhook/refund:** replay same provider event ID; expect one processed event and one refund state transition.
5. **Slow search:** inspect query plan, add measured index only after reproducing and recording baseline/after latency.
6. **Shipping callback failure:** submit invalid signature then valid retry; invalid event must not mutate order.
7. **AI provider outage or unsafe proposal:** disable AI flag/provider, verify core catalog/cart/checkout remain usable; require human approval and prevent agent tool writes.

## RCA report
- Incident ID / time window:
- Customer/business impact:
- Detection signal and correlation IDs:
- Reproduction steps and environment:
- Timeline:
- Root cause (code, data, config or dependency):
- Containment:
- Recovery and data reconciliation:
- Regression test added:
- Preventive action / owner / due date:
- Verification evidence:
