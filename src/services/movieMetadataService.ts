const TMDB_API_KEY = process.env.EXPO_PUBLIC_TMDB_API_KEY;
const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_BASE_URL = 'https://image.tmdb.org/t/p/w342';

export type TmdbSearchResult = {
  id: number;
  title: string;
  releaseDate: string | null;
  posterUrl: string | null;
  overview: string;
};

export type TmdbCreditPerson = {
  tmdbPersonId: number;
  name: string;
  role: 'actor' | 'director';
  character?: string;
};

export type TmdbGenre = {
  id: number;
  name: string;
};

export type TmdbMovieDetails = {
  tmdbId: number;
  title: string;
  year: number | null;
  overview: string;
  posterUrl: string | null;
  runtimeMinutes: number | null;
  rating: number | null;
  genres: TmdbGenre[];
  credits: TmdbCreditPerson[];
};

function assertApiKey() {
  if (!TMDB_API_KEY) {
    throw new Error(
      'Missing EXPO_PUBLIC_TMDB_API_KEY. Add it to a .env file at the project root and restart the dev server.'
    );
  }
}

async function tmdbFetch<T>(path: string, params: Record<string, string> = {}): Promise<T> {
  assertApiKey();
  const url = new URL(`${TMDB_BASE_URL}${path}`);
  url.searchParams.set('api_key', TMDB_API_KEY!);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }

  const response = await fetch(url.toString());
  if (!response.ok) {
    throw new Error(`TMDB request failed (${response.status}): ${path}`);
  }
  return response.json() as Promise<T>;
}

type TmdbSearchResponse = {
  results: Array<{
    id: number;
    title: string;
    release_date: string | null;
    poster_path: string | null;
    overview: string;
  }>;
};

export async function searchMovies(query: string): Promise<TmdbSearchResult[]> {
  if (!query.trim()) return [];
  const data = await tmdbFetch<TmdbSearchResponse>('/search/movie', { query });
  return data.results.map((r) => ({
    id: r.id,
    title: r.title,
    releaseDate: r.release_date,
    posterUrl: r.poster_path ? `${TMDB_IMAGE_BASE_URL}${r.poster_path}` : null,
    overview: r.overview,
  }));
}

type TmdbDetailsResponse = {
  id: number;
  title: string;
  release_date: string | null;
  overview: string;
  poster_path: string | null;
  runtime: number | null;
  vote_average: number | null;
  genres: Array<{ id: number; name: string }>;
  credits: {
    cast: Array<{ id: number; name: string; character: string; order: number }>;
    crew: Array<{ id: number; name: string; job: string }>;
  };
};

export async function getMovieDetails(tmdbId: number): Promise<TmdbMovieDetails> {
  const data = await tmdbFetch<TmdbDetailsResponse>(`/movie/${tmdbId}`, {
    append_to_response: 'credits',
  });

  const topCast: TmdbCreditPerson[] = data.credits.cast
    .slice(0, 10)
    .map((c) => ({
      tmdbPersonId: c.id,
      name: c.name,
      role: 'actor',
      character: c.character,
    }));

  const directors: TmdbCreditPerson[] = data.credits.crew
    .filter((c) => c.job === 'Director')
    .map((c) => ({
      tmdbPersonId: c.id,
      name: c.name,
      role: 'director',
    }));

  return {
    tmdbId: data.id,
    title: data.title,
    year: data.release_date ? Number(data.release_date.slice(0, 4)) : null,
    overview: data.overview,
    posterUrl: data.poster_path ? `${TMDB_IMAGE_BASE_URL}${data.poster_path}` : null,
    runtimeMinutes: data.runtime,
    rating: data.vote_average ?? null,
    genres: data.genres,
    credits: [...directors, ...topCast],
  };
}
