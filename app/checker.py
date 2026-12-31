import asyncio, ipaddress, ssl, socket
from datetime import datetime, timezone
from urllib.parse import urlparse
import httpx
from app.config import settings

BLOCKED_HOSTS = {"localhost", "127.0.0.1", "0.0.0.0", "::1", "169.254.169.254"}

def is_safe_url(url: str) -> bool:
    try:
        p = urlparse(url)
    except Exception:
        return False
    if p.scheme not in ("http", "https"):
        return False
    host = p.hostname
    if not host or host in BLOCKED_HOSTS:
        return False
    try:
        ip = ipaddress.ip_address(host)
        if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved:
            return False
    except ValueError:
        pass
    return True

def _tls_days_left_sync(host: str):
    try:
        ctx = ssl.create_default_context()
        with socket.create_connection((host, 443), timeout=10) as sock:
            with ctx.wrap_socket(sock, server_hostname=host) as s:
                cert = s.getpeercert()
        expires = datetime.strptime(cert["notAfter"], "%b %d %H:%M:%S %Y %Z")
        expires = expires.replace(tzinfo=timezone.utc)
        return (expires - datetime.now(timezone.utc)).days
    except ssl.SSLCertVerificationError:
        return "invalid"
    except Exception:
        return None

async def tls_days_left(url: str):
    host = urlparse(url).hostname
    if not host:
        return None
    return await asyncio.to_thread(_tls_days_left_sync, host)

async def fetch_with_retry(client: httpx.AsyncClient, url: str, retries: int = 2):
    last_exc = None
    for attempt in range(retries + 1):
        try:
            return await client.get(url, timeout=settings.check_timeout,
                                    follow_redirects=True)
        except httpx.RequestError as e:
            last_exc = e
            if attempt < retries:
                await asyncio.sleep(2 ** attempt)
    raise last_exc

async def check_site(url: str, client: httpx.AsyncClient) -> dict:
    result = {
        "url": url, "time": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "up": False, "state": "down", "status": None, "ms": None,
        "https": url.startswith("https://"), "tls_days_left": None,
        "headers": {}, "final_url": url, "error": None,
    }
    try:
        r = await fetch_with_retry(client, url)
        result["status"] = r.status_code
        result["ms"] = int(r.elapsed.total_seconds() * 1000)
        result["final_url"] = str(r.url)
        result["https"] = str(r.url).startswith("https://")
        result["headers"] = dict(r.headers)
        result["up"] = r.status_code < 500
        result["state"] = ("operational" if r.status_code < 400
                           else "degraded" if r.status_code < 500 else "down")
    except httpx.RequestError as e:
        result["error"] = type(e).__name__
    except Exception as e:
        result["error"] = type(e).__name__

    if result["https"]:
        result["tls_days_left"] = await tls_days_left(url)
    return result

async def check_many(urls: list[str]) -> list[dict]:
    sem = asyncio.Semaphore(settings.max_concurrent_checks)
    async with httpx.AsyncClient() as client:
        async def _one(u):
            async with sem:
                return await check_site(u, client)
        return await asyncio.gather(*[_one(u) for u in urls])