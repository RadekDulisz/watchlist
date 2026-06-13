export type AuthMode = 'login' | 'register';

export interface MovieSummary {
  tmdb_id: number;
  title: string;
  overview: string;
  poster_path: string;
  release_date: string;
  vote_average: number;
}

export interface MovieCastMember {
  name: string;
  character: string;
  profile_path: string;
}

export interface MovieDetail extends MovieSummary {
  backdrop_path: string;
  runtime: number;
  genres: string[];
  cast: MovieCastMember[];
  vote_count: number;
  popularity: number;
  tagline: string;
  director: string;
  original_language: string;
  status: string;
  homepage: string;
  budget: number;
  revenue: number;
  production_companies: string[];
  production_countries: string[];
}

export interface WatchlistItem {
  id: number;
  watched: boolean;
  note: string;
  movie: MovieSummary;
  liked?: boolean;
}

export interface UserProfile {
  id: number;
  email: string;
  display_name: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: 'bearer';
}
