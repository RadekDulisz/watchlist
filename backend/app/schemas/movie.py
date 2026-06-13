from pydantic import BaseModel, ConfigDict, Field


class MovieSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    tmdb_id: int
    title: str
    overview: str = ""
    poster_path: str = ""
    release_date: str = ""
    vote_average: float = 0.0


class MovieSearchResponse(BaseModel):
    results: list[MovieSummary]


class MovieCastMember(BaseModel):
    name: str = ""
    character: str = ""
    profile_path: str = ""


class MovieDetailResponse(MovieSummary):
    backdrop_path: str = ""
    runtime: int = 0
    genres: list[str] = []
    cast: list[MovieCastMember] = []
    vote_count: int = 0
    popularity: float = 0.0
    tagline: str = ""
    director: str = ""
    original_language: str = ""
    status: str = ""
    homepage: str = ""
    budget: int = 0
    revenue: int = 0
    production_companies: list[str] = Field(default_factory=list)
    production_countries: list[str] = Field(default_factory=list)


class TMDBMovieDetail(MovieSummary):
    pass
