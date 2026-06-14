# Movie Watchlist

Krótki opis
--
Aplikacja do zarządzania listą filmów do obejrzenia z integracją TMDB. Zawiera backend (FastAPI) z REST API i frontend (React). Dane użytkowników i watchlisty są przechowywane w bazie danych.

Najważniejsze informacje
--
- Backend: FastAPI, uwierzytelnianie JWT.
- Frontend: React + Vite.
- Domyślna baza: SQLite (lokalny plik) — nie jest wymagany zewnętrzny serwer DB do demonstracji.

Wymagane zmienne środowiskowe
--
- `DATABASE_URL` (np. `sqlite:///./movie_watchlist.db`)
- `JWT_SECRET_KEY` (sekret do podpisywania tokenów)
- `TMDB_API_KEY` (klucz TMDB — potrzebny do wyszukiwania)

Szybkie uruchomienie (Windows PowerShell)
--
1) Uruchom backend:

```powershell
Set-Location .\backend
.venv\Scripts\python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

2) Uruchom frontend (nowe okno terminala):

```powershell
Set-Location .\frontend
npm install
npm run dev -- --host 127.0.0.1 --port 5174
```

3) Otwórz: http://127.0.0.1:5174/

Krótki scenariusz demo
--
- Zarejestruj konto (Rejestracja). 
- Wyszukaj film i kliknij „Dodaj do listy”.
- Przejdź do „Lista”: oznacz jako obejrzane, edytuj notatkę (ikona ołówka), usuń pozycję.

Dodatkowe wskazówki
--
- Jeśli backend nie startuje, sprawdź `backend/.env` oraz wartości `DATABASE_URL`, `JWT_SECRET_KEY`, `TMDB_API_KEY`.
- Aplikacja frontendowa oczekuje API pod `http://127.0.0.1:8000/api/v1` (można zmienić `VITE_API_BASE_URL`).


