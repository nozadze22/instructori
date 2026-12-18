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

4. **Frontend (Fly `simdrive-pro-web`)** — სერვერული proxy:

   ```bash
   fly secrets set THEORY_SERVICE_URL=https://simdrive-pro-theory.fly.dev -a simdrive-pro-web
   ```

   Vercel-ზე: `THEORY_SERVICE_URL` იგივე მნიშვნელობა Environment Variables-ში.

## შემოწმება

- `https://simdrive-pro-theory.fly.dev/api/health`
- საიტზე `/theory` — კატეგორიების სია ჩაიტვირთოს (არა 502).

## მიგრაცია

ყოველ `fly deploy`-ზე გაეშვება `prisma migrate deploy` (`release_command`). `DIRECT_DATABASE_URL` ან pooler-ის გარეშე `DATABASE_URL` საჭიროა.

## ბანკის იმპორტი

იმპორტი ლოკალურად Neon-ზე რჩება (`pnpm bootstrap:bank-*`). Production DB უკვე იმავე `DATABASE_URL`-ით იქნება გამოყენებული, თუ სეკრეტები სწორია.