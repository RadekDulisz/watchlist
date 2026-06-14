from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import auth, health, movies, watchlist
from app.core.config import settings
from app.db.session import create_db_tables


app = FastAPI(title="Movie Watchlist API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def on_startup() -> None:
    create_db_tables()


api_prefix = settings.api_v1_prefix

app.include_router(health.router, prefix=api_prefix)
app.include_router(auth.router, prefix=f"{api_prefix}/auth", tags=["auth"])
app.include_router(movies.router, prefix=f"{api_prefix}/movies", tags=["movies"])
app.include_router(watchlist.router, prefix=f"{api_prefix}/watchlist", tags=["watchlist"])


@app.get("/")
def root() -> dict[str, str]:
    return {"name": "Movie Watchlist API", "status": "ready"}
