# BOG saved-card / subscription (merchant checklist)

Official docs:

- [Save card for recurring](https://api.bog.ge/docs/en/payments/saved-card/recurrent)
- [Create order `save_card`](https://api.bog.ge/docs/en/payments/standard-process/create-order) — values `recurrent` | `subscription`
- [Automatic payment (offline subscribe)](https://api.bog.ge/docs/en/payments/saved-card/offline-payment) — `POST /payments/v1/ecommerce/orders/{parent_order_id}/subscribe`

## What this codebase does

1. **Initial checkout** with `saveCardForSubscription=true`:
   - Creates ecommerce order with `save_card: "subscription"`.
   - Also calls `PUT /payments/v1/orders/{order_id}/cards` when available (belt-and-suspenders).
2. **After PAID**: stores `InstructorPaymentMethod.bogParentOrderId` = BOG order id and opens `InstructorSubscription` with `nextChargeAt` ≈ entitlement end.
3. **Renewal worker**: for due `ACTIVE` subscriptions, creates a `RENEWAL` `PaymentOrder` and calls subscribe offline (or mock fulfill). Callback reuses existing fulfillment.
4. **Change card** (`POST /payments/subscriptions/:id/change-card`):
   - Creates a `CARD_UPDATE` order for `renewPriceGel` with `save_card: "subscription"`.
   - After PAID: new parent becomes default method; old parent is revoked and deleted via BOG `DELETE …/charges/card/{id}`; period stacks like entitlement.

## Merchant enablement

Contact Bank of Georgia to enable **automatic subscription payments** on the ecommerce merchant. Without it, `save_card=subscription` / `/subscribe` may return errors; checkout still works as one-time payment if save-card is skipped.

## Env

```
PAYMENT_SUBSCRIPTIONS_ENABLED=1
PAYMENT_RENEWAL_REMINDER_DAYS=3
```