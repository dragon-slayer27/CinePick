import React, { useState } from "react";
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
} from "lucide-react";
import { fetchGeminiData, fetchOmdbDetails } from "./services/api";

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

  const getMoviesByGenre = async (genre) => {
    setIsAnimating(true);
    setContextTitle(`${genre} Selections`);
    setErrorMsg("");

    try {
      const prompt = `Recommend 5 excellent ${genre} movies. Mix well-known classics with one hidden gem.
      Return a valid JSON array. Each object:
      [
        {
          "title": "Exact Title",
          "year": "Year (YYYY)",
          "tagline": "Short 5-word hook"
        }
      ]`;

      const data = await fetchGeminiData(prompt);

      if (data && Array.isArray(data)) {
        setMovies(data);
        setView("list");
      } else {
        throw new Error("Invalid format");
      }
    } catch (err) {
      setErrorMsg("Unable to fetch selections.");
    } finally {
      setIsAnimating(false);
    }
  };

  const getMoviesBySimilarity = async (e) => {
    e.preventDefault();
    if (!inputMovie.trim()) return;

    setIsAnimating(true);
    setErrorMsg("");
    setContextTitle(`Analyzing...`);

    try {
      const prompt = `User input: "${inputMovie}".
      1. Identify the correct movie title (fix typos silently).
      2. Recommend 5 movies with similar tone/theme.
      
      Return JSON:
      {
        "source_movie": "Corrected Title",
        "recommendations": [
           { "title": "Exact Title", "year": "Year (YYYY)", "tagline": "Short 5-word hook" }
        ]
      }`;

      const data = await fetchGeminiData(prompt);

      if (data && data.recommendations) {
        setMovies(data.recommendations);
        setContextTitle(`Because you liked "${data.source_movie}"`);
        setView("list");
      } else {
        throw new Error("Invalid format");
      }
    } catch (err) {
      setErrorMsg("Could not find matches.");
    } finally {
      setIsAnimating(false);
    }
  };

  const selectMovie = async (movie) => {
    setSelectedMovie(movie);
    setView("detail");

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
        query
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
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-800 text-slate-500 z-0">
          <Loader2 className="w-10 h-10 animate-spin mb-2 text-sky-500" />
          <p className="text-xs font-medium text-sky-400 animate-pulse">
            Loading preview...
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
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-800 text-slate-500 z-0">
          <ImageOff className="w-12 h-12 opacity-30 mb-2" />
          {omdbData?.Error === "Missing Key" ? (
            <p className="text-red-400 text-xs px-6 text-center">
              Visuals unavailable. Check API configuration.
            </p>
          ) : (
            <p className="text-xs">Preview Unavailable</p>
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
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent z-10"></div>
      </>
    );
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans flex flex-col items-center justify-center p-4">
      <header
        className="mb-6 text-center animate-fade-in-down cursor-pointer"
        onClick={reset}
      >
        <div className="flex items-center justify-center gap-3 mb-2">
          <Clapperboard className="w-8 h-8 text-sky-500" />
          <h1 className="text-3xl font-extrabold tracking-tight text-white">
            Cine<span className="text-sky-500">Pick</span>
          </h1>
        </div>
        <p className="text-slate-400 text-sm">
          Discover Your Next Favorite Film
        </p>
      </header>

      {errorMsg && (
        <div className="w-full max-w-lg mb-4 p-4 bg-red-500/10 border border-red-500/50 text-red-400 rounded-xl flex items-center justify-center text-sm font-medium animate-pulse">
          {errorMsg}
        </div>
      )}

      {(!import.meta.env.VITE_OMDB_API_KEY ||
        import.meta.env.VITE_OMDB_API_KEY.includes("your_omdb")) && (
        <div className="w-full max-w-lg mb-4 p-3 bg-amber-500/10 border border-amber-500/50 text-amber-200 rounded-xl flex items-center gap-2 text-xs">
          <AlertCircle className="w-4 h-4" />
          <span>Setup: Please add your OMDb API key to the .env file.</span>
        </div>
      )}

      <div className="w-full max-w-lg bg-slate-900 rounded-2xl shadow-2xl overflow-hidden border border-slate-800 relative min-h-[600px] flex flex-col transition-all duration-500">
        {view === "home" && (
          <div className="p-8 flex flex-col gap-6 animate-fade-in flex-1 justify-center">
            <h2 className="text-2xl font-bold text-center mb-2">
              Start a Collection
            </h2>

            <button
              onClick={() => setView("genre-select")}
              className="group p-6 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl transition-all hover:border-sky-500/50 flex items-center justify-between"
            >
              <div className="flex items-center gap-4">
                <div className="p-3 bg-sky-500/20 text-sky-400 rounded-lg group-hover:bg-sky-500 group-hover:text-white transition-colors">
                  <Ticket className="w-6 h-6" />
                </div>
                <div className="text-left">
                  <h3 className="font-bold text-lg text-white">
                    Browse by Genre
                  </h3>
                  <p className="text-slate-400 text-sm">
                    Top 5 picks for any mood
                  </p>
                </div>
              </div>
              <ArrowRight className="w-5 h-5 text-slate-500 group-hover:text-white group-hover:translate-x-1 transition-transform" />
            </button>

            <button
              onClick={() => setView("movie-input")}
              className="group p-6 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl transition-all hover:border-indigo-500/50 flex items-center justify-between"
            >
              <div className="flex items-center gap-4">
                <div className="p-3 bg-indigo-500/20 text-indigo-400 rounded-lg group-hover:bg-indigo-500 group-hover:text-white transition-colors">
                  <Sparkles className="w-6 h-6" />
                </div>
                <div className="text-left">
                  <h3 className="font-bold text-lg text-white">Movie Match</h3>
                  <p className="text-slate-400 text-sm">
                    "I loved X, what else is there?"
                  </p>
                </div>
              </div>
              <ArrowRight className="w-5 h-5 text-slate-500 group-hover:text-white group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        )}

        {view === "genre-select" && (
          <div className="p-6 md:p-8 animate-fade-in flex-1">
            <div className="flex items-center justify-between mb-6">
              <button
                onClick={() => setView("home")}
                className="text-slate-400 hover:text-white transition-colors flex items-center gap-1 text-sm"
              >
                <RotateCcw className="w-3 h-3" /> Back
              </button>
              <h2 className="text-xl font-semibold">Select Genre</h2>
              <div className="w-8"></div>
            </div>

            {isAnimating ? (
              <div className="flex flex-col items-center justify-center py-20 space-y-4">
                <Loader2 className="w-12 h-12 text-sky-500 animate-spin" />
                <p className="text-sky-400 font-medium animate-pulse">
                  Curating your collection...
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {genres.map((genre) => (
                  <button
                    key={genre}
                    onClick={() => getMoviesByGenre(genre)}
                    className="p-4 rounded-xl bg-slate-800 hover:bg-sky-600 transition-all font-bold text-lg border border-slate-700 hover:border-sky-500 hover:shadow-lg hover:-translate-y-1 active:scale-95"
                  >
                    {genre}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {view === "movie-input" && (
          <div className="p-6 md:p-8 animate-fade-in flex-1 flex flex-col">
            <button
              onClick={() => setView("home")}
              className="self-start text-slate-400 hover:text-white transition-colors flex items-center gap-1 text-sm mb-6"
            >
              <RotateCcw className="w-3 h-3" /> Back
            </button>

            <h2 className="text-xl font-semibold mb-6 text-center flex items-center justify-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-400" />
              What did you watch recently?
            </h2>

            {isAnimating ? (
              <div className="flex-1 flex flex-col items-center justify-center space-y-4">
                <Loader2 className="w-12 h-12 text-indigo-500 animate-spin" />
                <p className="text-indigo-400 font-medium animate-pulse">
                  Analyzing cinematic universe...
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
                  className="w-full bg-slate-900 border border-slate-600 rounded-xl px-4 py-4 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-lg mb-6"
                  autoFocus
                />
                <button
                  type="submit"
                  disabled={!inputMovie.trim()}
                  className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl transition-all shadow-lg shadow-indigo-900/20 flex items-center justify-center gap-2"
                >
                  <Sparkles className="w-5 h-5" />
                  Generate List
                </button>
              </form>
            )}
          </div>
        )}

        {view === "list" && (
          <div className="flex flex-col h-full animate-fade-in bg-slate-900">
            <div className="p-6 border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-10 flex justify-between items-start gap-4">
              <div className="flex-1">
                <h2 className="text-lg font-bold text-white leading-tight break-words">
                  {contextTitle}
                </h2>
                <p className="text-xs text-slate-400 mt-1">5 Recommendations</p>
              </div>
              <button
                onClick={reset}
                className="p-2 bg-slate-800 hover:bg-slate-700 rounded-full transition-colors flex-shrink-0"
              >
                <RotateCcw className="w-4 h-4 text-slate-400" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 pb-20">
              {movies.map((m, idx) => (
                <div
                  key={idx}
                  onClick={() => selectMovie(m)}
                  className="group bg-slate-800 p-4 rounded-xl border border-slate-700 hover:border-sky-500/50 hover:bg-slate-750 transition-all cursor-pointer flex justify-between items-center"
                >
                  <div className="flex-1 pr-4">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-bold text-lg text-white group-hover:text-sky-400 transition-colors">
                        {m.title}
                      </h3>
                      <span className="text-xs font-mono text-slate-500 bg-slate-900 px-1.5 py-0.5 rounded">
                        {m.year}
                      </span>
                    </div>
                    <p className="text-sm text-slate-400 italic">
                      "{m.tagline}"
                    </p>
                  </div>
                  <ArrowRight className="w-5 h-5 text-slate-600 group-hover:text-sky-500 group-hover:translate-x-1 transition-transform" />
                </div>
              ))}
            </div>
          </div>
        )}

        {view === "detail" && selectedMovie && (
          <div className="animate-fade-in flex flex-col h-full overflow-y-auto bg-slate-900">
            <div className="relative h-96 w-full bg-slate-900 shrink-0">
              {renderPosterArea()}

              <button
                onClick={() => setView("list")}
                className="absolute top-4 left-4 z-30 p-3 bg-black/50 hover:bg-black/70 backdrop-blur-md rounded-full text-white transition-all"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>

              <div className="absolute bottom-0 left-0 w-full p-6 z-20">
                <div className="mb-1">
                  <h2 className="text-3xl md:text-4xl font-extrabold text-white leading-tight drop-shadow-xl">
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
                      <span className="text-slate-200 text-xs px-2 py-1 bg-white/10 backdrop-blur-sm rounded-full border border-white/20">
                        {omdbData.Genre?.split(",")[0]}
                      </span>
                      <span className="text-slate-300 text-xs font-mono bg-black/40 px-2 py-1 rounded">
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

            <div className="p-6 md:p-8 bg-slate-900 flex-1 flex flex-col relative z-20 -mt-4 rounded-t-3xl border-t border-slate-800">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-3 text-sky-400 font-bold text-sm">
                  <Info className="w-4 h-4" /> The Plot
                </div>

                {omdbData && omdbData.Response === "True" ? (
                  <div className="animate-fade-in">
                    <p className="text-slate-300 leading-relaxed text-lg font-light mb-6">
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
                      <div className="p-4 bg-slate-800/50 rounded-xl border border-slate-700/50">
                        <span className="text-slate-500 uppercase text-xs font-bold tracking-wider block mb-1">
                          Director
                        </span>
                        <span className="text-slate-300">
                          {omdbData.Director}
                        </span>
                      </div>
                      <div className="p-4 bg-slate-800/50 rounded-xl border border-slate-700/50">
                        <span className="text-slate-500 uppercase text-xs font-bold tracking-wider block mb-1">
                          Actors
                        </span>
                        <span className="text-slate-300 text-sm">
                          {omdbData.Actors}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : loadingOmdb ? (
                  <div className="space-y-3 animate-pulse">
                    <div className="h-4 bg-slate-800 rounded w-full"></div>
                    <div className="h-4 bg-slate-800 rounded w-5/6"></div>
                    <div className="h-4 bg-slate-800 rounded w-4/6"></div>
                  </div>
                ) : (
                  <p className="text-slate-400 italic">Details unavailable.</p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      <footer className="mt-8 text-slate-600 text-xs text-center">
        Made with ❤️ by Vivaan Teotia
      </footer>
    </div>
  );
};

export default App;
