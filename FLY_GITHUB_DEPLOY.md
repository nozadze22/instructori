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
flyctl apps list    # must show api, chat, notification
flyctl tokens create deploy -x 999999h
```

Important:

- Use **org** deploy token: `flyctl tokens create deploy -x 999999h`
- **Do not** pass `-a simdrive-pro-api` — that token only sees one app and chat/notification deploy will fail with `unauthorized` or preflight errors.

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