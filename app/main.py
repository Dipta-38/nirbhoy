from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import Base, engine
from app.routers import auth, sites, internal, public

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Nirbhoy — Uptime & SSL Monitor", version="0.1.0")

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