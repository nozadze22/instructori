# License service — Fly.io

Frontend იყენებს `LICENSE_SERVICE_URL` → `https://simdrive-pro-license.fly.dev`.

აპი იგივე Fly ანგარიშზეა, რაც `simdrive-pro-theory` (`instructortheory0`).

## Fly secrets (`simdrive-pro-license`)

უკვე დაყენებულია:

- `DATABASE_URL`
- `LICENSE_INTERNAL_SECRET`
- `CORS_ORIGIN`
- `EXAM_SLOTS_SYNC_ENABLED`

## Main API (`simdrive-pro-api`, მეორე Fly ანგარიში)

```text
LICENSE_SERVICE_URL=https://simdrive-pro-license.fly.dev
LICENSE_INTERNAL_SECRET=<იგივე რაც license აპზე>
```

## GitHub Actions

იგივე secret რაც theory-სთვის: `FLY_API_TOKEN_THEORY`.

ძველი app-scoped token (`-a simdrive-pro-theory`) license-ს ვერ დაინახავს. შეცვალე org token-ით:

```powershell
flyctl auth login
cd C:\Users\giorg\Desktop\instructor
flyctl tokens create org -o personal -x 999999h
```

Health: `https://simdrive-pro-license.fly.dev/`
