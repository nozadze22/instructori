# Phase 3 — Missing Instructori API contracts

The AI gateway **does not** call Prisma or Postgres. Tools below require these backend routes.

## Booking (blocking real create/get/cancel)

| Tool | Required contract | Status |
|------|-------------------|--------|
| `booking.get` | `GET /bookings/:id` — response scoped to authenticated `userId` | **Not implemented** on `backend/` |
| `booking.create` | `POST /bookings` — body validated; ownership server-side | **Not implemented** |
| `booking.cancel` | `POST` or `PATCH /bookings/:id/cancel` — idempotent | **Not implemented** |

Until these exist, tools return `API_NOT_AVAILABLE` with a safe message to the model.  
**Approval UI is already wired** (`needsApproval: true`) so UX is ready when the API lands.

## Instructor search

| Tool | Actual API used | Gap |
|------|-----------------|-----|
| `instructor.search` | `GET /public/instructors/catalog-preview` (guest) or `GET /instructors` (ACTIVE JWT) | No free-text search parameter in backend — tool documents `sort` + `limit` only |

## Exam info

| Tool | APIs used |
|------|-----------|
| `exam.info` | `license-service`: `GET /public/exam-slots/meta`, `GET /public/exam-slots/summary`; optional `backend`: `GET /exam-slot-watches` when `includeUserWatches: true` |

Official practical exam booking remains external (`bookingUrl` from license meta when present).

## Authentication integration

Production chat must pass the user's Instructori **access JWT** to the Worker via:

- Header `x-instructori-access-token` (preferred), or
- `Authorization: Bearer <access_token>`

The AI service validates it with `GET /auth/me` and **overwrites** `userId` / `role` from the response.

`AI_GATEWAY_DEV_HEADER_AUTH=true` (local only) allows header-only identity without JWT — **disable in production**.