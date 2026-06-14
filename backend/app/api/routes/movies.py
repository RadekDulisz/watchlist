import mimetypes
from urllib.parse import urlparse

import httpx
from fastapi import APIRouter, HTTPException, Query, Response, status

from app.core.config import settings
from app.schemas.movie import MovieDetailResponse, MovieSearchResponse, MovieSummary
from app.services.tmdb import fetch_movie_by_tmdb_id, fetch_movie_detail, popular_movies, search_movies


router = APIRouter()


@router.get("/image-proxy")
async def image_proxy(path: str = Query(min_length=1)) -> Response:
    if not settings.tmdb_api_key:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="TMDB API key is not configured")

    parsed = urlparse(path)
    if parsed.scheme or parsed.netloc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Only relative TMDB image paths are allowed")

    image_url = f"https://image.tmdb.org/t/p/w780{path}"
    async with httpx.AsyncClient(timeout=15.0) as client:
        response = await client.get(image_url)
        if response.status_code == 404:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Image not found")
        response.raise_for_status()

    content_type = response.headers.get("content-type") or mimetypes.guess_type(path)[0] or "image/jpeg"
    return Response(content=response.content, media_type=content_type)


@router.get("/search", response_model=MovieSearchResponse)
async def search(query: str = Query(min_length=2)) -> MovieSearchResponse:
    results = await search_movies(query)
    return MovieSearchResponse(results=results)


@router.get("/popular", response_model=MovieSearchResponse)
async def popular() -> MovieSearchResponse:
    results = await popular_movies()
    return MovieSearchResponse(results=results)


@router.get("/{tmdb_id}", response_model=MovieSummary)
async def get_movie(tmdb_id: int) -> MovieSummary:
    try:
        return await fetch_movie_by_tmdb_id(tmdb_id)
    except HTTPException as exc:
        if exc.status_code == status.HTTP_503_SERVICE_UNAVAILABLE:
            raise
        raise


@router.get("/{tmdb_id}/detail", response_model=MovieDetailResponse)
async def get_movie_detail(tmdb_id: int) -> MovieDetailResponse:
    return await fetch_movie_detail(tmdb_id)
