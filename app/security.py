from datetime import datetime, timedelta, timezone
import base64
import hashlib
import hmac
import json
import time
from jose import jwt, JWTError
from passlib.context import CryptContext
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from app.config import settings
from app.database import get_db
from app.models import User

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login")


def hash_password(p: str) -> str:
    return pwd_context.hash(p)


def verify_password(p: str, h: str) -> bool:
    return pwd_context.verify(p, h)


def create_token(user_id: int) -> str:
    exp = datetime.now(timezone.utc) + timedelta(minutes=settings.jwt_expire_minutes)
    return jwt.encode(
        {"sub": str(user_id), "exp": exp},
        settings.jwt_secret,
        algorithm=settings.jwt_algorithm,
    )


def create_telegram_link_token(user_id: int) -> str:
    """Short token (<=64 chars) for Telegram /start deep link."""
    payload = json.dumps({"s": user_id, "e": int(time.time()) + 900}).encode()
    sig = hmac.new(settings.jwt_secret.encode(), payload, hashlib.sha256).digest()[:10]
    raw = payload + sig
    return base64.urlsafe_b64encode(raw).decode().rstrip("=")


def verify_telegram_link_token(token: str) -> int:
    """Verify short Telegram connect token and return user_id."""
    pad = "=" * (-len(token) % 4)
    try:
        raw = base64.urlsafe_b64decode(token + pad)
    except Exception as exc:
        raise ValueError("Invalid token encoding") from exc
    if len(raw) <= 10:
        raise ValueError("Invalid token length")
    payload, sig = raw[:-10], raw[-10:]
    expected = hmac.new(settings.jwt_secret.encode(), payload, hashlib.sha256).digest()[:10]
    if not hmac.compare_digest(sig, expected):
        raise ValueError("Invalid token signature")
    try:
        data = json.loads(payload)
        exp = int(data["e"])
        user_id = int(data["s"])
    except (KeyError, ValueError, TypeError) as exc:
        raise ValueError("Invalid token payload") from exc
    if exp < int(time.time()):
        raise ValueError("Token expired")
    return user_id


def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> User:
    cred_exc = HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid credentials")
    try:
        payload = jwt.decode(
            token,
            settings.jwt_secret,
            algorithms=[settings.jwt_algorithm],
        )
        user_id = int(payload["sub"])
    except (JWTError, KeyError, ValueError):
        raise cred_exc
    user = db.get(User, user_id)
    if not user:
        raise cred_exc
    return user