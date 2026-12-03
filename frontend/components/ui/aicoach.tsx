import { useState } from "react";
import { Card, CardSkeleton } from "./card";
import { AICoachIcon, GlobeIcon } from "../../src/assets/icon";
import type { Content } from "../front";

type PlaylistItem = Omit<Content, "description"> & { similarity?: number };

interface AICoachProps {
  onDelete?: (id: string | number) => void;
  onToggleVisibility?: (id: string | number, nextPublicState: boolean) => void;
}

const DEPTH_OPTIONS = ["Beginner", "Medium", "Advanced"];

// Content below this count is treated as too thin to call a full playlist.
const MIN_PLAYLIST_SIZE = 3;
// Below this similarity score, content is unrelated enough that showing it
// would be misleading rather than helpful — better to say "not enough" instead.
const MIN_SIMILARITY = 0.55;

const buildWebSuggestions = (query: string) => {
  const q = encodeURIComponent(query);
  return [
    {
      id: "web-youtube",
      title: `"${query}" on YouTube`,
      href: `https://www.youtube.com/results?search_query=${q}`,
    },
    {
      id: "web-google",
      title: `"${query}" on Google`,
      href: `https://www.google.com/search?q=${q}`,
    },
    {
      id: "web-twitter",
      title: `"${query}" on X / Twitter`,
      href: `https://twitter.com/search?q=${q}`,
    },
  ];
};

export function AICoach({ onDelete, onToggleVisibility }: AICoachProps) {
  const [query, setQuery] = useState("");
  const [depth, setDepth] = useState(DEPTH_OPTIONS[1]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [playlist, setPlaylist] = useState<PlaylistItem[]>([]);
  const [lastQuery, setLastQuery] = useState("");

  const cardActionProps = onDelete || onToggleVisibility ? { onDelete, onToggleVisibility } : {};

  const handleGenerate = async () => {
    const trimmed = query.trim();
    if (!trimmed) return;

    setIsLoading(true);
    setError(null);
    setHasSearched(true);
    setLastQuery(trimmed);

    try {
      // The raw topic alone embeds far more precisely than a sentence padded
      // with "medium-depth, practical understanding of" filler — that dilutes
      // the embedding and lets unrelated content sneak past the threshold.
      const params = new URLSearchParams({
        q: trimmed,
        threshold: String(MIN_SIMILARITY),
      });

      const response = await fetch(`/api/v1/content/search?${params.toString()}`, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Couldn't build a playlist right now");
      }

      const results: PlaylistItem[] = data.results || [];
      // Defense in depth: never surface something the search itself scored
      // as weakly related, even if it slipped past the server-side threshold.
      setPlaylist(results.filter((item) => item.similarity === undefined || item.similarity >= MIN_SIMILARITY));
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Couldn't build a playlist right now";
      setError(message);
      setPlaylist([]);
    } finally {
      setIsLoading(false);
    }
  };

  const notEnough = hasSearched && !isLoading && !error && playlist.length < MIN_PLAYLIST_SIZE;
  const webSuggestions = notEnough ? buildWebSuggestions(lastQuery) : [];

  return (
    <div className="px-4 sm:px-8 py-8 w-full max-w-5xl mx-auto flex flex-col gap-6">
      {/* Intro / query builder */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <AICoachIcon filled className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-800">AI Coach</h2>
            <p className="text-xs text-slate-500">
              Tell it what you want to learn or do, and it builds a playlist from your own brain.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleGenerate()}
            placeholder="e.g. I want to learn RAG systems, or I want to cook a specific dish..."
            className="h-11 flex-1 rounded-xl px-4 bg-slate-50 text-gray-800 placeholder-gray-400 text-sm border border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-none transition-all"
          />

          <select
            value={depth}
            onChange={(e) => setDepth(e.target.value)}
            className="h-11 rounded-xl px-3 bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:bg-white focus:outline-none transition-all cursor-pointer"
          >
            {DEPTH_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleGenerate}
            disabled={isLoading || !query.trim()}
            className="h-11 px-5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white text-sm font-semibold rounded-xl transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
          >
            {isLoading ? "Building..." : "Build Playlist"}
          </button>
        </div>
      </div>

      {/* Results */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 w-full justify-items-center">
          {Array.from({ length: 3 }).map((_, index) => (
            <CardSkeleton key={index} />
          ))}
        </div>
      ) : error ? (
        <div className="flex justify-center items-center w-full text-center py-8">
          <p className="text-sm font-medium text-red-500">{error}</p>
        </div>
      ) : hasSearched ? (
        <>
          {notEnough && (
            <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl p-4 text-sm">
              {playlist.length === 0 ? (
                <p>
                  You don&apos;t have enough content on <span className="font-semibold">&quot;{lastQuery}&quot;</span> yet.
                  Here are some places to find more:
                </p>
              ) : (
                <p>
                  Only found {playlist.length} {playlist.length === 1 ? "item" : "items"} on{" "}
                  <span className="font-semibold">&quot;{lastQuery}&quot;</span> — not quite enough for a full playlist.
                  Here&apos;s what&apos;s saved, plus some places to find more:
                </p>
              )}
            </div>
          )}

          {playlist.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 w-full justify-items-center">
              {playlist.map((item, idx) => (
                <div key={item.id} className="relative w-full max-w-sm">
                  <span className="absolute -top-2 -left-2 z-10 w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shadow-sm">
                    {idx + 1}
                  </span>
                  <Card
                    id={item.id}
                    title={item.title}
                    link={item.link}
                    type={item.type}
                    tags={item.tags}
                    is_public={item.is_public}
                    {...cardActionProps}
                  />
                </div>
              ))}
            </div>
          )}

          {webSuggestions.length > 0 && (
            <div className="flex flex-col gap-2.5">
              <h4 className="text-xs font-bold uppercase tracking-wide text-slate-400">From the web</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {webSuggestions.map((s) => (
                  <a
                    key={s.id}
                    href={s.href}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2.5 p-3.5 bg-white border border-slate-200/80 rounded-xl shadow-sm hover:shadow-md hover:border-indigo-200 transition-all"
                  >
                    <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                      <GlobeIcon className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-medium text-slate-700 truncate">{s.title}</span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="flex justify-center items-center w-full text-center py-8">
          <p className="text-sm font-medium text-slate-500">
            Describe a goal above and your AI Coach will assemble a playlist from your saved content.
          </p>
        </div>
      )}
    </div>
  );
}
