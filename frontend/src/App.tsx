import { type FormEvent, useEffect, useRef, useState } from 'react';

import {
  addToWatchlist,
  deleteWatchlistItem,
  fetchPopularMovies,
  fetchMovieDetail,
  fetchProfile,
  fetchWatchlist,
  getTmdbImageUrl,
  loginUser,
  registerUser,
  searchMovies,

  updateWatchlistItem,
} from './lib/api';
import type { AuthMode, MovieDetail, MovieSummary, UserProfile, WatchlistItem } from './types';

const STORAGE_KEY = 'movie-watchlist-token';
const FALLBACK_HERO_IMAGE = 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1600&q=80';
const fallbackPopularMovies: MovieSummary[] = [
  {
    tmdb_id: 1,
    title: 'Dune: Part Two',
    overview: 'Epicka wyprawa przez pustynny swiat i polityczne intrygi.',
    poster_path: '',
    release_date: '2024-02-28',
    vote_average: 8.6,
  },
  {
    tmdb_id: 2,
    title: 'Poor Things',
    overview: 'Surrealna, odwazna opowiesc o odkrywaniu swiata na nowo.',
    poster_path: '',
    release_date: '2023-12-07',
    vote_average: 8.1,
  },
  {
    tmdb_id: 3,
    title: 'The Holdovers',
    overview: 'Ciepla historia o ludziach, ktorzy trafiaja do siebie w nieoczekiwanym momencie.',
    poster_path: '',
    release_date: '2023-10-27',
    vote_average: 8.0,
  },
  {
    tmdb_id: 4,
    title: 'Anatomy of a Fall',
    overview: 'Precyzyjny dramat sadowy, w ktorym kazdy detal ma znaczenie.',
    poster_path: '',
    release_date: '2023-08-23',
    vote_average: 7.8,
  },
];

const localSearchCatalog: MovieSummary[] = [
  {
    tmdb_id: 693134,
    title: 'Dune: Part Two',
    overview: 'Paul Atreides jednoczy się z Fremenami i szykuje zemstę na tych, którzy zniszczyli jego rodzinę.',
    poster_path: '',
    release_date: '2024-02-28',
    vote_average: 8.6,
  },
  {
    tmdb_id: 438631,
    title: 'Dune',
    overview: 'Los arystokratycznej rodziny przenosi się na Arrakis, planetę pustynnych politycznych starć.',
    poster_path: '',
    release_date: '2021-09-15',
    vote_average: 7.9,
  },
  {
    tmdb_id: 841,
    title: 'Dune',
    overview: 'Adaptacja klasycznej powieści science fiction Franka Herberta.',
    poster_path: '',
    release_date: '1984-12-14',
    vote_average: 6.2,
  },
  {
    tmdb_id: 531428,
    title: 'Anatomy of a Fall',
    overview: 'Pisarka staje się główną podejrzaną po tajemniczej śmierci męża.',
    poster_path: '',
    release_date: '2023-08-23',
    vote_average: 7.8,
  },
  {
    tmdb_id: 455125,
    title: 'Memories of Murder',
    overview: 'Śledztwo w sprawie brutalnych morderstw odsłania chaos i bezradność systemu.',
    poster_path: '',
    release_date: '2003-05-02',
    vote_average: 8.1,
  },
];

function getInitialMovieIdFromUrl() {
  if (typeof window === 'undefined') {
    return null;
  }

  const movieParam = new URLSearchParams(window.location.search).get('movie');
  if (!movieParam) {
    return null;
  }

  const movieId = Number(movieParam);
  return Number.isFinite(movieId) ? movieId : null;
}

function getInitialSearchQueryFromUrl() {
  if (typeof window === 'undefined') {
    return null;
  }

  const searchParam = new URLSearchParams(window.location.search).get('search');
  return searchParam?.trim() || null;
}

function getInitialViewFromUrl() {
  if (typeof window === 'undefined') {
    return null;
  }

  const viewParam = new URLSearchParams(window.location.search).get('view');
  return viewParam === 'watchlist' ? 'watchlist' : null;
}

function getRouteFromUrl() {
  const view = getInitialViewFromUrl();
  const movieId = getInitialMovieIdFromUrl();
  const searchQuery = getInitialSearchQueryFromUrl();

  if (movieId !== null) {
    return { view: 'movie' as const, movieId, searchQuery: null };
  }

  if (searchQuery) {
    return { view: 'search' as const, movieId: null, searchQuery };
  }

  if (view === 'watchlist') {
    return { view: 'watchlist' as const, movieId: null, searchQuery: null };
  }

  return { view: 'home' as const, movieId: null, searchQuery: null };
}

function formatMoney(value: number) {
  if (!value) {
    return 'Brak danych';
  }

  return new Intl.NumberFormat('pl-PL', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
}

// map a genre name to a distinct color (keeps palette consistent)
const GENRE_COLORS: Record<string, string> = {
  Action: '#e53935',
  Akcja: '#e53935',
  Adventure: '#ff9800',
  Przygodowy: '#ff9800',
  Animation: '#9c27b0',
  Animacja: '#9c27b0',
  Comedy: '#ffeb3b',
  Komedia: '#ffeb3b',
  Crime: '#607d8b',
  Kryminalny: '#607d8b',
  Documentary: '#3f51b5',
  Dokumentalny: '#3f51b5',
  Drama: '#795548',
  Dramat: '#795548',
  Family: '#4caf50',
  Rodzinny: '#4caf50',
  Fantasy: '#673ab7',
  Fantastyka: '#673ab7',
  History: '#8d6e63',
  Historyczny: '#8d6e63',
  Horror: '#d32f2f',
  Music: '#f06292',
  Muzyczny: '#f06292',
  Mystery: '#455a64',
  Romans: '#ec407a',
  Romance: '#ec407a',
  ScienceFiction: '#00bcd4',
  Science: '#00bcd4',
  TVMovie: '#9e9e9e',
  Thriller: '#c2185b',
  Wojenny: '#757575',
  War: '#757575',
  Western: '#ff7043',
  Zachodni: '#ff7043',
};

function genreColor(name: string) {
  const key = name.replace(/[^a-zA-Z]/g, '') || name;
  return GENRE_COLORS[key] ?? hashColor(name);
}

function hexToRgb(hex: string) {
  const clean = hex.replace('#', '');
  const bigint = parseInt(clean, 16);
  return {
    r: (bigint >> 16) & 255,
    g: (bigint >> 8) & 255,
    b: bigint & 255,
  };
}

function luminance(r: number, g: number, b: number) {
  const a = [r, g, b].map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
}

function contrastColor(hex: string) {
  try {
    const { r, g, b } = hexToRgb(hex);
    const lum = luminance(r, g, b);
    return lum > 0.5 ? '#000000' : '#ffffff';
  } catch (e) {
    return '#ffffff';
  }
}

function hashColor(str: string) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const c = (hash & 0x00ffffff).toString(16).toUpperCase();
  return `#${'00000'.substring(0, 6 - c.length)}${c}`;
}

