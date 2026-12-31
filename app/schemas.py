from datetime import datetime
from pydantic import BaseModel, EmailStr, HttpUrl, field_validator
from app.checker import is_safe_url

class UserCreate(BaseModel):
    email: EmailStr
    password: str

class UserOut(BaseModel):
    id: int
    email: str
    telegram_chat_id: str | None = None
    class Config:
        from_attributes = True

class TelegramSettings(BaseModel):
    telegram_chat_id: str

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"

class SiteCreate(BaseModel):
    url: HttpUrl
    name: str
    check_interval: int = 300
    is_public: bool = False

    @field_validator("url")
    @classmethod
    def validate_safe(cls, v):
        if not is_safe_url(str(v)):
            raise ValueError("URL not allowed (SSRF protection)")
        return v

class SiteOut(BaseModel):
    id: int
    url: str
    name: str
    slug: str
    is_public: bool
    last_state: str
    class Config:
        from_attributes = True

class CheckOut(BaseModel):
    checked_at: datetime
    up: bool
    status_code: int | None
    response_ms: int | None
    tls_days_left: int | None
    health_grade: str | None
    health_score: int | None
    class Config:
        from_attributes = True