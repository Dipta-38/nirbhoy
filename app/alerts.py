import httpx
from html import escape
from app.config import settings

TELEGRAM_API = "https://api.telegram.org/bot{token}/{method}"

async def send_telegram(text: str, chat_id: str | None = None,
                        reply_markup: dict | None = None):
    token = settings.telegram_bot_token
    cid = chat_id
    if not token or not cid:
        return False
    payload = {"chat_id": cid, "text": text, "parse_mode": "HTML"}
    if reply_markup:
        payload["reply_markup"] = reply_markup
    async with httpx.AsyncClient() as c:
        response = await c.post(
            TELEGRAM_API.format(token=token, method="sendMessage"),
            json=payload,
            timeout=10,
        )
    if not response.is_success:
        raise RuntimeError(f"Telegram send failed ({response.status_code}): {response.text}")
    data = response.json()
    if not data.get("ok"):
        raise RuntimeError(f"Telegram send failed: {data.get('description', 'Unknown error')}")
    return True

def down_markup(site_id: int) -> dict:
    return {
        "inline_keyboard": [[
            {"text": "🔄 Recheck Now", "callback_data": f"recheck:{site_id}"},
            {"text": "📋 Incident Report", "callback_data": f"report:{site_id}"},
        ]]
    }

async def alert_down(site_name: str, url: str, status: int | None,
                     error: str | None, ai_text: str | None,
                     site_id: int, chat_id: str | None = None):
    if not chat_id:
        return
    lines = [f"🔴 <b>DOWN</b>: {escape(site_name)}", f"URL: {escape(url)}"]
    if status: lines.append(f"Status: {status}")
    if error: lines.append(f"Error: {escape(error)}")
    if ai_text:
        lines.append(f"\n🤖 <b>AI Analysis:</b>\n{escape(ai_text)}")
    await send_telegram("\n".join(lines), chat_id, down_markup(site_id))

async def alert_recovery(site_name: str, url: str, downtime_min: int,
                         chat_id: str | None = None):
    if not chat_id:
        return
    text = (f"🟢 <b>RECOVERED</b>: {escape(site_name)}\n"
            f"URL: {escape(url)}\nDowntime: ~{downtime_min} min")
    await send_telegram(text, chat_id)

async def alert_ssl_expiry(site_name: str, url: str, days: int,
                           chat_id: str | None = None):
    if not chat_id:
        return
    text = (f"⚠️ <b>SSL Expiry Warning</b>: {escape(site_name)}\n"
            f"URL: {escape(url)}\nExpires in {days} days")
    await send_telegram(text, chat_id)