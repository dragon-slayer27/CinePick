import React, { useState, useEffect } from "react";
import {
  Ticket,
  RotateCcw,
  Sparkles,
  Loader2,
  Star,
  Info,
  ArrowRight,
  ArrowLeft,
  Clapperboard,
  AlertCircle,
  ImageOff,
  PlayCircle,
  ExternalLink,
  Popcorn,
} from "lucide-react";
import { fetchGeminiData, fetchOmdbDetails } from "./services/api";

const LOADER_LINES = [
  "Dimming the lights\u2026",
  "Digging through the back catalogue\u2026",
  "Asking the projectionist\u2026",
  "Buttering the popcorn\u2026",
  "Skipping the trailers\u2026",
];

const HAS_OMDB =
  !!import.meta.env.VITE_OMDB_API_KEY &&
  !import.meta.env.VITE_OMDB_API_KEY.includes("your_omdb");

const App = () => {
  const [view, setView] = useState("home");
  const [movies, setMovies] = useState([]);
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const [inputMovie, setInputMovie] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [contextTitle, setContextTitle] = useState("");

  // OMDb Data State
  const [omdbData, setOmdbData] = useState(null);
  const [loadingOmdb, setLoadingOmdb] = useState(false);

  const [loaderIdx, setLoaderIdx] = useState(0);
  useEffect(() => {
    if (!isAnimating) return;
    setLoaderIdx(Math.floor(Math.random() * LOADER_LINES.length));
    const id = setInterval(
      () => setLoaderIdx((i) => (i + 1) % LOADER_LINES.length),
      1800,
    );
    return () => clearInterval(id);
  }, [isAnimating]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape" || isAnimating) return;
      if (view === "detail") setView("list");
      else if (view !== "home") setView("home");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view, isAnimating]);

  const genres = [
    "Action",
    "Comedy",
    "Sci-Fi",
    "Horror",
    "Drama",
    "Romance",
    "Thriller",
    "Mystery",
    "Fantasy",
    "Indie",
  ];

  /*Keep only suggestions OMDb actually knows about (with a poster), and
    stash the fetched details on each so the detail view opens instantly.*/
  const keepAvailable = async (list) => {
    if (!HAS_OMDB || !Array.isArray(list)) return list;

    const enriched = await Promise.all(
      list.map(async (m) => ({
        ...m,
        _omdb: await fetchOmdbDetails(m.title, m.year),
      })),
    );

    const available = enriched.filter(
      (m) => m._omdb && m._omdb.Response === "True" && m._omdb.Poster !== "N/A",
    );

    return available.length ? available : enriched;
  };

  const getMoviesByGenre = async (genre) => {
    setIsAnimating(true);
    setContextTitle(`${genre} Selections`);
    setErrorMsg("");

    try {
      const prompt = `You are a sharp, well-watched film curator.
Recommend exactly 5 ${genre} movies worth someone's evening.

Curation rules:
- Mix eras and countries; avoid an all-Hollywood, all-recent list.
- Include 3 well-regarded picks, 1 modern entry (last ~5 years), and 1 lesser-known hidden gem.
- No duplicates and no two films from the same franchise.
- Every pick must clearly fit the "${genre}" mood.

Return ONLY a raw JSON array (no markdown fences, no commentary) of 5 objects:
[
  {
    "title": "Exact official English title",
    "year": "YYYY",
    "tagline": "A punchy, spoiler-free hook, 6 words or fewer"
  }
]`;

      const data = await fetchGeminiData(prompt);

      if (data && Array.isArray(data)) {
        const picks = await keepAvailable(data);
        setMovies(picks);
        setView("list");
      } else {
        throw new Error("Invalid format");
      }
    } catch {
      setErrorMsg("Unable to fetch selections.");
    } finally {
      setIsAnimating(false);
    }
  };

  const surpriseMe = () => {
    const pick = genres[Math.floor(Math.random() * genres.length)];
    getMoviesByGenre(pick);
  };

  const getMoviesBySimilarity = async (e) => {
    e.preventDefault();
    if (!inputMovie.trim()) return;

    setIsAnimating(true);
    setErrorMsg("");
    setContextTitle(`Analyzing...`);

    try {
      const prompt = `You are a sharp, well-watched film curator.
The user typed: "${inputMovie}".

1. Work out which real movie they mean, silently correcting typos or partial titles. If it is ambiguous, pick the closest matching title by spelling/wording; only fall back to the most famous match when nothing is close.
2. Recommend exactly 5 other movies that share its tone, themes, or feel — not just its genre.

Rules:
- Do NOT include the source movie itself, and no duplicates.
- Favour genuinely similar films over obvious blockbusters; one lesser-known gem is welcome.
- Mix eras where it makes sense.

Return ONLY raw JSON (no markdown fences, no commentary):
{
  "source_movie": "Corrected official English title",
  "recommendations": [
    {
      "title": "Exact official English title",
      "year": "YYYY",
      "tagline": "A punchy, spoiler-free hook, 6 words or fewer"
    }
  ]
}`;

      const data = await fetchGeminiData(prompt);

      if (data && data.recommendations) {
        const picks = await keepAvailable(data.recommendations);
        setMovies(picks);
        setContextTitle(`Because you liked "${data.source_movie}"`);
        setView("list");
      } else {
        throw new Error("Invalid format");
      }
    } catch {
      setErrorMsg("Could not find matches.");
    } finally {
      setIsAnimating(false);
    }
  };

  const selectMovie = async (movie) => {
    setSelectedMovie(movie);
    setView("detail");

    // Reuse details already fetched during the availability filter
    if (movie._omdb) {
      setOmdbData(movie._omdb);
      setLoadingOmdb(false);
      return;
    }

    // Fetch details
    setLoadingOmdb(true);
    setOmdbData(null);
    const details = await fetchOmdbDetails(movie.title, movie.year);
    setOmdbData(details);
    setLoadingOmdb(false);
  };

  const openTrailer = () => {
    if (selectedMovie) {
      const query = `${selectedMovie.title} ${selectedMovie.year} official trailer`;
      const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(
        query,
      )}`;
      window.open(url, "_blank");
    }
  };

  const reset = () => {
    setMovies([]);
    setSelectedMovie(null);
    setInputMovie("");
    setErrorMsg("");
    setView("home");
    setOmdbData(null);
  };

  const renderPosterArea = () => {
    if (loadingOmdb) {
      return (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-stone-900 text-stone-500 z-0">
          <Loader2 className="w-10 h-10 animate-spin mb-2 text-amber-400" />
          <p className="text-xs font-medium text-amber-300/90 animate-pulse">
            Pulling the poster…
          </p>
        </div>
      );
    }

    if (
      !omdbData ||
      omdbData.Response === "False" ||
      omdbData.Poster === "N/A"
    ) {
      return (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-stone-900 text-stone-500 z-0">
          <ImageOff className="w-12 h-12 opacity-30 mb-2" />
          {omdbData?.Error === "Missing Key" ? (
            <p className="text-rose-300 text-xs px-6 text-center">
              No poster today — check the API configuration.
            </p>
          ) : (
            <p className="text-xs">No poster on file</p>
          )}
        </div>
      );
    }

    return (
      <>
        <div
          className="absolute inset-0 bg-cover bg-center blur-xl opacity-40"
          style={{ backgroundImage: `url(${omdbData.Poster})` }}
        ></div>
        <img
          src={omdbData.Poster}
          alt={omdbData.Title}
          className="absolute inset-0 w-full h-full object-cover z-0 opacity-95 mask-image-gradient"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-stone-900 via-transparent to-transparent z-10"></div>
      </>
    );
  };

  return (
    <div className="film-grain room-vignette min-h-screen text-stone-100 font-sans flex flex-col items-center justify-center p-4">
      <header
        className="mb-7 text-center animate-fade-in-down cursor-pointer select-none"
        onClick={reset}
      >
        <div className="flex items-center justify-center gap-3 mb-1">
          <Clapperboard className="w-7 h-7 text-amber-400 animate-float-slow" />
          <h1 className="font-display text-4xl font-semibold tracking-tight text-stone-50">
            Cine<span className="text-amber-400 italic">Pick</span>
          </h1>
        </div>
        <p className="text-stone-400 text-sm italic font-display">
          your next film, hand-picked
        </p>
      </header>

      {errorMsg && (
        <div className="w-full max-w-lg mb-4 p-4 bg-rose-500/10 border border-rose-500/40 text-rose-300 rounded-xl flex items-center justify-center text-sm font-medium">
          {errorMsg}
        </div>
      )}

      {(!import.meta.env.VITE_OMDB_API_KEY ||
        import.meta.env.VITE_OMDB_API_KEY.includes("your_omdb")) && (
        <div className="w-full max-w-lg mb-4 p-3 bg-amber-500/10 border border-amber-500/40 text-amber-200 rounded-xl flex items-center gap-2 text-xs">
          <AlertCircle className="w-4 h-4" />
          <span>One-time setup: pop your OMDb API key into the .env file.</span>
        </div>
      )}

      <div className="w-full max-w-lg bg-stone-900/95 rounded-2xl shadow-2xl shadow-black/40 overflow-hidden border border-stone-800 relative min-h-[600px] flex flex-col transition-all duration-500">
        {view === "home" && (
          <div className="p-8 flex flex-col gap-6 animate-fade-in flex-1 justify-center">
            <h2 className="font-display text-3xl font-semibold text-center mb-2 text-stone-50">
              What are we watching?
            </h2>

            <button
              onClick={() => setView("genre-select")}
              className="group p-6 bg-stone-800/80 hover:bg-stone-800 border border-stone-700 rounded-xl transition-all hover:border-amber-500/50 hover:-translate-y-0.5 flex items-center justify-between"
            >
              <div className="flex items-center gap-4">
                <div className="p-3 bg-amber-500/15 text-amber-300 rounded-lg group-hover:bg-amber-400 group-hover:text-stone-900 transition-colors">
                  <Ticket className="w-6 h-6" />
                </div>
                <div className="text-left">
                  <h3 className="font-bold text-lg text-white">Pick by mood</h3>
                  <p className="text-stone-400 text-sm">
                    Five for whatever you're feeling
                  </p>
                </div>
              </div>
              <ArrowRight className="w-5 h-5 text-stone-500 group-hover:text-amber-300 group-hover:translate-x-1 transition-transform" />
            </button>

            <button
              onClick={() => setView("movie-input")}
              className="group p-6 bg-stone-800/80 hover:bg-stone-800 border border-stone-700 rounded-xl transition-all hover:border-rose-500/50 hover:-translate-y-0.5 flex items-center justify-between"
            >
              <div className="flex items-center gap-4">
                <div className="p-3 bg-rose-500/15 text-rose-300 rounded-lg group-hover:bg-rose-500 group-hover:text-white transition-colors">
                  <Popcorn className="w-6 h-6" />
                </div>
                <div className="text-left">
                  <h3 className="font-bold text-lg text-white">
                    Find me more like…
                  </h3>
                  <p className="text-stone-400 text-sm">
                    Name one you loved, get five cousins
                  </p>
                </div>
              </div>
              <ArrowRight className="w-5 h-5 text-stone-500 group-hover:text-rose-300 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        )}

        {view === "genre-select" && (
          <div className="p-6 md:p-8 animate-fade-in flex-1">
            <div className="flex items-center justify-between mb-6">
              <button
                onClick={() => setView("home")}
                aria-label="Back to home"
                className="group flex items-center gap-1.5 pl-2 pr-2 py-1.5 -ml-2 rounded-full text-sm text-stone-400 hover:text-white hover:bg-white/5 transition-all active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70"
              >
                <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-0.5" />
                Back
                <kbd className="hidden sm:inline ml-1 px-1.5 py-0.5 text-[10px] font-sans font-medium rounded border border-stone-700 bg-stone-800/70 text-stone-500 group-hover:text-stone-300 group-hover:border-stone-600 transition-colors">
                  Esc
                </kbd>
              </button>
              <h2 className="font-display text-xl font-semibold">
                In the mood for…
              </h2>
              <div className="w-8"></div>
            </div>

            {isAnimating ? (
              <div className="flex flex-col items-center justify-center py-20 space-y-4">
                <Loader2 className="w-12 h-12 text-amber-400 animate-spin" />
                <p className="text-amber-300 font-medium font-display italic">
                  {LOADER_LINES[loaderIdx]}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {genres.map((genre, idx) => (
                  <button
                    key={genre}
                    onClick={() => getMoviesByGenre(genre)}
                    style={{ animationDelay: `${idx * 45}ms` }}
                    className="animate-rise p-4 rounded-xl bg-stone-800 hover:bg-amber-400 hover:text-stone-900 transition-all font-bold text-lg border border-stone-700 hover:border-amber-300 hover:shadow-lg hover:shadow-amber-900/20 hover:-translate-y-1 active:scale-95"
                  >
                    {genre}
                  </button>
                ))}
              </div>
            )}

            {!isAnimating && (
              <button
                onClick={surpriseMe}
                className="group mt-4 w-full py-3 rounded-xl border border-dashed border-stone-600 text-stone-400 hover:text-amber-300 hover:border-amber-400/60 transition-all flex items-center justify-center gap-2 active:scale-[0.98]"
              >
                <Sparkles className="w-4 h-4 group-hover:animate-wiggle" />
                <span className="font-display italic">Surprise me</span>
              </button>
            )}
          </div>
        )}

        {view === "movie-input" && (
          <div className="p-6 md:p-8 animate-fade-in flex-1 flex flex-col">
            <button
              onClick={() => setView("home")}
              aria-label="Back to home"
              className="group self-start flex items-center gap-1.5 pl-2 pr-2 py-1.5 -ml-2 mb-6 rounded-full text-sm text-stone-400 hover:text-white hover:bg-white/5 transition-all active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70"
            >
              <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-0.5" />
              Back
              <kbd className="hidden sm:inline ml-1 px-1.5 py-0.5 text-[10px] font-sans font-medium rounded border border-stone-700 bg-stone-800/70 text-stone-500 group-hover:text-stone-300 group-hover:border-stone-600 transition-colors">
                Esc
              </kbd>
            </button>

            <h2 className="font-display text-2xl font-semibold mb-6 text-center flex items-center justify-center gap-2">
              <Popcorn className="w-5 h-5 text-rose-300" />
              What did you love lately?
            </h2>

            {isAnimating ? (
              <div className="flex-1 flex flex-col items-center justify-center space-y-4">
                <Loader2 className="w-12 h-12 text-rose-400 animate-spin" />
                <p className="text-rose-300 font-medium font-display italic">
                  {LOADER_LINES[loaderIdx]}
                </p>
              </div>
            ) : (
              <form
                onSubmit={getMoviesBySimilarity}
                className="flex-1 flex flex-col justify-center"
              >
                <input
                  type="text"
                  value={inputMovie}
                  onChange={(e) => setInputMovie(e.target.value)}
                  placeholder="e.g. Inception"
                  className="w-full bg-stone-950/60 border border-stone-600 rounded-xl px-4 py-4 text-white placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-rose-500/70 focus:border-rose-500/50 transition-all text-lg mb-6"
                  autoFocus
                />
                <button
                  type="submit"
                  disabled={!inputMovie.trim()}
                  className="w-full py-4 bg-rose-600 hover:bg-rose-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold rounded-xl transition-all shadow-lg shadow-rose-900/30 flex items-center justify-center gap-2 active:scale-[0.98]"
                >
                  <Sparkles className="w-5 h-5" />
                  Show me five
                </button>
              </form>
            )}
          </div>
        )}

        {view === "list" && (
          <div className="flex flex-col h-full animate-fade-in bg-stone-900">
            <div className="p-6 border-b border-stone-800 bg-stone-900/70 backdrop-blur-md sticky top-0 z-10 flex justify-between items-start gap-4">
              <div className="flex-1">
                <h2 className="font-display text-xl font-semibold text-white leading-tight break-words">
                  {contextTitle}
                </h2>
                <p className="text-xs text-amber-300/80 mt-1 tracking-wide">
                  {movies.length} hand-picked for your evening
                </p>
              </div>
              <button
                onClick={reset}
                aria-label="Start over"
                className="p-2 bg-stone-800 hover:bg-stone-700 rounded-full transition-colors flex-shrink-0 active:scale-90"
              >
                <RotateCcw className="w-4 h-4 text-stone-400" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 pb-20">
              {movies.map((m, idx) => (
                <div
                  key={idx}
                  onClick={() => selectMovie(m)}
                  style={{ animationDelay: `${idx * 70}ms` }}
                  className="animate-rise group bg-stone-800/80 p-4 rounded-xl border border-stone-700 hover:border-amber-500/50 hover:bg-stone-800 hover:-translate-y-0.5 transition-all cursor-pointer flex justify-between items-center"
                >
                  <div className="flex-1 pr-4">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-bold text-lg text-white group-hover:text-amber-300 transition-colors">
                        {m.title}
                      </h3>
                      <span className="text-xs font-mono text-stone-500 bg-stone-950 px-1.5 py-0.5 rounded">
                        {m.year}
                      </span>
                    </div>
                    <p className="text-sm text-stone-400 italic">
                      “{m.tagline}”
                    </p>
                  </div>
                  <ArrowRight className="w-5 h-5 text-stone-600 group-hover:text-amber-400 group-hover:translate-x-1 transition-transform" />
                </div>
              ))}
            </div>
          </div>
        )}

        {view === "detail" && selectedMovie && (
          <div className="animate-fade-in flex flex-col h-full overflow-y-auto bg-stone-900">
            <div className="relative h-96 w-full bg-stone-900 shrink-0">
              {renderPosterArea()}

              <button
                onClick={() => setView("list")}
                aria-label="Back to list"
                className="group absolute top-4 left-4 z-30 flex items-center gap-0 h-11 pl-3 pr-3 bg-black/50 hover:bg-black/70 backdrop-blur-md rounded-full text-white border border-white/10 shadow-lg transition-all duration-300 hover:pr-4 hover:gap-2 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/80 focus-visible:ring-offset-2 focus-visible:ring-offset-black/40"
              >
                <ArrowLeft className="w-5 h-5 shrink-0 transition-transform duration-300 group-hover:-translate-x-0.5" />
                <span className="max-w-0 overflow-hidden whitespace-nowrap text-sm font-medium opacity-0 transition-all duration-300 group-hover:max-w-[6rem] group-hover:opacity-100 flex items-center gap-1.5">
                  Back
                  <kbd className="hidden sm:inline px-1.5 py-0.5 text-[10px] font-medium rounded border border-white/20 bg-white/10 text-white/70">
                    Esc
                  </kbd>
                </span>
              </button>

              <div className="absolute bottom-0 left-0 w-full p-6 z-20">
                <div className="mb-1">
                  <h2 className="font-display text-3xl md:text-4xl font-semibold text-white leading-tight drop-shadow-xl">
                    {selectedMovie.title}
                  </h2>

                  {omdbData && omdbData.Response === "True" ? (
                    <div className="flex flex-wrap items-center gap-3 mt-3">
                      <div className="flex items-center gap-1 bg-yellow-400 text-black px-2 py-1 rounded-md text-sm font-bold shadow-lg">
                        <Star className="w-3 h-3 fill-current" />
                        <span>{omdbData.imdbRating}</span>
                      </div>
                      <span className="text-white font-medium text-sm shadow-black drop-shadow-md">
                        {omdbData.Year}
                      </span>
                      <span className="text-stone-200 text-xs px-2 py-1 bg-white/10 backdrop-blur-sm rounded-full border border-white/20">
                        {omdbData.Genre?.split(",")[0]}
                      </span>
                      <span className="text-stone-300 text-xs font-mono bg-black/40 px-2 py-1 rounded">
                        {omdbData.Runtime}
                      </span>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-3 mt-3 opacity-70">
                      <span className="text-white font-medium text-sm">
                        {selectedMovie.year}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="p-6 md:p-8 bg-stone-900 flex-1 flex flex-col relative z-20 -mt-4 rounded-t-3xl border-t border-stone-800">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-3 text-amber-400 font-bold text-sm">
                  <Info className="w-4 h-4" /> The Plot
                </div>

                {omdbData && omdbData.Response === "True" ? (
                  <div className="animate-fade-in">
                    <p className="text-stone-300 leading-relaxed text-lg font-light mb-6">
                      {omdbData.Plot}
                    </p>

                    {/* TRAILER BUTTON */}
                    <button
                      onClick={openTrailer}
                      className="w-full py-3 mb-6 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl transition-colors flex items-center justify-center gap-2 shadow-lg shadow-red-900/30 group"
                    >
                      <PlayCircle className="w-5 h-5 fill-current" />
                      <span>Watch Trailer</span>
                      <ExternalLink className="w-3 h-3 opacity-50 group-hover:opacity-100 ml-1" />
                    </button>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 bg-stone-800/50 rounded-xl border border-stone-700/50">
                        <span className="text-stone-500 uppercase text-xs font-bold tracking-wider block mb-1">
                          Director
                        </span>
                        <span className="text-stone-300">
                          {omdbData.Director}
                        </span>
                      </div>
                      <div className="p-4 bg-stone-800/50 rounded-xl border border-stone-700/50">
                        <span className="text-stone-500 uppercase text-xs font-bold tracking-wider block mb-1">
                          Actors
                        </span>
                        <span className="text-stone-300 text-sm">
                          {omdbData.Actors}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : loadingOmdb ? (
                  <div className="space-y-3 animate-pulse">
                    <div className="h-4 bg-stone-800 rounded w-full"></div>
                    <div className="h-4 bg-stone-800 rounded w-5/6"></div>
                    <div className="h-4 bg-stone-800 rounded w-4/6"></div>
                  </div>
                ) : (
                  <p className="text-stone-400 italic">Details unavailable.</p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      <footer className="mt-8 text-stone-600 text-xs text-center font-display italic">
        Made over a long weekend by Vivaan Teotia
      </footer>
    </div>
  );
};

export default App;
