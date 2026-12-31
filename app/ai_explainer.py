import asyncio
import logging
from app.config import settings

logger = logging.getLogger(__name__)

PROMPT = """You are a DevOps assistant. A website monitoring check failed.
Explain in 2-3 short sentences (Bangla or English, match user) the MOST LIKELY
cause and ONE concrete remediation step. Be honest that this is a suggestion,
not a confirmed root cause.

Data:
- URL: {url}
- HTTP status: {status}
- Error type: {error}
- Response time: {ms} ms
- TLS days left: {tls}
"""

async def explain_failure(url: str, status: int | None, error: str | None,
                          ms: int | None, tls) -> str | None:
    if not settings.gemini_api_key:
        logger.warning("GEMINI_API_KEY is not set; skipping AI explanation")
        return None
    try:
        import google.generativeai as genai
        genai.configure(api_key=settings.gemini_api_key)
        model = genai.GenerativeModel("gemini-3.5-flash-lite")
        prompt = PROMPT.format(url=url, status=status, error=error, ms=ms, tls=tls)
        resp = await asyncio.to_thread(model.generate_content, prompt)
        text = (resp.text or "").strip()
        return text[:1000] if text else None
    except Exception:
        logger.exception("AI explainer failed")
        return None