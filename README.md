# Movie Watchlist

Aplikacja do zarządzania listą filmów do obejrzenia z integracją TMDB.  
Projekt składa się z:

- **Backendu**: FastAPI (REST API + JWT + SQLAlchemy)
- **Frontendu**: React + Vite (TypeScript)

---

## Spis treści

- [Funkcjonalności](#funkcjonalności)
- [Technologie](#technologie)
- [Struktura projektu](#struktura-projektu)
- [Wymagania środowiskowe](#wymagania-środowiskowe)
- [Konfiguracja](#konfiguracja)
- [Uruchomienie lokalne](#uruchomienie-lokalne)
- [REST API](#rest-api)
- [Schemat bazy danych](#schemat-bazy-danych)
- [Uwierzytelnianie i bezpieczeństwo](#uwierzytelnianie-i-bezpieczeństwo)
- [Synchronizacja danych](#synchronizacja-danych)
- [Najczęstsze problemy](#najczęstsze-problemy)

---

## Funkcjonalności

- Rejestracja i logowanie użytkownika
- Uwierzytelnianie oparte o JWT
- Wyszukiwanie filmów w TMDB
- Lista popularnych filmów
- Podgląd szczegółów filmu
- Watchlista użytkownika:
  - dodawanie filmu
  - edycja statusu `watched` i notatki
  - usuwanie filmu
- Synchronizacja danych watchlisty z danymi TMDB (`/watchlist/sync`)
- Prosty responsywny interfejs webowy

---

## Technologie

### Backend
- Python 3.11+
- FastAPI
- SQLAlchemy 2.x
- Pydantic Settings
- python-jose (JWT)
- HTTPX
- Uvicorn

### Frontend
- React 19
- TypeScript
- Vite

### Baza danych
- Domyślnie **SQLite** (`sqlite:///./movie_watchlist.db`)
- Możliwa podmiana `DATABASE_URL` (np. PostgreSQL)

---

## Struktura projektu

```text
watchlist/
├── backend/
│   ├── app/
│   │   ├── api/routes/        # endpointy (auth, movies, watchlist, health)
│   │   ├── core/              # konfiguracja aplikacji
│   │   ├── db/                # silnik i sesje SQLAlchemy
│   │   ├── schemas/           # modele request/response
│   │   ├── services/          # logika TMDB, security
│   │   ├── main.py            # punkt wejścia FastAPI
│   │   └── models.py          # modele bazy danych
│   └── pyproject.toml
├── frontend/
│   ├── src/
│   │   ├── lib/api.ts         # komunikacja z backendem
│   │   ├── App.tsx            # główny komponent
│   │   └── styles/
│   ├── package.json
│   └── vite.config.ts
└── README.md
```
## Wymagania środowiskowe

- Python 3.11+
- Node.js 20+ (zalecane)
- npm 10+ (zalecane)

---

## Konfiguracja

Utwórz plik `backend/.env` i wpisz:

```env
DATABASE_URL=sqlite:///./movie_watchlist.db
JWT_SECRET_KEY=twoj_secret_key
TMDB_API_KEY=twoj_klucz_tmdb
```

Opcjonalnie możesz utworzyć plik frontend/.env:
```
VITE_API_BASE_URL=http://127.0.0.1:8000/api/v1
```
Jeśli VITE_API_BASE_URL nie jest ustawione, frontend domyślnie używa /api/v1.

## Uruchomienie lokalne

### 1) Backend
```
cd /ścieżka/do/watchlist/backend
python -m venv .venv
source .venv/bin/activate   # Linux/macOS
# .venv\Scripts\activate    # Windows PowerShell

pip install -e .
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000

```
Backend będzie dostępny pod adresem:
```
http://127.0.0.1:8000
```

### 2) Frontend
W nowym terminalu uruchom:
```
cd /ścieżka/do/watchlist/frontend
npm install
npm run dev -- --host 127.0.0.1 --port 5174
```
Frontend będzie dostępny pod adresem:
```
http://127.0.0.1:5174
```

## REST API
Bazowy prefix: /api/v1

### Health
- ```GET /health — status serwera```
### Auth
- ```POST /auth/register — rejestracja```
- ```POST /auth/login — logowanie```
- ```GET /auth/me — dane aktualnego użytkownika (wymaga tokenu Bearer)```
### Movies
- ```GET /movies/search?query=... — wyszukiwanie (min. 2 znaki)```
- ```GET /movies/popular — popularne filmy```
- ```GET /movies/{tmdb_id} — skrócone dane filmu```
- ```GET /movies/{tmdb_id}/detail — szczegóły filmu```
- ```GET /movies/image-proxy?path=... — proxy obrazków TMDB```
### Watchlist (wymaga tokenu Bearer)
- ```GET /watchlist — lista użytkownika```
- ```POST /watchlist — dodanie filmu```
- ```PATCH /watchlist/{item_id} — aktualizacja (watched, note)```
- ```DELETE /watchlist/{item_id} — usunięcie pozycji```
- ```POST /watchlist/sync — synchronizacja metadanych filmów z TMDB```

## Schemat bazy danych
### ```users```
- ```id (PK)```
- ```email (unique)```
- ```display_name```
- ```password_hash```
- ```created_at```
### ```movies```
- ```id (PK)```
- ```tmdb_id (unique)```
- ```title```
- ```overview```
- ```poster_path```
- ```release_date```
- ```vote_average```
### ```watchlist_items```
- ```id (PK)```
- ```user_id (FK -> users.id)```
- ```movie_id (FK -> movies.id)```
- ```watched```
- ```note```
- ```added_at```
- ```unikalność pary (user_id, movie_id)```

## Uwierzytelnianie i bezpieczeństwo
- Rejestracja/logowanie zwraca JWT access token.
- Token przekazuj w nagłówku:
  - `Authorization: ******
- Hasła są przechowywane jako hash PBKDF2-SHA256.
- Sekrety (JWT_SECRET_KEY, TMDB_API_KEY) trzymaj poza repo (backend/.env).

## Synchronizacja danych
- Endpoint POST /watchlist/sync odświeża metadane filmów z TMDB dla pozycji użytkownika.
- Frontend przechowuje token sesji lokalnie (localStorage).

## Najczęstsze problemy
TMDB API key is not configured
Uzupełnij TMDB_API_KEY w backend/.env.

### 401 Unauthorized / User not found
Sprawdź poprawność i aktualność JWT (zaloguj się ponownie).

### Frontend nie łączy się z backendem
Upewnij się, że backend działa na 127.0.0.1:8000 oraz że VITE_API_BASE_URL jest poprawne.

### Brak danych po przeniesieniu projektu
SQLite to lokalny plik — jeśli go nie skopiujesz, baza uruchomi się „na czysto”.
