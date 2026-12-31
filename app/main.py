import httpx
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import Base, engine, ensure_runtime_columns
from app.routers import auth, sites, internal, public
from app.config import settings

Base.metadata.create_all(bind=engine)
ensure_runtime_columns()

app = FastAPI(title="Nirbhoy — Uptime & SSL Monitor", version="0.1.0")

@app.on_event("startup")
async def configure_telegram_webhook():
    token = settings.telegram_bot_token.strip()
    base_url = settings.app_base_url.strip().rstrip("/")
    if not token or not base_url or "localhost" in base_url:
        return
    webhook_url = f"{base_url}/internal/telegram-webhook"
    async with httpx.AsyncClient() as client:
        try:
            response = await client.post(
                f"https://api.telegram.org/bot{token}/setWebhook",
                json={"url": webhook_url},
                timeout=10,
            )
            if not response.is_success:
                return
            data = response.json()
            if not data.get("ok"):
                return
        except httpx.HTTPError:
            return

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.api_route("/health", methods=["GET", "HEAD"])
def health():
    return {"status": "ok"}


app.include_router(auth.router)
app.include_router(sites.router)
app.include_router(internal.router)
app.include_router(public.router)