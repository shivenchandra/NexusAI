import { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  Check,
  Clock,
  Copy,
  FileText,
  Layers,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Zap,
} from "lucide-react";
import { api } from "../lib/api";

const STARTER_PROMPTS = [
  "What are the main points covered in the document?",
  "Summarize the system architecture and key components",
  "What limitations or future work are mentioned?",
];

const FOLLOW_UP_PROMPTS = [
  "Can you break down the key takeaways?",
  "Are there any security or compliance rules mentioned?",
  "What tools or technologies are referenced?",
];

const DEPARTMENTS = [
  { value: "all", label: "All departments" },
  { value: "general", label: "General" },
  { value: "engineering", label: "Engineering" },
  { value: "finance", label: "Finance" },
  { value: "support", label: "Support" },
  { value: "hr", label: "HR" },
];

const DATE_RANGES = [
  { value: 0, label: "All time" },
  { value: 7, label: "Last 7 days" },
  { value: 30, label: "Last 30 days" },
  { value: 90, label: "Last 90 days" },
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

export default function AskWorkspace({ docCount, user, selectedHistoryItem, onRecordHistory }) {
  const [mode, setMode] = useState("ask");
  const [query, setQuery] = useState("");
  const [askedQuestion, setAskedQuestion] = useState("");
  const [askedAt, setAskedAt] = useState("");
  const [topK, setTopK] = useState(4);
  const [department, setDepartment] = useState("all");
  const [days, setDays] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [askResult, setAskResult] = useState(null);
  const [searchResults, setSearchResults] = useState(null);
  const [latencyMs, setLatencyMs] = useState(null);
  const [highlightedRef, setHighlightedRef] = useState(null);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const sourceRefs = useRef({});

  useEffect(() => {
    if (!selectedHistoryItem) return;
    setMode("ask");
    setQuery(selectedHistoryItem.question);
    setAskedQuestion(selectedHistoryItem.question);
    setAskedAt(selectedHistoryItem.timestamp);
    setAskResult(selectedHistoryItem.result);
    setSearchResults(null);
    setLatencyMs(selectedHistoryItem.latencyMs ?? null);
    setFeedback(null);
  }, [selectedHistoryItem]);

  async function runQuery(textOverride) {
    const q = (textOverride ?? query).trim();
    if (!q || loading) return;
    if (textOverride) setQuery(textOverride);

    setLoading(true);
    setError("");
    setHighlightedRef(null);
    setFeedback(null);
    setCopied(false);
    setAskedQuestion(q);
    const timeStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    setAskedAt(timeStr);
    const start = performance.now();

    const deptArg = department === "all" ? null : department;
    const daysArg = days > 0 ? days : null;

    try {
      if (mode === "ask") {
        const res = await api.ask(q, topK, deptArg, daysArg);
        const elapsed = Math.round(performance.now() - start);
        setAskResult(res);
        setSearchResults(null);
        setLatencyMs(elapsed);
        onRecordHistory?.({
          id: Date.now(),
          question: q,
          timestamp: timeStr,
          latencyMs: elapsed,
          department,
          result: res,
        });
      } else {
        const res = await api.search(q, topK, deptArg, daysArg);
        setSearchResults(res);
        setAskResult(null);
        setLatencyMs(Math.round(performance.now() - start));
      }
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

  async function handleCopy() {
    if (!askResult?.answer) return;
    try {
      await navigator.clipboard.writeText(askResult.answer);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  }

  function clearFilters() {
    setDepartment("all");
    setDays(0);
    setTopK(4);
  }

  const hasResult = Boolean(askResult || searchResults);
  const sources = askResult?.sources || [];
  const avgConfidence = sources.length
    ? Math.round((sources.reduce((acc, s) => acc + (s.score || 0), 0) / sources.length) * 100)
    : 0;
  const confidenceLabel = avgConfidence >= 75 ? "High confidence" : avgConfidence >= 50 ? "Moderate confidence" : "Low confidence";
  const hasActiveFilters = department !== "all" || days > 0 || topK !== 4;

  return (
    <div className={`max-w-6xl mx-auto px-6 ${hasResult ? "py-6" : "py-16"} transition-all`}>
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
            Role-scoped semantic retrieval with cited answers, confidence metrics, and pgvector caching.
          </p>
        </div>
      )}

      {/* Command Search Box */}
      <div className="bg-white dark:bg-[#13161D] border border-gray-200/90 dark:border-zinc-800 rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.03),0_12px_32px_rgba(0,0,0,0.03)] dark:shadow-none p-3">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 pb-2.5 border-b border-gray-100 dark:border-zinc-800">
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
                ? "Ask a question about company knowledge..."
                : "Search semantically across document chunks..."
            }
            className="flex-1 text-[15px] text-gray-900 dark:text-zinc-100 placeholder:text-gray-400 dark:placeholder:text-zinc-500 bg-transparent focus:outline-none py-1.5"
          />
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="h-9 px-3.5 rounded-xl bg-gray-900 dark:bg-indigo-600 hover:bg-gray-800 dark:hover:bg-indigo-500 disabled:bg-gray-200 dark:disabled:bg-zinc-800 disabled:text-gray-400 dark:disabled:text-zinc-600 text-white text-xs font-medium flex items-center gap-1.5 transition cursor-pointer shrink-0"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{mode === "ask" ? "Ask AI" : "Search"}</span>
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
        </form>
      </div>

      {/* Department & Date Range Filters */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-medium text-gray-400 dark:text-zinc-500">Department</span>
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="px-2.5 py-1 text-xs bg-white dark:bg-[#13161D] text-gray-700 dark:text-zinc-200 border border-gray-200/80 dark:border-zinc-800 rounded-lg focus:outline-none"
            >
              {DEPARTMENTS.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-medium text-gray-400 dark:text-zinc-500">Date range</span>
            <select
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              className="px-2.5 py-1 text-xs bg-white dark:bg-[#13161D] text-gray-700 dark:text-zinc-200 border border-gray-200/80 dark:border-zinc-800 rounded-lg focus:outline-none"
            >
              {DATE_RANGES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-1 text-xs text-gray-500 dark:text-zinc-400 hover:text-gray-800 dark:hover:text-zinc-200 transition cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Clear filters</span>
          </button>
        )}
      </div>

      {!hasResult && (
        <div className="flex flex-wrap items-center justify-center gap-2 mt-6">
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

      {/* 2-Column Ask AI Result + Metrics/Sources Inspector */}
      {!loading && askResult && (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-5 items-start">
          {/* Left Column: Question + Answer + Follow-ups */}
          <div className="space-y-4">
            <div className="bg-white dark:bg-[#13161D] border border-gray-200/90 dark:border-zinc-800 rounded-2xl p-5 space-y-5">
              {/* Asked Question Header */}
              <div className="flex items-start gap-3 pb-4 border-b border-gray-100 dark:border-zinc-800">
                <div className="h-7 w-7 rounded-full bg-indigo-600 text-white text-xs font-semibold flex items-center justify-center shrink-0 uppercase">
                  {user?.email?.[0] || "U"}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-medium text-gray-900 dark:text-zinc-100">{askedQuestion}</div>
                  <div className="text-[11px] text-gray-400 dark:text-zinc-500 mt-0.5">
                    {askedAt ? `Today at ${askedAt}` : "Just now"}
                  </div>
                </div>
              </div>

              {/* AI Answer Header */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-gray-900 dark:text-zinc-100">AI Answer</span>
                  {askResult.cached ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60">
                      <Zap className="h-3 w-3" />
                      Cached · {Math.round((askResult.cache_similarity || 1) * 100)}% match
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/60">
                      <Sparkles className="h-3 w-3" />
                      Live LLM
                    </span>
                  )}
                </div>

                {sources.length > 0 && (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    {confidenceLabel} · {avgConfidence}%
                  </span>
                )}
              </div>

              <AnswerWithCitations text={askResult.answer} onSelectRef={handleSelectRef} />

              {/* Copy & Feedback Footer */}
              <div className="pt-4 border-t border-gray-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500 dark:text-zinc-400">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg hover:bg-gray-100 dark:hover:bg-zinc-800 transition cursor-pointer"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copied ? "Copied" : "Copy"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFeedback("up")}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg transition cursor-pointer ${
                      feedback === "up"
                        ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300"
                        : "hover:bg-gray-100 dark:hover:bg-zinc-800"
                    }`}
                  >
                    <ThumbsUp className="h-3.5 w-3.5" />
                    <span>Good answer</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFeedback("down")}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg transition cursor-pointer ${
                      feedback === "down"
                        ? "bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400"
                        : "hover:bg-gray-100 dark:hover:bg-zinc-800"
                    }`}
                  >
                    <ThumbsDown className="h-3.5 w-3.5" />
                    <span>Not useful</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Follow-up Questions */}
            <div className="bg-white dark:bg-[#13161D] border border-gray-200/80 dark:border-zinc-800 rounded-2xl p-4">
              <div className="text-xs font-medium text-gray-500 dark:text-zinc-400 mb-2.5">Follow-up questions</div>
              <div className="flex flex-wrap gap-2">
                {FOLLOW_UP_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => runQuery(prompt)}
                    className="text-xs text-gray-600 dark:text-zinc-300 hover:text-gray-900 dark:hover:text-white bg-gray-50 dark:bg-[#191D26] hover:bg-gray-100 dark:hover:bg-[#222734] border border-gray-200/70 dark:border-zinc-800 rounded-xl px-3 py-1.5 transition cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: KPI Tiles + Sources */}
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2.5">
              <div className="bg-white dark:bg-[#13161D] border border-gray-200/80 dark:border-zinc-800 rounded-xl p-3">
                <div className="flex items-center justify-between text-xs font-semibold text-gray-900 dark:text-zinc-100">
                  <span>{latencyMs !== null ? (latencyMs >= 1000 ? `${(latencyMs / 1000).toFixed(1)}s` : `${latencyMs}ms`) : "—"}</span>
                  <Clock className="h-3.5 w-3.5 text-indigo-500" />
                </div>
                <div className="text-[10px] text-gray-400 dark:text-zinc-500 mt-1">Response</div>
              </div>

              <div className="bg-white dark:bg-[#13161D] border border-gray-200/80 dark:border-zinc-800 rounded-xl p-3">
                <div className="flex items-center justify-between text-xs font-semibold text-gray-900 dark:text-zinc-100">
                  <span>{sources.length}</span>
                  <Layers className="h-3.5 w-3.5 text-indigo-500" />
                </div>
                <div className="text-[10px] text-gray-400 dark:text-zinc-500 mt-1">Sources</div>
              </div>

              <div className="bg-white dark:bg-[#13161D] border border-gray-200/80 dark:border-zinc-800 rounded-xl p-3">
                <div className="flex items-center justify-between text-xs font-semibold text-gray-900 dark:text-zinc-100">
                  <span>{sources.length ? `${avgConfidence}%` : "—"}</span>
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                </div>
                <div className="text-[10px] text-gray-400 dark:text-zinc-500 mt-1">Confidence</div>
              </div>
            </div>

            {sources.length > 0 && (
              <div className="bg-white dark:bg-[#13161D] border border-gray-200/80 dark:border-zinc-800 rounded-2xl p-4 space-y-3">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
                  Sources ({sources.length})
                </h2>
                <div className="space-y-2.5">
                  {sources.map((src) => {
                    const isHighlighted = highlightedRef === src.ref;
                    return (
                      <div
                        key={`${src.ref}-${src.document_id}-${src.chunk_index}`}
                        ref={(el) => {
                          sourceRefs.current[src.ref] = el;
                        }}
                        className={`rounded-xl p-3 border transition ${
                          isHighlighted
                            ? "bg-indigo-50/40 dark:bg-indigo-950/30 border-indigo-400 dark:border-indigo-500 ring-2 ring-indigo-500/15"
                            : "bg-gray-50/60 dark:bg-[#181C25] border-gray-200/70 dark:border-zinc-800"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="h-5 w-5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/60 text-[11px] font-semibold flex items-center justify-center shrink-0">
                              {src.ref}
                            </span>
                            <span className="text-xs font-medium text-gray-900 dark:text-zinc-100 truncate">
                              {src.filename}
                            </span>
                          </div>
                          <span className="text-[11px] font-medium text-gray-500 dark:text-zinc-400 shrink-0">
                            {Math.round(src.score * 100)}%
                          </span>
                        </div>
                        <p className="text-[11px] leading-relaxed text-gray-600 dark:text-zinc-400 line-clamp-3">
                          {src.snippet}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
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
                    {item.department && (
                      <span className="text-[11px] px-2 py-0.5 rounded-md bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-zinc-300 capitalize">
                        {item.department}
                      </span>
                    )}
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
