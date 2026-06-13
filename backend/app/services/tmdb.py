from time import monotonic
from typing import Any

import httpx
from fastapi import HTTPException, status

from app.core.config import settings
from app.schemas.movie import MovieCastMember, MovieDetailResponse, MovieSummary


_CACHE_TTL_SECONDS = 600.0
_search_cache: dict[str, tuple[float, list[MovieSummary]]] = {}
_popular_cache: tuple[float, list[MovieSummary]] | None = None
_movie_cache: dict[int, tuple[float, MovieSummary]] = {}


def _cache_is_fresh(created_at: float) -> bool:
    return monotonic() - created_at < _CACHE_TTL_SECONDS


def _get_cached_search(query: str) -> list[MovieSummary] | None:
    cached = _search_cache.get(query)
    if cached and _cache_is_fresh(cached[0]):
        return cached[1]
    return None


def _set_cached_search(query: str, results: list[MovieSummary]) -> None:
    _search_cache[query] = (monotonic(), results)


def _get_cached_popular() -> list[MovieSummary] | None:
    if _popular_cache and _cache_is_fresh(_popular_cache[0]):
        return _popular_cache[1]
    return None


def _set_cached_popular(results: list[MovieSummary]) -> None:
    global _popular_cache
    _popular_cache = (monotonic(), results)


def _get_cached_movie(tmdb_id: int) -> MovieSummary | None:
    cached = _movie_cache.get(tmdb_id)
    if cached and _cache_is_fresh(cached[0]):
        return cached[1]
    return None


def _set_cached_movie(tmdb_id: int, movie: MovieSummary) -> None:
    _movie_cache[tmdb_id] = (monotonic(), movie)


async def search_movies(query: str) -> list[MovieSummary]:
    if not settings.tmdb_api_key:
        return []

    normalized_query = query.strip().lower()
    cached = _get_cached_search(normalized_query)
    if cached is not None:
        return cached

    params = {"api_key": settings.tmdb_api_key, "query": query, "language": "pl-PL"}
    async with httpx.AsyncClient(base_url=settings.tmdb_base_url, timeout=10.0) as client:
        response = await client.get("/search/movie", params=params)
        response.raise_for_status()
        payload: dict[str, Any] = response.json()

    results: list[MovieSummary] = []
    for item in payload.get("results", []):
        results.append(
            MovieSummary(
                tmdb_id=item["id"],
                title=item.get("title", ""),
                overview=item.get("overview", ""),
                poster_path=item.get("poster_path", ""),
                release_date=item.get("release_date", ""),
                vote_average=float(item.get("vote_average", 0.0)),
            )
        )

    _set_cached_search(normalized_query, results)
    return results


async def popular_movies() -> list[MovieSummary]:
    if not settings.tmdb_api_key:
        return []

    cached = _get_cached_popular()
    if cached is not None:
        return cached

    params = {"api_key": settings.tmdb_api_key, "language": "pl-PL"}
    async with httpx.AsyncClient(base_url=settings.tmdb_base_url, timeout=10.0) as client:
        response = await client.get("/movie/popular", params=params)
        response.raise_for_status()
        payload: dict[str, Any] = response.json()

    results: list[MovieSummary] = []
    for item in payload.get("results", []):
        results.append(
            MovieSummary(
                tmdb_id=item["id"],
                title=item.get("title", ""),
                overview=item.get("overview", ""),
                poster_path=item.get("poster_path", ""),
                release_date=item.get("release_date", ""),
                vote_average=float(item.get("vote_average", 0.0)),
            )
        )

    _set_cached_popular(results)
    return results


async def fetch_movie_by_tmdb_id(tmdb_id: int) -> MovieSummary:
    if not settings.tmdb_api_key:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="TMDB API key is not configured")

    cached = _get_cached_movie(tmdb_id)
    if cached is not None:
        return cached

    params = {"api_key": settings.tmdb_api_key, "language": "pl-PL"}
    async with httpx.AsyncClient(base_url=settings.tmdb_base_url, timeout=10.0) as client:
        response = await client.get(f"/movie/{tmdb_id}", params=params)
        if response.status_code == 404:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Movie not found in TMDB")
        response.raise_for_status()
        payload: dict[str, Any] = response.json()

    movie = MovieSummary(
        tmdb_id=payload["id"],
        title=payload.get("title", ""),
        overview=payload.get("overview", ""),
        poster_path=payload.get("poster_path", ""),
        release_date=payload.get("release_date", ""),
        vote_average=float(payload.get("vote_average", 0.0)),
    )

    _set_cached_movie(tmdb_id, movie)
    return movie


async def fetch_movie_detail(tmdb_id: int) -> MovieDetailResponse:
    if not settings.tmdb_api_key:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="TMDB API key is not configured")

    params = {"api_key": settings.tmdb_api_key, "language": "pl-PL", "append_to_response": "credits"}
    async with httpx.AsyncClient(base_url=settings.tmdb_base_url, timeout=10.0) as client:
        response = await client.get(f"/movie/{tmdb_id}", params=params)
        if response.status_code == 404:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Movie not found in TMDB")
        response.raise_for_status()
        payload: dict[str, Any] = response.json()

    credits = payload.get("credits", {}) if isinstance(payload, dict) else {}
    cast_items = credits.get("cast", [])[:8] if isinstance(credits, dict) else []
    crew_items = credits.get("crew", []) if isinstance(credits, dict) else []
    director = next(
        (
            member.get("name", "")
            for member in crew_items
            if member.get("department") == "Directing" and member.get("job") == "Director" and member.get("name")
        ),
        "",
    )

    return MovieDetailResponse(
        tmdb_id=payload.get("id", tmdb_id),
        title=payload.get("title", ""),
        overview=payload.get("overview", ""),
        poster_path=payload.get("poster_path", ""),
        release_date=payload.get("release_date", ""),
        vote_average=float(payload.get("vote_average", 0.0)),
        backdrop_path=payload.get("backdrop_path", ""),
        runtime=int(payload.get("runtime", 0) or 0),
        genres=[item.get("name", "") for item in payload.get("genres", []) if item.get("name")],
        cast=[
            MovieCastMember(
                name=member.get("name", ""),
                character=member.get("character", ""),
                profile_path=member.get("profile_path", ""),
            )
            for member in cast_items
            if member.get("name") and member.get("profile_path")
        ],
        vote_count=int(payload.get("vote_count", 0) or 0),
        popularity=float(payload.get("popularity", 0.0)),
        tagline=payload.get("tagline", ""),
        director=director,
        original_language=payload.get("original_language", ""),
        status=payload.get("status", ""),
        homepage=payload.get("homepage", ""),
        budget=int(payload.get("budget", 0) or 0),
        revenue=int(payload.get("revenue", 0) or 0),
        production_companies=[item.get("name", "") for item in payload.get("production_companies", []) if item.get("name")],
        production_countries=[item.get("name", "") for item in payload.get("production_countries", []) if item.get("name")],
    )
