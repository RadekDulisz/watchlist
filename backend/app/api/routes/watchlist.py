from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_db
from app.models import Movie, User, WatchlistItem
from app.schemas.movie import MovieSummary
from app.schemas.watchlist import WatchlistCreateRequest, WatchlistItemResponse, WatchlistUpdateRequest
from app.services.tmdb import fetch_movie_by_tmdb_id


router = APIRouter()


@router.get("", response_model=list[WatchlistItemResponse])
def list_items(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)) -> list[WatchlistItemResponse]:
    items = (
        db.query(WatchlistItem)
        .join(WatchlistItem.movie)
        .filter(WatchlistItem.user_id == current_user.id)
        .order_by(WatchlistItem.added_at.desc())
        .all()
    )
    return [
        WatchlistItemResponse(
            id=item.id,
            watched=item.watched,
            note=item.note,
            movie=MovieSummary.model_validate(item.movie),
        )
        for item in items
    ]


@router.post("", response_model=WatchlistItemResponse)
async def create_item(
    payload: WatchlistCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> WatchlistItemResponse:
    existing_item = (
        db.query(WatchlistItem)
        .join(WatchlistItem.movie)
        .filter(WatchlistItem.user_id == current_user.id, Movie.tmdb_id == payload.tmdb_id)
        .first()
    )
    if existing_item is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Movie already in watchlist")

    movie = db.query(Movie).filter(Movie.tmdb_id == payload.tmdb_id).first()
    if movie is None:
        try:
            movie_summary = await fetch_movie_by_tmdb_id(payload.tmdb_id)
        except HTTPException as exc:
            if exc.status_code != status.HTTP_503_SERVICE_UNAVAILABLE:
                raise

            movie_summary = MovieSummary(
                tmdb_id=payload.tmdb_id,
                title=payload.title or f"Film #{payload.tmdb_id}",
                overview=payload.overview,
                poster_path=payload.poster_path,
                release_date=payload.release_date,
                vote_average=payload.vote_average,
            )

        movie = Movie(
            tmdb_id=movie_summary.tmdb_id,
            title=movie_summary.title,
            overview=movie_summary.overview,
            poster_path=movie_summary.poster_path,
            release_date=movie_summary.release_date,
            vote_average=movie_summary.vote_average,
        )
        db.add(movie)
        db.flush()

    item = WatchlistItem(user_id=current_user.id, movie_id=movie.id, watched=False, note=payload.note)
    db.add(item)
    db.commit()
    db.refresh(item)

    return WatchlistItemResponse(id=item.id, watched=item.watched, note=item.note, movie=MovieSummary.model_validate(movie))


@router.patch("/{item_id}", response_model=WatchlistItemResponse)
def update_item(
    item_id: int,
    payload: WatchlistUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> WatchlistItemResponse:
    item = (
        db.query(WatchlistItem)
        .join(WatchlistItem.movie)
        .filter(WatchlistItem.id == item_id, WatchlistItem.user_id == current_user.id)
        .first()
    )
    if item is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Watchlist item not found")

    item.watched = payload.watched
    item.note = payload.note
    db.commit()
    db.refresh(item)

    return WatchlistItemResponse(id=item.id, watched=item.watched, note=item.note, movie=MovieSummary.model_validate(item.movie))


@router.delete("/{item_id}", status_code=204)
def delete_item(
    item_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> None:
    item = db.query(WatchlistItem).filter(WatchlistItem.id == item_id, WatchlistItem.user_id == current_user.id).first()
    if item is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Watchlist item not found")

    db.delete(item)
    db.commit()


@router.post("/sync", response_model=list[WatchlistItemResponse])
async def sync_watchlist(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[WatchlistItemResponse]:
    items = db.query(WatchlistItem).filter(WatchlistItem.user_id == current_user.id).all()
    updated: list[WatchlistItemResponse] = []

    for item in items:
        movie_summary = await fetch_movie_by_tmdb_id(item.movie.tmdb_id)
        item.movie.title = movie_summary.title
        item.movie.overview = movie_summary.overview
        item.movie.poster_path = movie_summary.poster_path
        item.movie.release_date = movie_summary.release_date
        item.movie.vote_average = movie_summary.vote_average
        updated.append(WatchlistItemResponse(id=item.id, watched=item.watched, note=item.note, movie=movie_summary))

    db.commit()
    return updated
