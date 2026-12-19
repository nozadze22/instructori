# Theory service — Fly.io

Frontend იყენებს `THEORY_SERVICE_URL` → `https://simdrive-pro-theory.fly.dev` (იხ. `frontend/src/lib/site-config.ts`).

## პირველი დეპლოი

1. **Fly აპი** (სახელი უნდა ემთხვეოდეს `fly.toml`-ში `app =`):

   ```bash
   cd theory
   fly apps create simdrive-pro-theory
   # ან თუ აპი უკვე შექმნილია სხვა სახელით — შეცვალე `app =` fly.toml-ში და site-config-ში URL.
   ```

2. **სეკრეტები** (იგივე Neon + იგივე `JWT_SECRET` რაც `simdrive-pro-api`-ზე):

   ```powershell
   # repo root
   .\scripts\sync-fly-theory-secrets.ps1
   ```

3. **დეპლოი**:

   ```bash
   cd theory
   fly deploy
   ```

4. **Frontend** — `frontend/wrangler.jsonc` → `vars.THEORY_SERVICE_URL` = `https://simdrive-pro-theory.fly.dev` (დეპლოი: `pnpm deploy:cf` ან GitHub `cloudflare-frontend.yml`).

## GitHub Actions

`simdrive-pro-theory` ცალკე Fly ანგარიშზეა. რეპოს **Settings → Secrets and variables → Actions**-ში დაამატე:

| Secret | რა არის |
|--------|---------|
| `FLY_API_TOKEN_THEORY` | deploy token theory ანგარიშიდან |

Token შექმნა (იმ ანგარიშზე, სადაც theory აპია):

```bash
fly tokens create deploy -a simdrive-pro-theory -x 999999h
```

## შემოწმება

- `https://simdrive-pro-theory.fly.dev/api/health`
- საიტზე `/theory` — კატეგორიების სია ჩაიტვირთოს (არა 502).

## მიგრაცია

ყოველ `fly deploy`-ზე გაეშვება `prisma migrate deploy` (`release_command`). `DIRECT_DATABASE_URL` ან pooler-ის გარეშე `DATABASE_URL` საჭიროა.

## ბანკის იმპორტი / production seed

- **ახალი ბანკი JSON-დან:** `pnpm bootstrap:bank-*` (dev `DATABASE_URL`).
- **Dev → production (ყველა ბილეთი + საგამოცდო pool):** `theory/.env`-ში `DATABASE_URL` (dev) + `PRODUCTION_DATABASE_URL` / `DIRECT_DATABASE_URL` (prod), შემდეგ repo root:

  ```powershell
  .\scripts\seed-theory-production-from-dev.ps1
  ```

  ან `theory`-ში: `node scripts/copy-theory-bank-dev-to-prod.mjs --confirm` (გაწყვეტილი კოპირებისთვის `--resume`).