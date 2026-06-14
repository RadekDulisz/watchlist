from pydantic import BaseModel, ConfigDict

from app.schemas.movie import MovieSummary


class WatchlistCreateRequest(BaseModel):
    tmdb_id: int
    note: str = ""
    title: str = ""
    overview: str = ""
    poster_path: str = ""
    release_date: str = ""
    vote_average: float = 0.0


class WatchlistUpdateRequest(BaseModel):
    watched: bool
    note: str = ""


class WatchlistItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    watched: bool
    note: str
    movie: MovieSummary


class WatchlistListResponse(BaseModel):
    items: list[WatchlistItemResponse]
