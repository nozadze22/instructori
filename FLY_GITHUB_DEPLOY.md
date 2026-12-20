# Fly.io — GitHub Actions deploy tokens

## Two Fly accounts

| Account | Apps |
|---------|------|
| Main (e.g. `instructorinst@gmail.com`) | `simdrive-pro-api`, `simdrive-pro-chat`, `simdrive-pro-notification` |
| Theory (e.g. `instructortheory0@gmail.com`) | `simdrive-pro-theory` |

## GitHub Secrets (Settings → Secrets → Actions)

| Secret | How to create |
|--------|----------------|
| `FLY_API_TOKEN` | Log into **main** account, then org deploy token (see below) |
| `FLY_API_TOKEN_THEORY` | Log into **theory** account: `flyctl tokens create deploy -a simdrive-pro-theory -x 999999h` |

Do **not** set `FLY_API_TOKEN_CHAT` when chat is on the main account.

## Main account token (API + chat + notification)

```powershell
flyctl auth logout
flyctl auth login   # main account email
flyctl apps list    # must show api, chat, notification (OWNER column = org slug, usually personal)

# Run from repo root — NOT from backend/ (fly.toml there would scope a deploy token to simdrive-pro-api only).
cd C:\Users\giorg\Desktop\instructor
flyctl tokens create org -o personal -x 999999h
```

Important:

- Use **`flyctl tokens create org -o personal`**, not `tokens create deploy` from `backend/` or `chat/`.
- `tokens create deploy` (with or without `-a`) is **per-app**; from a folder with `fly.toml` it binds to that app only → CI sees only `simdrive-pro-api`.
- **Do not** pass `-a simdrive-pro-api` on deploy tokens for GitHub `FLY_API_TOKEN`.

Paste the **full** `FlyV1_...` line into GitHub secret `FLY_API_TOKEN`.

Verify before saving:

```powershell
$env:FLY_API_TOKEN = "<paste token>"
flyctl apps list
```

You should see all three main apps.

## Theory token

```powershell
flyctl auth login   # theory account
flyctl tokens create deploy -a simdrive-pro-theory -x 999999h
```

Paste into `FLY_API_TOKEN_THEORY`.