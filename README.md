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
- [Co wrzucać / czego nie wrzucać do repo](#co-wrzucać--czego-nie-wrzucać-do-repo)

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

