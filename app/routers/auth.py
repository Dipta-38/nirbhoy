from fastapi import APIRouter, Depends, HTTPException
import httpx
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import User
from app.schemas import UserCreate, UserOut, Token, TelegramSettings
from app.security import (
    hash_password,
    verify_password,
    create_token,
    create_telegram_link_token,
    get_current_user,
)
from app.alerts import send_telegram
from app.config import settings

router = APIRouter(prefix="/api/v1/auth", tags=["auth"])

@router.post("/register", response_model=UserOut)
def register(body: UserCreate, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == body.email).first():
        raise HTTPException(400, "Email already registered")
    u = User(email=body.email, password_hash=hash_password(body.password))
    db.add(u); db.commit(); db.refresh(u)
    return u

@router.post("/login", response_model=Token)
def login(form: OAuth2PasswordRequestForm = Depends(),
          db: Session = Depends(get_db)):
    u = db.query(User).filter(User.email == form.username).first()
    if not u or not verify_password(form.password, u.password_hash):
        raise HTTPException(401, "Invalid credentials")
    return Token(access_token=create_token(u.id))

@router.get("/me", response_model=UserOut)
def me(current_user: User = Depends(get_current_user)):
    return current_user

@router.post("/me/telegram/connect")
async def create_telegram_connect_link(current_user: User = Depends(get_current_user)):
    username = settings.telegram_bot_username.strip().lstrip("@")
    if not settings.telegram_bot_token:
        raise HTTPException(
            503,
            "Telegram bot is not configured on the server. Missing: TELEGRAM_BOT_TOKEN",
        )

    if not username:
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"https://api.telegram.org/bot{settings.telegram_bot_token}/getMe",
                timeout=10,
            )
        if not response.is_success:
            raise HTTPException(503, "Could not resolve Telegram bot username")
        data = response.json()
        username = data.get("result", {}).get("username", "")
        if not username:
            raise HTTPException(503, "Telegram bot username is unavailable")
    token = create_telegram_link_token(current_user.id)
    return {
        "url": f"https://t.me/{username}?start={token}",
        "expires_in_minutes": 15,
    }

@router.put("/me/telegram", response_model=UserOut)
def update_telegram_settings(body: TelegramSettings, db: Session = Depends(get_db),
                            current_user: User = Depends(get_current_user)):
    chat_id = body.telegram_chat_id.strip()
    if not chat_id:
        raise HTTPException(400, "Telegram chat ID is required")
    current_user.telegram_chat_id = chat_id
    db.commit()
    db.refresh(current_user)
    return current_user

@router.post("/me/telegram/test")
async def test_telegram(current_user: User = Depends(get_current_user)):
    if not current_user.telegram_chat_id:
        raise HTTPException(400, "Save a Telegram chat ID before testing")
    sent = await send_telegram(
        "✅ Nirbhoy Telegram alerts are connected.",
        current_user.telegram_chat_id,
    )
    if not sent:
        raise HTTPException(503, "Telegram bot is not configured on the server")
    return {"sent": True}