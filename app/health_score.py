"""Health Score: SSL + security headers + speed + uptime → A+ to F"""

SECURITY_HEADERS = {
    "strict-transport-security": 20,
    "content-security-policy": 15,
    "x-content-type-options": 10,
    "x-frame-options": 10,
    "referrer-policy": 10,
}

def compute_health(check: dict) -> tuple[int, str]:
    score = 0

    # 1. Availability (30 pts)
    if check.get("up"):
        score += 30
        if check.get("status") and check["status"] < 400:
            score += 10  # extra for clean 2xx/3xx

    # 2. SSL (25 pts)
    tls = check.get("tls_days_left")
    if check.get("https"):
        if tls == "invalid":
            score += 0
        elif isinstance(tls, int):
            if tls > 30: score += 25
            elif tls > 7: score += 18
            elif tls > 0: score += 10
    # non-https → 0

    # 3. Security headers (20 pts)
    headers = {k.lower(): v for k, v in (check.get("headers") or {}).items()}
    for h, pts in SECURITY_HEADERS.items():
        if h in headers:
            score += min(pts, 20 - score if score < 20 else 0)
    # cap header contribution at 20
    # (simple approach: recompute)
    header_pts = sum(pts for h, pts in SECURITY_HEADERS.items() if h in headers)
    # adjust: we already added, so clamp total later

    # 4. Speed (20 pts)
    ms = check.get("ms")
    if ms is not None:
        if ms < 300: score += 20
        elif ms < 800: score += 15
        elif ms < 1500: score += 10
        elif ms < 3000: score += 5

    # clamp & grade
    score = max(0, min(100, score))
    grade = _grade(score)
    return score, grade

def _grade(score: int) -> str:
    if score >= 95: return "A+"
    if score >= 90: return "A"
    if score >= 85: return "A-"
    if score >= 80: return "B+"
    if score >= 75: return "B"
    if score >= 70: return "B-"
    if score >= 65: return "C+"
    if score >= 60: return "C"
    if score >= 50: return "D"
    return "F"