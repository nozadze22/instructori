# Chat — Fly.io (სხვა ანგარიშიც შეიძლება)

## ლოკალური / ხელით deploy (მეორე Fly ანგარიში)

```powershell
$env:FLY_API_TOKEN = "FlyV1_..."   # deploy token იმ ანგარიშიდან, სადაც chat აპია
cd chat
fly deploy
```

ან `fly auth login` იმ იმეილით, სადაც chat შექმნილია.

`chat/fly.toml`-ში `app =` უნდა ემთხვეოდეს შენს აპის სახელს.

## GitHub Actions

რეპოს **Settings → Secrets → Actions**:

| Secret | რა არის |
|--------|---------|
| `FLY_API_TOKEN` | token API / notification ანგარიშისთვის |
| `FLY_API_TOKEN_THEORY` | **მხოლოდ theory** — deploy token theory ანგარიშიდან |

**არ** დაამატო `FLY_API_TOKEN_CHAT`, თუ chat იმავე ანგარიშზეა რაც API/notification — workflow იყენებს მხოლოდ `FLY_API_TOKEN`-ს.

Chat token შექმნა (იმ ანგარიშზე, სადაც chat აპია):

```bash
fly tokens create deploy -a simdrive-pro-chat -x 999999h
```

## Frontend (Vercel / სხვა)

`CHAT_SERVICE_URL` და `NEXT_PUBLIC_CHAT_SOCKET_URL` = chat-ის **რეალური** URL (მაგ. `https://simdrive-pro-chat.fly.dev`).

## სეკრეტები chat აპზე

```powershell
.\scripts\sync-fly-chat-secrets.ps1 -ChatAppName simdrive-pro-chat
```

თუ chat სხვა ანგარიშზეა, პირველ ბრძანებაზე დაამატე:

```powershell
$env:FLY_API_TOKEN = "FlyV1_..."
```

`MAIN_API_URL` მაინც მიუთითებს მთავარ API-ზე (`simdrive-pro-api.fly.dev`), თუნდაც ის სხვა ანგარიშზე იყოს — HTTPS-ით მუშაობს.