function normalizeSearchText(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function Footer({ onNavigate }: { onNavigate?: (view: string) => void }) {
  const handleNavigate = (view: string) => {
    if (onNavigate) {
      onNavigate(view);
      return;
    }
    // fallback: change location
    window.location.href = `${window.location.pathname}?view=${encodeURIComponent(view)}`;
  };

  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="footer-column">
          <strong>Movie Watchlist</strong>
          <p className="footer-desc">Śledź, zapisuj i zarządzaj swoimi ulubionymi filmami. Projekt edukacyjny oparty o React i FastAPI.</p>
        </div>

        <div className="footer-column footer-column--links">
          <h4>Szybkie linki</h4>
          <button type="button" className="footer-link" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>Strona główna</button>
          <button type="button" className="footer-link" onClick={() => document.getElementById('filmy')?.scrollIntoView({ behavior: 'smooth' })}>Filmy</button>
          <button type="button" className="footer-link" onClick={() => handleNavigate('watchlist')}>Lista</button>
        </div>
        <div className="footer-column footer-column--icons">
          <div className="footer-icons" aria-hidden>
            <a className="icon-link" href="#" aria-label="GitHub (placeholder)">
              <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20" xmlns="http://www.w3.org/2000/svg"><path d="M12 0.5C5.65.5.75 5.4.75 11.75c0 4.85 3.15 8.95 7.52 10.4.55.1.75-.24.75-.53v-1.87c-3.06.66-3.7-1.48-3.7-1.48-.5-1.27-1.22-1.61-1.22-1.61-.99-.68.08-.67.08-.67 1.1.08 1.68 1.13 1.68 1.13.98 1.68 2.57 1.2 3.2.92.1-.72.38-1.2.7-1.48-2.44-.28-5-1.22-5-5.42 0-1.2.43-2.18 1.13-2.95-.12-.28-.5-1.4.1-2.92 0 0 .92-.3 3.02 1.12.87-.24 1.8-.36 2.73-.36.93 0 1.86.12 2.73.36 2.1-1.42 3.02-1.12 3.02-1.12.6 1.52.22 2.64.1 2.92.7.77 1.13 1.75 1.13 2.95 0 4.2-2.57 5.14-5.02 5.41.39.33.73.98.73 1.98v2.94c0 .29.2.64.76.53 4.37-1.45 7.52-5.55 7.52-10.4C23.25 5.4 18.35.5 12 .5z" /></svg>
            </a>
            <a className="icon-link" href="#" aria-label="LinkedIn (placeholder)">
              <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20" xmlns="http://www.w3.org/2000/svg"><path d="M4.98 3.5C4.98 4.88 3.86 6 2.48 6S0 4.88 0 3.5 1.12 1 2.5 1 4.98 2.12 4.98 3.5zM.22 8.99h4.5V24h-4.5V8.99zM9.48 8.99h4.32v2.05h.06c.6-1.14 2.06-2.34 4.24-2.34 4.54 0 5.38 2.99 5.38 6.87V24h-4.5v-7.13c0-1.7-.03-3.89-2.37-3.89-2.38 0-2.75 1.86-2.75 3.78V24h-4.5V8.99z" /></svg>
            </a>
            <a className="icon-link" href="#" aria-label="Twitter (placeholder)">
              <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20" xmlns="http://www.w3.org/2000/svg"><path d="M24 4.56c-.89.39-1.84.65-2.84.77a4.94 4.94 0 0 0 2.17-2.72 9.86 9.86 0 0 1-3.13 1.2 4.92 4.92 0 0 0-8.39 4.48A13.96 13.96 0 0 1 1.67 3.15a4.92 4.92 0 0 0 1.52 6.57c-.8-.03-1.56-.25-2.22-.62v.06c0 2.28 1.62 4.18 3.77 4.62a4.93 4.93 0 0 1-2.21.08 4.93 4.93 0 0 0 4.6 3.42A9.87 9.87 0 0 1 0 19.54a13.94 13.94 0 0 0 7.55 2.21c9.05 0 14-7.5 14-14v-.64A9.98 9.98 0 0 0 24 4.56z" /></svg>
            </a>
          </div>
        </div>
      </div>

      <div className="site-footer-bottom">
        <div className="site-footer-inner">
          <p className="muted">© {new Date().getFullYear()} Movie Watchlist — Wszystkie prawa zastrzeżone.</p>
          <p className="tmdb-note">Film data from <a href="https://www.themoviedb.org/" target="_blank" rel="noreferrer">TMDB</a>.</p>
        </div>
      </div>
    </footer>
  );
}

function levenshteinDistance(left: string, right: string) {
  const rows = Array.from({ length: left.length + 1 }, () => new Array(right.length + 1).fill(0));
  for (let i = 0; i <= left.length; i++) rows[i][0] = i;
  for (let j = 0; j <= right.length; j++) rows[0][j] = j;

  for (let i = 1; i <= left.length; i++) {
    for (let j = 1; j <= right.length; j++) {
      const cost = left[i - 1] === right[j - 1] ? 0 : 1;
      rows[i][j] = Math.min(
        rows[i - 1][j] + 1,
        rows[i][j - 1] + 1,
        rows[i - 1][j - 1] + cost,
      );
    }
  }

  return rows[left.length][right.length];
}

