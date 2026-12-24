import { useRef, useState } from "react";
import { ArrowUp, Clock, FileText, Search, Sparkles, Zap } from "lucide-react";
import { api } from "../lib/api";

const STARTER_PROMPTS = [
  "What are the main points covered in the document?",
  "Summarize the system architecture and key components",
  "What limitations or future work are mentioned?",
];

function AnswerWithCitations({ text, onSelectRef }) {
  const parts = text.split(/(\[\d+\])/g);
  return (
    <div className="text-[15px] leading-7 text-gray-800 dark:text-zinc-200 whitespace-pre-wrap">
      {parts.map((part, idx) => {
        const match = part.match(/^\[(\d+)\]$/);
        if (match) {
          const refNum = Number(match[1]);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => onSelectRef(refNum)}
              className="inline-flex items-center justify-center mx-0.5 px-1.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 border border-indigo-200/80 dark:border-indigo-800/60 rounded-md align-baseline transition cursor-pointer"
            >
              {refNum}
            </button>
          );
        }
        return <span key={idx}>{part}</span>;
      })}
    </div>
  );
}

export default function AskWorkspace({ docCount }) {
  const [mode, setMode] = useState("ask");
  const [query, setQuery] = useState("");
  const [topK, setTopK] = useState(4);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [askResult, setAskResult] = useState(null);
  const [searchResults, setSearchResults] = useState(null);
  const [latencyMs, setLatencyMs] = useState(null);
  const [highlightedRef, setHighlightedRef] = useState(null);
  const sourceRefs = useRef({});

  async function runQuery(textOverride) {
    const q = (textOverride ?? query).trim();
    if (!q || loading) return;
    if (textOverride) setQuery(textOverride);

    setLoading(true);
    setError("");
    setHighlightedRef(null);
    const start = performance.now();

    try {
      if (mode === "ask") {
        const res = await api.ask(q, topK);
        setAskResult(res);
        setSearchResults(null);
      } else {
        const res = await api.search(q, topK);
        setSearchResults(res);
        setAskResult(null);
      }
      setLatencyMs(Math.round(performance.now() - start));
    } catch (err) {
      setError(err.message || "Query failed");
    } finally {
      setLoading(false);
    }
  }

  function handleSelectRef(refNum) {
    setHighlightedRef(refNum);
    const el = sourceRefs.current[refNum];
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }

  const hasResult = Boolean(askResult || searchResults);

  return (
    <div className={`max-w-4xl mx-auto px-6 ${hasResult ? "py-8" : "py-20"} transition-all`}>
      {!hasResult && (
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/70 dark:border-indigo-800/60 text-indigo-700 dark:text-indigo-300 text-xs font-medium mb-4">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Workspace Intelligence · {docCount} {docCount === 1 ? "document" : "documents"} indexed</span>
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-gray-900 dark:text-zinc-100">
            Ask anything across your knowledge base
          </h1>
          <p className="text-sm text-gray-500 dark:text-zinc-400 mt-2">
            Role-scoped semantic retrieval with cited answers and pgvector caching.
          </p>
        </div>
      )}

      <div className="bg-white dark:bg-[#13161D] border border-gray-200/90 dark:border-zinc-800 rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.03),0_12px_32px_rgba(0,0,0,0.03)] dark:shadow-none p-3">
        <div className="flex items-center justify-between gap-2 px-1 pb-2.5 border-b border-gray-100 dark:border-zinc-800">
          <div className="inline-flex bg-gray-100 dark:bg-[#1C2029] p-0.5 rounded-lg">
            <button
              type="button"
              onClick={() => setMode("ask")}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition cursor-pointer ${
                mode === "ask"
                  ? "bg-white dark:bg-[#262B36] text-gray-900 dark:text-zinc-100 shadow-xs"
                  : "text-gray-500 dark:text-zinc-400 hover:text-gray-800 dark:hover:text-zinc-200"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
              Ask AI
            </button>
            <button
              type="button"
              onClick={() => setMode("search")}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition cursor-pointer ${
                mode === "search"
                  ? "bg-white dark:bg-[#262B36] text-gray-900 dark:text-zinc-100 shadow-xs"
                  : "text-gray-500 dark:text-zinc-400 hover:text-gray-800 dark:hover:text-zinc-200"
              }`}
            >
              <Search className="h-3.5 w-3.5 text-gray-500 dark:text-zinc-400" />
              Semantic Search
            </button>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-zinc-400">
            <span>Top K:</span>
            {[4, 6, 8].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setTopK(k)}
                className={`px-2 py-0.5 rounded-md font-medium transition cursor-pointer ${
                  topK === k
                    ? "bg-gray-900 dark:bg-indigo-600 text-white"
                    : "bg-gray-100 dark:bg-[#1C2029] text-gray-600 dark:text-zinc-400 hover:bg-gray-200 dark:hover:bg-zinc-700"
                }`}
              >
                {k}
              </button>
            ))}
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runQuery();
          }}
          className="flex items-center gap-2 pt-2.5 px-1"
        >
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              mode === "ask"
                ? "Ask a question about your uploaded PDFs..."
                : "Search semantically across document chunks..."
            }
            className="flex-1 text-[15px] text-gray-900 dark:text-zinc-100 placeholder:text-gray-400 dark:placeholder:text-zinc-500 bg-transparent focus:outline-none py-1.5"
          />
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="h-9 w-9 rounded-xl bg-gray-900 dark:bg-indigo-600 hover:bg-gray-800 dark:hover:bg-indigo-500 disabled:bg-gray-200 dark:disabled:bg-zinc-800 disabled:text-gray-400 dark:disabled:text-zinc-600 text-white flex items-center justify-center transition cursor-pointer shrink-0"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
        </form>
      </div>

      {!hasResult && (
        <div className="flex flex-wrap items-center justify-center gap-2 mt-5">
          {STARTER_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => runQuery(prompt)}
              className="text-xs text-gray-600 dark:text-zinc-300 hover:text-gray-900 dark:hover:text-white bg-white dark:bg-[#13161D] hover:bg-gray-50 dark:hover:bg-[#1C2029] border border-gray-200/80 dark:border-zinc-800 rounded-full px-3.5 py-1.5 transition cursor-pointer"
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      {error && (
        <div className="mt-6 text-sm text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 rounded-xl px-4 py-3">
          {error}
        </div>
      )}

      {loading && (
        <div className="mt-6 bg-white dark:bg-[#13161D] border border-gray-200/80 dark:border-zinc-800 rounded-2xl p-6 animate-pulse space-y-3">
          <div className="h-4 bg-gray-100 dark:bg-zinc-800 rounded w-1/4" />
          <div className="h-3.5 bg-gray-100 dark:bg-zinc-800 rounded w-full" />
          <div className="h-3.5 bg-gray-100 dark:bg-zinc-800 rounded w-5/6" />
          <div className="h-3.5 bg-gray-100 dark:bg-zinc-800 rounded w-2/3" />
        </div>
      )}

      {!loading && askResult && (
        <div className="mt-6 space-y-5">
          <div className="bg-white dark:bg-[#13161D] border border-gray-200/90 dark:border-zinc-800 rounded-2xl p-6 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:shadow-none">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-4 border-b border-gray-100 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
                  Answer
                </span>
                {askResult.cached ? (
                  <span className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60">
                    <Zap className="h-3 w-3" />
                    Cached · {Math.round((askResult.cache_similarity || 1) * 100)}% match
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/60">
                    <Sparkles className="h-3 w-3" />
                    Live LLM
                  </span>
                )}
              </div>
              {latencyMs !== null && (
                <span className="inline-flex items-center gap-1 text-xs text-gray-400 dark:text-zinc-500">
                  <Clock className="h-3 w-3" />
                  {latencyMs} ms
                </span>
              )}
            </div>

            <AnswerWithCitations text={askResult.answer} onSelectRef={handleSelectRef} />
          </div>

          {askResult.sources?.length > 0 && (
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-zinc-400 mb-3 px-1">
                Cited Sources ({askResult.sources.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {askResult.sources.map((src) => {
                  const isHighlighted = highlightedRef === src.ref;
                  return (
                    <div
                      key={`${src.ref}-${src.document_id}-${src.chunk_index}`}
                      ref={(el) => {
                        sourceRefs.current[src.ref] = el;
                      }}
                      className={`bg-white dark:bg-[#13161D] rounded-xl p-4 border transition ${
                        isHighlighted
                          ? "border-indigo-400 dark:border-indigo-500 ring-2 ring-indigo-500/15"
                          : "border-gray-200/80 dark:border-zinc-800 hover:border-gray-300 dark:hover:border-zinc-700"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="h-5 w-5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/60 text-[11px] font-semibold flex items-center justify-center shrink-0">
                            {src.ref}
                          </span>
                          <FileText className="h-3.5 w-3.5 text-gray-400 dark:text-zinc-500 shrink-0" />
                          <span className="text-xs font-medium text-gray-900 dark:text-zinc-100 truncate">{src.filename}</span>
                        </div>
                        <span className="text-[11px] font-medium text-gray-500 dark:text-zinc-400 shrink-0">
                          {Math.round(src.score * 100)}% · chunk {src.chunk_index}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-gray-600 dark:text-zinc-400 line-clamp-3">{src.snippet}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {!loading && searchResults && (
        <div className="mt-6 space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
              Matching Chunks ({searchResults.length})
            </h2>
            {latencyMs !== null && <span className="text-xs text-gray-400 dark:text-zinc-500">{latencyMs} ms</span>}
          </div>
          {searchResults.length === 0 ? (
            <div className="bg-white dark:bg-[#13161D] border border-gray-200/80 dark:border-zinc-800 rounded-2xl p-8 text-center text-sm text-gray-500 dark:text-zinc-400">
              No matching document chunks found.
            </div>
          ) : (
            searchResults.map((item, idx) => (
              <div
                key={`${item.document_id}-${item.chunk_index}-${idx}`}
                className="bg-white dark:bg-[#13161D] border border-gray-200/80 dark:border-zinc-800 rounded-xl p-4 hover:border-gray-300 dark:hover:border-zinc-700 transition"
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <span className="text-sm font-medium text-gray-900 dark:text-zinc-100 truncate">{item.filename}</span>
                    <span className="text-xs text-gray-400 dark:text-zinc-500">chunk {item.chunk_index}</span>
                  </div>
                  <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-gray-100 dark:bg-zinc-800 text-gray-700 dark:text-zinc-300">
                    {Math.round(item.score * 100)}% match
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-gray-600 dark:text-zinc-400">{item.content}</p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
