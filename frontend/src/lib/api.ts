import type { AuthResponse, MovieDetail, MovieSummary, UserProfile, WatchlistItem } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api/v1';

async function requestJson<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers ?? {}),
    },
  });

  const contentType = response.headers.get('content-type') ?? '';
  let data: any = null;
  if (contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const message = data && typeof data === 'object' && 'detail' in data ? String(data.detail) : 'Wystąpił błąd';
    let errorMessage = message;

    if (message.includes('Invalid credentials')) {
      errorMessage = 'Nieprawidłowy email lub hasło.';
    } else if (message.includes('Email already registered')) {
      errorMessage = 'Konto z tym adresem e-mail już istnieje.';
    } else if (message.includes('TMDB API key is not configured')) {
      errorMessage = 'Brak konfiguracji klucza TMDB.';
    }

    throw new Error(errorMessage);
  }

  return data as T;
}

export async function registerUser(payload: { email: string; display_name: string; password: string }) {
  return requestJson<AuthResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function loginUser(payload: { email: string; password: string }) {
  return requestJson<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchProfile(token: string) {
  return requestJson<UserProfile>('/auth/me', {}, token);
}

export async function searchMovies(query: string) {
  return requestJson<{ results: MovieSummary[] }>(`/movies/search?query=${encodeURIComponent(query)}`);
}

export async function fetchPopularMovies() {
  return requestJson<{ results: MovieSummary[] }>('/movies/popular');
}

export async function fetchMovieDetail(tmdbId: number) {
  return requestJson<MovieDetail>(`/movies/${tmdbId}/detail`);
}

export function getTmdbImageUrl(posterPath: string, size: 'w185' | 'w342' | 'w500' | 'w780' = 'w780') {
  if (!posterPath) {
    return '';
  }

  const apiBase = API_BASE_URL.replace(/\/api\/v1$/, '') || '';
  return `${apiBase}/api/v1/movies/image-proxy?path=${encodeURIComponent(posterPath)}`;
}

export async function fetchWatchlist(token: string) {
  return requestJson<WatchlistItem[]>('/watchlist', {}, token);
}

export async function addToWatchlist(
  token: string,
  payload: {
    tmdb_id: number;
    note: string;
    title: string;
    overview: string;
    poster_path: string;
    release_date: string;
    vote_average: number;
  },
) {
  return requestJson<WatchlistItem>('/watchlist', {
    method: 'POST',
    body: JSON.stringify(payload),
  }, token);
}

export async function updateWatchlistItem(token: string, itemId: number, payload: { watched: boolean; note: string }) {
  return requestJson<WatchlistItem>(`/watchlist/${itemId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  }, token);
}

export async function deleteWatchlistItem(token: string, itemId: number) {
  await requestJson<void>(`/watchlist/${itemId}`, { method: 'DELETE' }, token);
}

export async function syncWatchlist(token: string) {
  return requestJson<WatchlistItem[]>('/watchlist/sync', { method: 'POST' }, token);
}