function getLocalSearchMatches(query: string, movies: MovieSummary[]) {
  const normalizedQuery = normalizeSearchText(query);
  if (!normalizedQuery) {
    return [];
  }

  const candidates = [...movies, ...localSearchCatalog]
    .filter((movie) => movie.title)
    .map((movie) => {
      const normalizedTitle = normalizeSearchText(movie.title);
      const titleWords = normalizedTitle.split(' ').filter(Boolean);
      const exactMatch = normalizedTitle.includes(normalizedQuery);
      const fuzzyMatch = titleWords.some((word) => levenshteinDistance(normalizedQuery, word) <= 2);
      const score = exactMatch ? 3 : fuzzyMatch ? 2 : 0;

      return { movie, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((left, right) => right.score - left.score || right.movie.vote_average - left.movie.vote_average);

  return candidates.map((entry) => entry.movie);
}

function App() {
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [authOpen, setAuthOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [token, setToken] = useState(() => localStorage.getItem(STORAGE_KEY) ?? '');
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [results, setResults] = useState<MovieSummary[]>([]);
  const [popularMovies, setPopularMovies] = useState<MovieSummary[]>(fallbackPopularMovies);
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [selectedMovie, setSelectedMovie] = useState<MovieSummary | null>(null);
  const [movieDetail, setMovieDetail] = useState<MovieDetail | null>(null);
  const [viewMode, setViewMode] = useState<'home' | 'movie' | 'search' | 'watchlist'>(() => {
    if (getInitialViewFromUrl()) {
      return 'watchlist';
    }

    if (getInitialMovieIdFromUrl()) {
      return 'movie';
    }

    if (getInitialSearchQueryFromUrl()) {
      return 'search';
    }

    return 'home';
  });
  const [navUserOpen, setNavUserOpen] = useState(false);
  const [sortBy, setSortBy] = useState<'relevance' | 'release_desc' | 'release_asc' | 'rating_desc' | 'rating_asc'>('relevance');
  const [filterType, setFilterType] = useState<'all' | 'watched' | 'unwatched'>('all');
  const [sortOpen, setSortOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const sortOptions = [
    { value: 'relevance', label: 'Trafność' },
    { value: 'release_desc', label: 'Data premiery (najnowsze)' },
    { value: 'release_asc', label: 'Data premiery (najstarsze)' },
    { value: 'rating_desc', label: 'Ocena (najwyższe)' },
    { value: 'rating_asc', label: 'Ocena (najniższe)' },
  ];
  const filterOptions = [
    { value: 'all', label: 'Wszystkie' },
    { value: 'watched', label: 'Obejrzane' },
    { value: 'unwatched', label: 'Nieobejrzane' },
  ];
  const [recentlyAddedMovieIds, setRecentlyAddedMovieIds] = useState<number[]>([]);
  const [pulsingMovieIds, setPulsingMovieIds] = useState<number[]>([]);
  const filmSectionRef = useRef<HTMLDivElement | null>(null);
  const listSectionRef = useRef<HTMLElement | null>(null);
  const addedMovieTimerRef = useRef<number | null>(null);
  const pulseTimersRef = useRef<Record<number, number>>({});

  // inline note editor state for watchlist
  const [noteEditingId, setNoteEditingId] = useState<number | null>(null);
  const [noteDraft, setNoteDraft] = useState('');

  useEffect(() => {
    const loadPopular = async () => {
      try {
        const response = await fetchPopularMovies();
        if (response.results.length > 0) {
          setPopularMovies(response.results);
          setSelectedMovie((current) => current ?? response.results[0]);
          return;
        }
      } catch {
        // no-op
      }

      setPopularMovies(fallbackPopularMovies);
      setSelectedMovie((current) => current ?? fallbackPopularMovies[0]);
    };

    void loadPopular();
  }, []);

  useEffect(() => {
    if (!token) {
      setProfile(null);
      setWatchlist([]);
      return;
    }

    const loadUserData = async () => {
      try {
        setErrorMessage('');
        const [profileData, watchlistData] = await Promise.all([fetchProfile(token), fetchWatchlist(token)]);
        setProfile(profileData);
        // ensure client-only fields have defaults
        setWatchlist(watchlistData.map((w) => ({ ...w, liked: w.liked ?? false })));
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Nie udalo sie pobrac danych uzytkownika';
        setErrorMessage(message);
        localStorage.removeItem(STORAGE_KEY);
        setToken('');
      }
    };

    void loadUserData();
  }, [token]);

  useEffect(() => {
    const route = getRouteFromUrl();
    if (route.movieId === null) {
      return;
    }

    const loadDetail = async () => {
      setLoading(true);
      clearMessages();
      try {
        const detail = await fetchMovieDetail(route.movieId);
        setMovieDetail(detail);
        setSelectedMovie(detail);
        setViewMode('movie');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (error) {
        setErrorMessage(error instanceof Error ? error.message : 'Nie udalo sie pobrac szczegolow filmu');
      } finally {
        setLoading(false);
      }
    };

    void loadDetail();
  }, []);

  useEffect(() => {
    const route = getRouteFromUrl();
    if (viewMode !== 'search' || !route.searchQuery || results.length > 0) {
      return;
    }

    const loadSearchResults = async () => {
      setLoading(true);
      clearMessages();

      try {
        const response = await searchMovies(route.searchQuery);
        const nextResults = response.results.length > 0
          ? response.results
          : popularMovies.filter((movie) => movie.title.toLowerCase().includes(route.searchQuery.toLowerCase()));

        setResults(nextResults);
        setSelectedMovie(nextResults[0] ?? null);
      } catch (error) {
        setErrorMessage(error instanceof Error ? error.message : 'Nie udalo sie wyszukac filmow');
      } finally {
        setLoading(false);
      }
    };

    void loadSearchResults();
  }, [popularMovies, results.length, viewMode]);

  useEffect(() => {
    const handlePopState = () => {
      const route = getRouteFromUrl();

      setNavUserOpen(false);
      setAuthOpen(false);
      setSearchQuery(route.searchQuery ?? '');

      if (route.view === 'home') {
        setViewMode('home');
        setMovieDetail(null);
        setSelectedMovie(null);
        setResults([]);
        return;
      }

      if (route.view === 'watchlist') {
        setViewMode('watchlist');
        setMovieDetail(null);
        setSelectedMovie(null);
        setResults([]);
        return;
      }

      if (route.view === 'search') {
        setViewMode('search');
        setMovieDetail(null);
        setSelectedMovie(null);
        setResults([]);
        return;
      }

      if (route.view === 'movie') {
        setViewMode('movie');
        setResults([]);

        void (async () => {
          try {
            setLoading(true);
            clearMessages();
            const detail = await fetchMovieDetail(route.movieId as number);
            setMovieDetail(detail);
            setSelectedMovie(detail);
          } catch (error) {
            setErrorMessage(error instanceof Error ? error.message : 'Nie udalo sie pobrac szczegolow filmu');
          } finally {
            setLoading(false);
          }
        })();
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [popularMovies]);

  useEffect(() => () => {
    if (addedMovieTimerRef.current !== null) {
      window.clearTimeout(addedMovieTimerRef.current);
    }
    Object.values(pulseTimersRef.current).forEach((timerId) => window.clearTimeout(timerId));
  }, []);

  useEffect(() => {
    if (!statusMessage) {
      return;
    }

    const timerId = window.setTimeout(() => setStatusMessage(''), 2800);
    return () => window.clearTimeout(timerId);
  }, [statusMessage]);

  useEffect(() => {
    if (!errorMessage) {
      return;
    }

    const timerId = window.setTimeout(() => setErrorMessage(''), 3600);
    return () => window.clearTimeout(timerId);
  }, [errorMessage]);

  const scrollToSection = (section: 'filmy' | 'listy') => {
    const target = section === 'filmy' ? filmSectionRef.current : listSectionRef.current;
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const goWatchlist = () => {
    window.history.pushState({}, '', `${window.location.pathname}?view=watchlist`);
    setSearchQuery('');
    setViewMode('watchlist');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openAuth = (mode: AuthMode) => {
    setAuthMode(mode);
    setAuthOpen(true);
  };

  const openMovieDetail = async (movie: MovieSummary) => {
    const nextUrl = `${window.location.pathname}?movie=${movie.tmdb_id}`;
    window.history.pushState({}, '', nextUrl);
    setSearchQuery('');
    setViewMode('movie');
    setSelectedMovie(movie);
    setLoading(true);
    clearMessages();

    try {
      const detail = await fetchMovieDetail(movie.tmdb_id);
      setMovieDetail(detail);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Nie udalo sie pobrac szczegolow filmu');
    } finally {
      setLoading(false);
    }
  };

  const openEditNote = (item: WatchlistItem) => {
    setNoteEditingId(item.id);
    setNoteDraft(item.note ?? '');
  };

  const cancelEditNote = () => {
    setNoteEditingId(null);
    setNoteDraft('');
  };

  const saveNote = async (item: WatchlistItem) => {
    if (!token) {
      openAuth('login');
      return;
    }

    setLoading(true);
    clearMessages();
    try {
      const updated = await updateWatchlistItem(token, item.id, { watched: item.watched, note: noteDraft });
      setWatchlist((current) => current.map((currentItem) => (currentItem.id === updated.id ? { ...updated, liked: currentItem.liked ?? false } : currentItem)));
      setStatusMessage('Notatka zapisana.');
      setNoteEditingId(null);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Nie udalo sie zapisac notatki');
    } finally {
      setLoading(false);
    }
  };



  const openSearchResults = (query: string) => {
    const nextUrl = `${window.location.pathname}?search=${encodeURIComponent(query)}`;
    window.history.pushState({}, '', nextUrl);
    setViewMode('search');
  };

  const goHome = () => {
    window.history.pushState({}, '', window.location.pathname);
    setSearchQuery('');
    setViewMode('home');
    setMovieDetail(null);
    setSelectedMovie(null);
    setResults([]);
    setStatusMessage('');
    setErrorMessage('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goSearch = (query: string) => {
    const trimmedQuery = query.trim();
    if (!trimmedQuery) {
      return;
    }

    openSearchResults(trimmedQuery);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = () => {
    localStorage.removeItem(STORAGE_KEY);
    setToken('');
    setProfile(null);
    setStatusMessage('Wylogowano.');
    setNavUserOpen(false);

    window.history.pushState({}, '', window.location.pathname);
    setSearchQuery('');
    setViewMode('home');
    setSelectedMovie(null);
    setMovieDetail(null);
  };

  const clearMessages = () => {
    setStatusMessage('');
    setErrorMessage('');
  };

  const isMovieAdded = (tmdbId: number) => (
    recentlyAddedMovieIds.includes(tmdbId)
    || watchlist.some((item) => item.movie.tmdb_id === tmdbId)
  );

  const flashAddedState = (tmdbId: number) => {
    setRecentlyAddedMovieIds((current) => (current.includes(tmdbId) ? current : [...current, tmdbId]));

    if (addedMovieTimerRef.current !== null) {
      window.clearTimeout(addedMovieTimerRef.current);
    }

    addedMovieTimerRef.current = window.setTimeout(() => {
      setRecentlyAddedMovieIds((current) => current.filter((id) => id !== tmdbId));
      addedMovieTimerRef.current = null;
    }, 1800);
  };

  const triggerButtonPulse = (tmdbId: number) => {
    setPulsingMovieIds((current) => (current.includes(tmdbId) ? current : [...current, tmdbId]));

    if (pulseTimersRef.current[tmdbId]) {
      window.clearTimeout(pulseTimersRef.current[tmdbId]);
    }

    pulseTimersRef.current[tmdbId] = window.setTimeout(() => {
      setPulsingMovieIds((current) => current.filter((id) => id !== tmdbId));
      delete pulseTimersRef.current[tmdbId];
    }, 240);
  };

  const getWatchlistItemByMovieId = (tmdbId: number) => watchlist.find((item) => item.movie.tmdb_id === tmdbId) ?? null;

  const visibleWatchlistItems = (() => {
    let copy = [...watchlist];

    if (filterType === 'watched') {
      copy = copy.filter((item) => item.watched);
    } else if (filterType === 'unwatched') {
      copy = copy.filter((item) => !item.watched);
    }

    if (sortBy === 'release_desc') {
      copy.sort((a, b) => (b.movie.release_date || '').localeCompare(a.movie.release_date || ''));
    } else if (sortBy === 'release_asc') {
      copy.sort((a, b) => (a.movie.release_date || '').localeCompare(b.movie.release_date || ''));
    } else if (sortBy === 'rating_desc') {
      copy.sort((a, b) => (b.movie.vote_average || 0) - (a.movie.vote_average || 0));
    } else if (sortBy === 'rating_asc') {
      copy.sort((a, b) => (a.movie.vote_average || 0) - (b.movie.vote_average || 0));
    }

    return copy;
  })();

  const removeFromLocalState = (tmdbId: number) => {
    setWatchlist((current) => current.filter((item) => item.movie.tmdb_id !== tmdbId));
    setRecentlyAddedMovieIds((current) => current.filter((id) => id !== tmdbId));
  };

  const handleToggleWatchlistMovie = async (movie: MovieSummary) => {
    triggerButtonPulse(movie.tmdb_id);
    const existingItem = getWatchlistItemByMovieId(movie.tmdb_id);

    if (existingItem) {
      if (!token) {
        openAuth('login');
        return;
      }

      setLoading(true);
      clearMessages();

      try {
        await deleteWatchlistItem(token, existingItem.id);
        removeFromLocalState(movie.tmdb_id);
        setStatusMessage(`Usunięto: ${movie.title}`);
      } catch (error) {
        setErrorMessage(error instanceof Error ? error.message : 'Nie udalo sie usunac filmu');
      } finally {
        setLoading(false);
      }

      return;
    }

    await handleAddToWatchlist(movie);
  };

  const handleAuthSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    clearMessages();

    try {
      const authResponse = authMode === 'register'
        ? await registerUser({ email, display_name: displayName, password })
        : await loginUser({ email, password });

      localStorage.setItem(STORAGE_KEY, authResponse.access_token);
      setToken(authResponse.access_token);
      setStatusMessage(authMode === 'register' ? 'Konto zostalo utworzone.' : 'Zalogowano pomyslnie.');
      setAuthOpen(false);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Nie udalo sie uwierzytelnic');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const query = searchQuery.trim();
    if (query.length < 2) {
      return;
    }

    setLoading(true);
    clearMessages();

    try {
      const response = await searchMovies(query);
      const localMatches = getLocalSearchMatches(query, popularMovies);
      const combinedResults = [...response.results];

      localMatches.forEach((movie) => {
        if (!combinedResults.some((entry) => entry.tmdb_id === movie.tmdb_id)) {
          combinedResults.push(movie);
        }
      });

      const nextResults = combinedResults.length > 0
        ? combinedResults
        : popularMovies.filter((movie) => movie.title.toLowerCase().includes(query.toLowerCase()));

      setResults(nextResults);
      setSelectedMovie(nextResults[0] ?? null);
      openSearchResults(query);
      setStatusMessage(
        nextResults.length > 0
          ? `Znaleziono ${nextResults.length} wynikow.`
          : 'Nie znaleziono wynikow dla podanej frazy.',
      );
    } catch (error) {
      const fallback = getLocalSearchMatches(query, popularMovies);
      setResults(fallback);
      setSelectedMovie(fallback[0] ?? null);
      openSearchResults(query);
      setStatusMessage(
        fallback.length > 0
          ? `TMDB nie zwrocilo wynikow, pokazano ${fallback.length} lokalnych pozycji.`
          : 'Nie znaleziono wynikow dla podanej frazy.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleAddToWatchlist = async (movie: MovieSummary) => {
    if (!token) {
      openAuth('login');
      return;
    }

    setLoading(true);
    clearMessages();

    try {
      const created = await addToWatchlist(token, {
        tmdb_id: movie.tmdb_id,
        note: '',
        title: movie.title,
        overview: movie.overview,
        poster_path: movie.poster_path,
        release_date: movie.release_date,
        vote_average: movie.vote_average,
      });
      // reset server-side flags for a fresh add (avoid resurrecting previous state)
      const normalized = { ...created, watched: false, liked: false };
      setWatchlist((current) => [normalized, ...current.filter((item) => item.id !== normalized.id)]);
      flashAddedState(movie.tmdb_id);
      setStatusMessage(`Dodano: ${movie.title}`);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Nie udalo sie dodac filmu');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleWatched = async (item: WatchlistItem) => {
    if (!token) {
      return;
    }

    setLoading(true);
    clearMessages();

    try {
      const updated = await updateWatchlistItem(token, item.id, { watched: !item.watched, note: item.note });
      setWatchlist((current) => current.map((currentItem) => (currentItem.id === updated.id ? { ...updated, liked: currentItem.liked ?? false } : currentItem)));
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Nie udalo sie zaktualizowac filmu');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleLiked = (item: WatchlistItem) => {
    setWatchlist((current) => current.map((currentItem) => (currentItem.id === item.id ? { ...currentItem, liked: !currentItem.liked } : currentItem)));
  };

  const handleRemove = async (itemId: number) => {
    if (!token) {
      return;
    }

    setLoading(true);
    clearMessages();

    try {
      await deleteWatchlistItem(token, itemId);
      setWatchlist((current) => current.filter((item) => item.id !== itemId));
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Nie udalo sie usunac filmu');
    } finally {
      setLoading(false);
    }
  };



  const visibleMovies = results.length > 0 ? results : popularMovies;
  const heroImage = FALLBACK_HERO_IMAGE;
  const watchedCount = watchlist.filter((item) => item.watched).length;

  if (viewMode === 'movie') {
    return (
      <div className="app-shell movie-page-shell">
        <header className="navbar">
          <button type="button" className="brand-button" onClick={goHome}>
            Movie Watchlist
          </button>

          <div className="navbar-actions">
            {profile ? (
              <div className="nav-user">
                <button type="button" className="nav-user-button" onClick={() => setNavUserOpen((s) => !s)}>
                  <span className="avatar" aria-hidden>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="8" r="3.2" stroke="currentColor" strokeWidth="1.2" /><path d="M4 20c0-3.3 2.7-6 6-6h4c3.3 0 6 2.7 6 6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </span>
                  <span className="nav-username">{profile.display_name}</span>
                </button>

                {navUserOpen ? (
                  <div className="dropdown-menu">
                    <button type="button" className="dropdown-item" onClick={() => { goHome(); setNavUserOpen(false); }}>Home</button>
                    <button type="button" className="dropdown-item" onClick={() => { goWatchlist(); setNavUserOpen(false); }}>Lista</button>
                    <button type="button" className="dropdown-item" onClick={() => { handleLogout(); }}>Wyloguj</button>
                  </div>
                ) : null}
              </div>
            ) : (
              <>
                <button type="button" className="nav-link" onClick={() => openAuth('login')}>Zaloguj</button>
                <button type="button" className="nav-link" onClick={() => openAuth('register')}>Rejestracja</button>
              </>
            )}

            <button type="button" className="nav-link" onClick={goHome}>Home</button>
            <button type="button" className="nav-link" onClick={() => {
              if (!profile) {
                openAuth('login');
                return;
              }

              goWatchlist();
            }}>Lista</button>

            <form className="nav-search" onSubmit={handleSearch}>
              <input
                type="search"
                placeholder="Szukaj filmow"
                aria-label="Szukaj filmow"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
              />
            </form>
          </div>
        </header>

        <main className="page movie-detail-page">
          {!movieDetail && errorMessage ? (
            <section className="movie-hero movie-hero-loading">
              <div className="movie-hero-content">
                <p className="section-kicker">Film</p>
                <h1>Nie udało się wczytać filmu</h1>
                <p className="lead">{errorMessage}</p>
                <div className="hero-actions">
                  <button type="button" className="hero-button" onClick={goHome}>Wróć</button>
                </div>
              </div>
            </section>
          ) : !movieDetail ? (
            <section className="movie-hero movie-hero-loading">
              <div className="movie-hero-content">
                <p className="section-kicker">Film</p>
                <h1>Ładowanie szczegółów filmu...</h1>
                <p className="lead">Pobieram dane i przygotowuję stronę filmu.</p>
              </div>
            </section>
          ) : (
            <>
              <section className="movie-hero">
                <div className="movie-hero-backdrop">
                  <img src={movieDetail.backdrop_path ? getTmdbImageUrl(movieDetail.backdrop_path) : FALLBACK_HERO_IMAGE} alt={movieDetail.title} />
                  <div className="movie-hero-overlay" />
                </div>

                <div className="movie-hero-content">
                  <div className="movie-hero-actions movie-hero-actions--floating">
                    <button
                      type="button"
                      className={`movie-add-button movie-add-button--hero ${isMovieAdded(movieDetail.tmdb_id) ? 'is-added' : ''} ${pulsingMovieIds.includes(movieDetail.tmdb_id) ? 'is-pulsing' : ''}`}
                      onClick={() => void handleToggleWatchlistMovie(movieDetail)}
                      disabled={loading}
                      aria-label={isMovieAdded(movieDetail.tmdb_id) ? 'Usuń z listy' : 'Dodaj do listy'}
                    >
                      <span className="movie-add-button-label movie-add-button-label--default">
                        {isMovieAdded(movieDetail.tmdb_id) ? 'Na liście' : 'Dodaj do listy'}
                      </span>
                      <span className="movie-add-button-label movie-add-button-label--hover">
                        Usuń z listy
                      </span>
                    </button>
                  </div>

                  <div className="movie-hero-main">
                    <div className="movie-header-row">
                      <div className="poster-column">
                        <div className="movie-poster-panel">
                          {movieDetail.poster_path ? (
                            <img src={getTmdbImageUrl(movieDetail.poster_path)} alt={movieDetail.title} />
                          ) : (
                            <div className="poster-fallback poster-fallback-detail">{movieDetail.title.slice(0, 2).toUpperCase()}</div>
                          )}
                        </div>

                        {movieDetail.genres.length > 0 ? (
                          <div className="poster-genres">
                            {movieDetail.genres.map((g) => (
                              <span
                                key={g}
                                className="poster-genre-tag"
                                style={{ backgroundColor: genreColor(g), color: contrastColor(genreColor(g)) }}
                              >
                                {g}
                              </span>
                            ))}
                          </div>
                        ) : null}
                      </div>

                      <div className="movie-hero-copy">
                        <p className="section-kicker">Film</p>
                        <h1>{movieDetail.title}</h1>
                        <p className="movie-subtitle">
                          {movieDetail.release_date ? movieDetail.release_date.slice(0, 4) : 'Brak daty'}
                          {movieDetail.director ? `  |  Reżyser: ${movieDetail.director}` : ''}
                        </p>
                        {movieDetail.tagline ? <p className="movie-tagline">{movieDetail.tagline}</p> : null}
                        <p className="lead">{movieDetail.overview || 'Brak opisu filmu.'}</p>

                        {(movieDetail.production_companies.length > 0 || movieDetail.production_countries.length > 0) ? (
                          <div className="production-compact">
                            {movieDetail.production_companies.length > 0 ? (
                              <p className="muted small">Firmy: {movieDetail.production_companies.join(', ')}</p>
                            ) : null}
                            {movieDetail.production_countries.length > 0 ? (
                              <p className="muted small">Kraje: {movieDetail.production_countries.join(', ')}</p>
                            ) : null}
                          </div>
                        ) : null}

                        <a className="movie-tmdb-link" href={`https://www.themoviedb.org/movie/${movieDetail.tmdb_id}`} target="_blank" rel="noreferrer">
                          Czytaj dalej na TMDB
                        </a>
                      </div>
                    </div>
                  </div>

                </div>
              </section>

              <section className="detail-columns">
                <div className="detail-column detail-column--cast">
                  <section className="detail-section">
                    <div className="section-heading">
                      <h2>Obsada</h2>
                    </div>

                    {movieDetail.cast.length > 0 ? (
                      <div className="cast-row">
                        {movieDetail.cast.slice(0, 6).map((member) => (
                          <article className="cast-card cast-photo-card" key={`${member.name}-${member.character}`}>
                            <div className="cast-photo">
                              <img src={getTmdbImageUrl(member.profile_path)} alt={member.name} />
                            </div>
                            <div className="cast-copy">
                              <h3>{member.name}</h3>
                              <p>{member.character || 'Brak roli'}</p>
                            </div>
                          </article>
                        ))}

                        {movieDetail.cast.length > 6 ? (
                          <a className="cast-more-card" href={`https://www.themoviedb.org/movie/${movieDetail.tmdb_id}/cast`} target="_blank" rel="noreferrer">
                            <span>Wyświetl więcej</span>
                            <strong aria-hidden>→</strong>
                          </a>
                        ) : null}
                      </div>
                    ) : (
                      <p className="empty-state">Brak zdjęć obsady w obecnym API.</p>
                    )}
                  </section>
                </div>

                <aside className="detail-column detail-column--details">
                  <section className="detail-section">
                    <div className="section-heading">
                      <h2>Informacje o filmie</h2>
                    </div>

                    <dl className="detail-list">
                      <div>
                        <dt>Ocena TMDB</dt>
                        <dd>{movieDetail.vote_average.toFixed(1)}/10</dd>
                      </div>
                      <div>
                        <dt>Liczba głosów</dt>
                        <dd>{movieDetail.vote_count}</dd>
                      </div>
                      <div>
                        <dt>Runtime</dt>
                        <dd>{movieDetail.runtime ? `${movieDetail.runtime} min` : 'Brak danych'}</dd>
                      </div>
                      <div>
                        <dt>Premiera</dt>
                        <dd>{movieDetail.release_date || 'Brak danych'}</dd>
                      </div>
                      <div>
                        <dt>Status</dt>
                        <dd>{movieDetail.status || 'Brak danych'}</dd>
                      </div>
                      <div>
                        <dt>Język oryginalny</dt>
                        <dd>{movieDetail.original_language || 'Brak danych'}</dd>
                      </div>
                      <div>
                        <dt>Budżet</dt>
                        <dd>{formatMoney(movieDetail.budget)}</dd>
                      </div>
                      <div>
                        <dt>Przychód</dt>
                        <dd>{formatMoney(movieDetail.revenue)}</dd>
                      </div>
                    </dl>
                  </section>
                </aside>
              </section>
            </>
          )}
        </main>
        <Footer onNavigate={goWatchlist} />
      </div>
    );
  }

  if (viewMode === 'search') {
    const searchLabel = searchQuery.trim() || getInitialSearchQueryFromUrl() || '';
    const searchResults = results.length > 0 ? results : getLocalSearchMatches(searchLabel, popularMovies);

    // apply simple filtering/sorting on the client side
    const displayedResults = (() => {
      const copy = [...searchResults];

      // filtering (data model currently only contains movies, but keep placeholder)
      if (filterType === 'watched') {
        return copy.filter((movie) =>
          watchlist.some(
            (item) =>
              item.movie.tmdb_id === movie.tmdb_id &&
              item.watched,
          ),
        );
      }

      if (filterType === 'unwatched') {
        return copy.filter((movie) =>
          !watchlist.some(
            (item) =>
              item.movie.tmdb_id === movie.tmdb_id &&
              item.watched,
          ),
        );
      }

      // sorting
      if (sortBy === 'release_desc') {
        copy.sort((a, b) => (b.release_date || '').localeCompare(a.release_date || ''));
      } else if (sortBy === 'release_asc') {
        copy.sort((a, b) => (a.release_date || '').localeCompare(b.release_date || ''));
      } else if (sortBy === 'rating_desc') {
        copy.sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0));
      } else if (sortBy === 'rating_asc') {
        copy.sort((a, b) => (a.vote_average || 0) - (b.vote_average || 0));
      }

      return copy;
    })();

    return (
      <div className="app-shell search-page-shell">
        <header className="search-navbar">
          <button type="button" className="brand-button" onClick={goHome}>
            Movie Watchlist
          </button>

          <div className="navbar-actions navbar-actions--search">
            {profile ? (
              <div className="nav-user">
                <button type="button" className="nav-user-button" onClick={() => setNavUserOpen((s) => !s)}>
                  <span className="avatar" aria-hidden>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="8" r="3.2" stroke="currentColor" strokeWidth="1.2" /><path d="M4 20c0-3.3 2.7-6 6-6h4c3.3 0 6 2.7 6 6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </span>
                  <span className="nav-username">{profile.display_name}</span>
                </button>

                {navUserOpen ? (
                  <div className="dropdown-menu">
                    <button type="button" className="dropdown-item" onClick={() => { goHome(); setNavUserOpen(false); }}>Home</button>
                    <button type="button" className="dropdown-item" onClick={() => { goWatchlist(); setNavUserOpen(false); }}>Lista</button>
                    <button type="button" className="dropdown-item" onClick={() => { handleLogout(); }}>Wyloguj</button>
                  </div>
                ) : null}
              </div>
            ) : (
              <>
                <button type="button" className="nav-link nav-link--muted" onClick={() => openAuth('login')}>Zaloguj</button>
                <button type="button" className="nav-link nav-link--muted" onClick={() => openAuth('register')}>Rejestracja</button>
              </>
            )}

            <button type="button" className="nav-link nav-link--muted" onClick={goHome}>Home</button>
            <button type="button" className="nav-link nav-link--muted" onClick={goWatchlist}>Lista</button>
            <form className="nav-search nav-search--search-page" onSubmit={handleSearch}>
              <input
                type="search"
                placeholder="duna"
                aria-label="Szukaj filmow"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
              />
            </form>
          </div>
        </header>

        <main className="page search-page">
          <section className="search-results-layout">
            <div className="search-results-main">
              <div className="section-heading search-results-heading">
                <div className="search-heading-row">
                  <div>
                    <p className="section-kicker">Znalezione dopasowania dla „{searchLabel}”</p>
                    <h1>Wyniki wyszukiwania</h1>
                  </div>

                  <div className="search-controls">
                    <div className="custom-select">
                      <span className="search-sort-label">Sortuj:</span>
                      <div className="custom-select-root">
                        <button type="button" className="custom-select-button" onClick={() => setSortOpen((s) => !s)} onBlur={() => setTimeout(() => setSortOpen(false), 120)}>
                          {sortOptions.find((o) => o.value === sortBy)?.label}
                        </button>
                        {sortOpen ? (
                          <ul className="custom-select-menu" role="listbox">
                            {sortOptions.map((opt) => (
                              <li key={opt.value} className="custom-select-item" onMouseDown={() => { setSortBy(opt.value as any); setSortOpen(false); }}>
                                {opt.label}
                              </li>
                            ))}
                          </ul>
                        ) : null}
                      </div>
                    </div>

                    <div className="custom-select">
                      <span className="search-filter-label">Filtr:</span>
                      <div className="custom-select-root">
                        <button type="button" className="custom-select-button" onClick={() => setFilterOpen((s) => !s)} onBlur={() => setTimeout(() => setFilterOpen(false), 120)}>
                          {filterOptions.find((o) => o.value === filterType)?.label}
                        </button>
                        {filterOpen ? (
                          <ul className="custom-select-menu" role="listbox">
                            {filterOptions.map((opt) => (
                              <li key={opt.value} className="custom-select-item" onMouseDown={() => { setFilterType(opt.value as any); setFilterOpen(false); }}>
                                {opt.label}
                              </li>
                            ))}
                          </ul>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="search-results-list">
                {displayedResults.length > 0 ? displayedResults.map((movie) => (
                  <article className="search-result-item" key={`${movie.tmdb_id}-${movie.title}`}>
                    <button type="button" className="search-result-poster" onClick={() => void openMovieDetail(movie)}>
                      {movie.poster_path ? (
                        <img src={getTmdbImageUrl(movie.poster_path)} alt={movie.title} />
                      ) : (
                        <div className="poster-fallback">{movie.title.slice(0, 2).toUpperCase()}</div>
                      )}
                    </button>

                    <div className="search-result-copy">
                      <div className="search-result-title-row">
                        <button type="button" className="search-result-title" onClick={() => void openMovieDetail(movie)}>
                          {movie.title}
                        </button>
                        <span className="search-result-year">{movie.release_date ? movie.release_date.slice(0, 4) : '—'}</span>
                      </div>

                      <p className="search-result-overview">{movie.overview || 'Brak opisu filmu.'}</p>
                      <p className="search-result-meta">{movie.release_date ? `Premiera ${movie.release_date.slice(0, 4)}` : 'Brak daty'}</p>
                    </div>
                  </article>
                )) : (
                  <p className="empty-state">Nie znaleziono wyników dla podanej frazy.</p>
                )}
              </div>
            </div>

            <aside className="search-results-sidebar">
              <div className="search-sidebar-panel">
                <p className="section-kicker">Pokaż wyniki dla</p>
                <ul className="search-filter-list">
                  <li><button type="button" className="search-filter-link">Wszystkie</button></li>
                  <li><button type="button" className="search-filter-link">Filmy</button></li>
                  <li><button type="button" className="search-filter-link">Recenzje</button></li>
                  <li><button type="button" className="search-filter-link">Listy</button></li>
                  <li><button type="button" className="search-filter-link">Obsada, ekipa lub studia</button></li>
                  <li><button type="button" className="search-filter-link">Tagi</button></li>
                </ul>
              </div>
            </aside>
          </section>
        </main>
        <Footer onNavigate={goWatchlist} />
      </div>
    );
  }

  if (viewMode === 'watchlist') {
    return (
      <div className="app-shell watchlist-page-shell">
        <header className="navbar">
          <button type="button" className="brand-button" onClick={goHome}>Movie Watchlist</button>

          <div className="navbar-actions">
            {profile ? (
              <div className="nav-user">
                <button type="button" className="nav-user-button" onClick={() => setNavUserOpen((s) => !s)}>
                  <span className="avatar" aria-hidden>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="8" r="3.2" stroke="currentColor" strokeWidth="1.2" /><path d="M4 20c0-3.3 2.7-6 6-6h4c3.3 0 6 2.7 6 6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </span>
                  <span className="nav-username">{profile.display_name}</span>
                </button>

                {navUserOpen ? (
                  <div className="dropdown-menu">
                    <button type="button" className="dropdown-item" onClick={() => { goHome(); setNavUserOpen(false); }}>Home</button>
                    <button type="button" className="dropdown-item" onClick={() => { goWatchlist(); setNavUserOpen(false); }}>Lista</button>
                    <button type="button" className="dropdown-item" onClick={() => { handleLogout(); }}>Wyloguj</button>
                  </div>
                ) : null}
              </div>
            ) : (
              <>
                <button type="button" className="nav-link" onClick={() => openAuth('login')}>Zaloguj</button>
                <button type="button" className="nav-link" onClick={() => openAuth('register')}>Rejestracja</button>
              </>
            )}

            <button type="button" className="nav-link" onClick={goHome}>Home</button>
            <button type="button" className="nav-link" onClick={() => {
              if (!profile) {
                openAuth('login');
                return;
              }

              goWatchlist();
            }}>Lista</button>
            <form className="nav-search" onSubmit={handleSearch}>
              <input
                type="search"
                placeholder="Szukaj filmow"
                aria-label="Szukaj filmow"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
              />
            </form>
          </div>
        </header>

        <main className="page watchlist-page">
          <section className="section-heading watchlist-heading">
            <div className="search-heading-row">
              <div>
                <p className="section-kicker">Twoja lista</p>
                <h2>Filmy zapisane przez Ciebie</h2>
              </div>

              <div className="search-controls watchlist-controls">
                <div className="custom-select">
                  <span className="search-sort-label">Sortuj:</span>
                  <div className="custom-select-root">
                    <button type="button" className="custom-select-button" onClick={() => setSortOpen((s) => !s)} onBlur={() => setTimeout(() => setSortOpen(false), 120)}>
                      {sortOptions.find((o) => o.value === sortBy)?.label}
                    </button>
                    {sortOpen ? (
                      <ul className="custom-select-menu" role="listbox">
                        {sortOptions.map((opt) => (
                          <li key={opt.value} className="custom-select-item" onMouseDown={() => { setSortBy(opt.value as any); setSortOpen(false); }}>
                            {opt.label}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                </div>

                <div className="custom-select">
                  <span className="search-filter-label">Filtr:</span>
                  <div className="custom-select-root">
                    <button type="button" className="custom-select-button" onClick={() => setFilterOpen((s) => !s)} onBlur={() => setTimeout(() => setFilterOpen(false), 120)}>
                      {filterOptions.find((o) => o.value === filterType)?.label}
                    </button>
                    {filterOpen ? (
                      <ul className="custom-select-menu" role="listbox">
                        {filterOptions.map((opt) => (
                          <li key={opt.value} className="custom-select-item" onMouseDown={() => { setFilterType(opt.value as any); setFilterOpen(false); }}>
                            {opt.label}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {token ? (
            visibleWatchlistItems.length > 0 ? (
              <section className="watchlist-gallery">
                {visibleWatchlistItems.map((item) => (
                  <article className="watchlist-card" key={item.id}>
                    <div className="poster-wrapper">
                      <button type="button" className="watchlist-poster" onClick={() => void openMovieDetail(item.movie)}>
                        {item.movie.poster_path ? (
                          <img src={getTmdbImageUrl(item.movie.poster_path)} alt={item.movie.title} />
                        ) : (
                          <div className="poster-fallback">{item.movie.title.slice(0, 2).toUpperCase()}</div>
                        )}
                      </button>
                      <button
                        type="button"
                        className="note-pencil-button"
                        onClick={(e) => { e.stopPropagation(); openEditNote(item); }}
                        aria-label="Edytuj notatkę"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z" /></svg>
                      </button>
                      {item.note ? (
                        <span className="note-badge">Notatka
                          <span className="note-tooltip" role="tooltip">{item.note}</span>
                        </span>
                      ) : null}
                    </div>

                    <div className="watchlist-card-body">
                      <div className="watchlist-card-actions">
                        <button type="button" className={`icon-button heart-button ${item.liked ? 'liked' : ''}`} onClick={() => handleToggleLiked(item)} aria-label={item.liked ? 'Usuń z ulubionych' : 'Dodaj do ulubionych'}>
                          {item.liked ? (
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><path d="M12.1 21.35l-1.1-1.01C5.14 15.36 2 12.28 2 8.5 2 6 4 4 6.5 4c1.54 0 3.04.99 3.57 2.36h1.87C13.46 4.99 14.96 4 16.5 4 19 4 21 6 21 8.5c0 3.78-3.14 6.86-8.9 11.84l-1 1.01z" /></svg>
                          ) : (
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z" /></svg>
                          )}
                        </button>

                        <button type="button" className={`icon-button eye-button ${item.watched ? 'watched' : ''}`} onClick={() => void handleToggleWatched(item)} disabled={loading} aria-label={item.watched ? 'Oznacz jako nieobejrzane' : 'Oznacz jako obejrzane'}>
                          {/* eye svg */}
                          {item.watched ? (
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><path d="M12 6a9.77 9.77 0 0 0-8 4.5A9.77 9.77 0 0 0 12 15a9.77 9.77 0 0 0 8-4.5A9.77 9.77 0 0 0 12 6zm0 7a3 3 0 1 1 0-6 3 3 0 0 1 0 6z" /></svg>
                          ) : (
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" /><circle cx="12" cy="12" r="3" /></svg>
                          )}
                        </button>

                        <button type="button" className="icon-button delete-button" onClick={() => void handleRemove(item.id)} disabled={loading} aria-label="Usuń z listy">
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" xmlns="http://www.w3.org/2000/svg"><polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /><path d="M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" /></svg>
                        </button>
                      </div>
                      <h3 className="watchlist-card-title">{item.movie.title}</h3>

                      <p
                        className="watchlist-note-preview"
                        onClick={() => {
                          setNoteEditingId(item.id);
                          setNoteDraft(item.note ?? '');
                        }}
                      >
                        {item.note?.trim()
                          ? `📝 ${item.note.slice(0, 40)}${item.note.length > 40 ? '...' : ''}`
                          : '📝 Dodaj notatkę'}
                      </p>

                      {noteEditingId === item.id ? (
                        <div className="note-editor">
                          <textarea className="note-textarea" value={noteDraft} onChange={(e) => setNoteDraft(e.target.value)} maxLength={500} rows={3} />
                          <div className="note-actions">
                            <button type="button" className="text-button" onClick={() => void saveNote(item)} disabled={loading}>Zapisz</button>
                            <button type="button" className="text-button" onClick={cancelEditNote}>Anuluj</button>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  </article>
                ))}
              </section>
            ) : (
              <p className="empty-state">Lista jest jeszcze pusta. Dodaj pierwszy film z galerii.</p>
            )
          ) : (
            <p className="empty-state">Zaloguj się, aby zobaczyć i zarządzać własną listą filmów.</p>
          )}
        </main>
        <Footer onNavigate={goWatchlist} />
      </div>
    );
  }
  return (
    <div className="app-shell">
      {statusMessage || errorMessage ? (
        <div className="status-banner" aria-live="polite">
          {statusMessage ? <p className="message message-success">{statusMessage}</p> : null}
          {errorMessage ? <p className="message message-error">{errorMessage}</p> : null}
        </div>
      ) : null}

      <header className="navbar">
        <button type="button" className="brand-button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
          Movie Watchlist
        </button>

        <div className="navbar-actions">
          {profile ? (
            <div className="nav-user">
              <button type="button" className="nav-user-button" onClick={() => setNavUserOpen((s) => !s)}>
                <span className="avatar" aria-hidden>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="8" r="3.2" stroke="currentColor" strokeWidth="1.2" /><path d="M4 20c0-3.3 2.7-6 6-6h4c3.3 0 6 2.7 6 6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </span>
                <span className="nav-username">{profile.display_name}</span>
              </button>

              {navUserOpen ? (
                <div className="dropdown-menu">
                  <button type="button" className="dropdown-item" onClick={() => { goHome(); setNavUserOpen(false); }}>Home</button>
                  <button type="button" className="dropdown-item" onClick={() => { goWatchlist(); setNavUserOpen(false); }}>Lista</button>
                  <button type="button" className="dropdown-item" onClick={() => { handleLogout(); }}>Wyloguj</button>
                </div>
              ) : null}
            </div>
          ) : (
            <>
              <button type="button" className="nav-link" onClick={() => openAuth('login')}>Zaloguj</button>
              <button type="button" className="nav-link" onClick={() => openAuth('register')}>Rejestracja</button>
            </>
          )}

          <button type="button" className="nav-link" onClick={goHome}>Home</button>
          <button type="button" className="nav-link" onClick={() => {
            if (!profile) {
              openAuth('login');
              return;
            }

            goWatchlist();
          }}>Lista</button>

          <form className="nav-search" onSubmit={handleSearch}>
            <input
              type="search"
              placeholder="Szukaj filmow"
              aria-label="Szukaj filmow"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
            />
          </form>
        </div>
      </header>

      <main className="page">
        <section className="hero">
          <div className="hero-media">
            <img src={heroImage} alt="Movie Watchlist" />
            <div className="hero-overlay" />
          </div>

          <div className="hero-copy">
            <h1>
              Śledź filmy, które obejrzałeś.
              <br />
              Zapisuj te, które chcesz zobaczyć
            </h1>
            <p className="lead">
              Jedno miejsce do wyszukiwania tytułów, budowania własnej listy i zarządzania postępem oglądania bez zbędnego chaosu.
            </p>

            <div className="hero-actions">
              <button type="button" className="hero-button" onClick={() => openAuth('register')}>Zacznij teraz</button>
            </div>
          </div>
        </section>

        <section className="section-strip">
          <div className="section-heading">
            <p className="section-kicker">Popularne filmy</p>
            <h2>Aktualnie najczęściej oglądane tytuły</h2>
          </div>

          <div className="movie-row" id="filmy" ref={filmSectionRef}>
            {visibleMovies.map((movie) => (
              <article className="movie-tile" key={`${movie.tmdb_id}-${movie.title}`}>
                <button type="button" className="tile-button" onClick={() => void openMovieDetail(movie)}>
                  <div className="movie-poster">
                    {movie.poster_path ? (
                      <img src={getTmdbImageUrl(movie.poster_path)} alt={movie.title} />
                    ) : (
                      <div className="poster-fallback">{movie.title.slice(0, 2).toUpperCase()}</div>
                    )}
                  </div>
                  <div className="movie-tile-copy">
                    <h3>{movie.title}</h3>
                    <p>{movie.release_date ? movie.release_date.slice(0, 4) : 'Brak daty'}</p>
                    <p className="movie-rating">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
                        <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
                      </svg>
                      <span>{movie.vote_average.toFixed(1)}/10</span>
                    </p>
                  </div>
                </button>
                <div className="movie-tile-actions">
                  <button
                    type="button"
                    className={`movie-add-button ${isMovieAdded(movie.tmdb_id) ? 'is-added' : ''} ${pulsingMovieIds.includes(movie.tmdb_id) ? 'is-pulsing' : ''}`}
                    onClick={() => void handleToggleWatchlistMovie(movie)}
                    disabled={loading}
                    aria-label={isMovieAdded(movie.tmdb_id) ? 'Usuń z listy' : 'Dodaj do listy'}
                  >
                    <span className="movie-add-button-label movie-add-button-label--default">
                      {isMovieAdded(movie.tmdb_id) ? 'Na liście' : 'Dodaj do listy'}
                    </span>
                    <span className="movie-add-button-label movie-add-button-label--hover">
                      Usuń z listy
                    </span>
                  </button>
                </div>
              </article>
            ))}
          </div>

          {/* selected movie preview removed from home page (redundant) */}
        </section>

        <section className="section-list section-highlight info-section">
          <div className="section-heading">
            <p className="section-kicker">Jak działa aplikacja</p>
            <h2>Co możesz zrobić</h2>
          </div>

          <div className="info-gallery">
            <article className="info-item">
              <div className="info-body">
                <h3>Wyszukuj i dodawaj</h3>
                <p>Znajdź filmy błyskawicznie i dodaj je do listy jednym kliknięciem.</p>
              </div>
            </article>

            <article className="info-item">
              <div className="info-body">
                <h3>Porządkuj i synchronizuj</h3>
                <p>Sortuj i filtruj listę. Twoja lista jest zsynchronizowana i dostępna na każdym urządzeniu.</p>
              </div>
            </article>

            <article className="info-item">
              <div className="info-body">
                <h3>Oznaczaj jako obejrzane</h3>
                <p>Oznaczaj filmy jako obejrzane i szybko wracaj do tych, które chcesz jeszcze zobaczyć.</p>
              </div>
            </article>

            <article className="info-item">
              <div className="info-body">
                <h3>Notatki przy plakatach</h3>
                <p>Dodaj krótkie notatki. Zobaczysz znacznik na plakacie i pełny podgląd po najechaniu.</p>
              </div>
            </article>
          </div>
        </section>

        {/* watchlist moved to separate page */}

      </main>

      <Footer onNavigate={goWatchlist} />

      {authOpen ? (
        <div className="auth-modal" role="dialog" aria-modal="true" aria-label={authMode === 'register' ? 'Rejestracja' : 'Logowanie'}>
          <div className="auth-modal-backdrop" onClick={() => setAuthOpen(false)} />
          <div className="auth-modal-card">
            <div className="section-row">
              <h2>{authMode === 'register' ? 'Rejestracja' : 'Logowanie'}</h2>
              <button type="button" className="text-button" onClick={() => setAuthOpen(false)}>Zamknij</button>
            </div>

            <form className="auth-form" onSubmit={handleAuthSubmit}>
              {authMode === 'register' ? (
                <label>
                  <span>Imię użytkownika</span>
                  <input
                    value={displayName}
                    onChange={(event) => setDisplayName(event.target.value)}
                    required
                    minLength={3}
                    title="Nazwa użytkownika musi mieć co najmniej 3 znaki."
                  />
                </label>
              ) : null}
              <label>
                <span>Email</span>
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  title="Podaj poprawny adres e-mail."
                />
              </label>
              <label>
                <span>Hasło</span>
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  minLength={8}
                  title="Hasło musi mieć co najmniej 8 znaków."
                />
              </label>
              <button type="submit" className="hero-button" disabled={loading}>
                {authMode === 'register' ? 'Utwórz konto' : 'Zaloguj się'}
              </button>
            </form>

            <div className="auth-switch">
              {authMode === 'register' ? (
                <button type="button" className="text-button" onClick={() => setAuthMode('login')}>Masz konto? Przejdź do logowania</button>
              ) : (
                <button type="button" className="text-button" onClick={() => setAuthMode('register')}>Nie masz konta? Zarejestruj się</button>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default App;
