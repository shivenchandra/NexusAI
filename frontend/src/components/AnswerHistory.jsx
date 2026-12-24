import { Clock, Sparkles, Zap } from "lucide-react";

export default function AnswerHistory({ history, onOpenItem, onClear }) {
  return (
    <div className="max-w-4xl mx-auto px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-gray-900 dark:text-zinc-100">Answer History</h1>
          <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1">
            Recent questions and cited answers from your workspace session.
          </p>
        </div>
        {history.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="px-3 py-1.5 text-xs font-medium text-gray-600 dark:text-zinc-300 bg-white dark:bg-[#13161D] hover:bg-gray-50 dark:hover:bg-[#1C2029] border border-gray-200 dark:border-zinc-800 rounded-xl transition cursor-pointer"
          >
            Clear history
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="bg-white dark:bg-[#13161D] border border-gray-200/80 dark:border-zinc-800 rounded-2xl p-12 text-center">
          <Clock className="h-8 w-8 text-gray-300 dark:text-zinc-600 mx-auto mb-2" />
          <p className="text-sm font-medium text-gray-700 dark:text-zinc-200">No questions asked yet</p>
          <p className="text-xs text-gray-400 dark:text-zinc-500 mt-1">
            Questions you ask in Ask AI will appear here for quick reference.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {history.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onOpenItem(item)}
              className="w-full text-left bg-white dark:bg-[#13161D] border border-gray-200/80 dark:border-zinc-800 hover:border-indigo-300 dark:hover:border-indigo-500/60 rounded-2xl p-4 transition cursor-pointer space-y-2"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-medium text-gray-900 dark:text-zinc-100 truncate">
                  {item.question}
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  {item.result?.cached ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                      <Zap className="h-3 w-3" /> Cached
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300">
                      <Sparkles className="h-3 w-3" /> Live
                    </span>
                  )}
                  <span className="text-[11px] text-gray-400 dark:text-zinc-500">{item.timestamp}</span>
                </div>
              </div>
              <p className="text-xs text-gray-500 dark:text-zinc-400 line-clamp-2">{item.result?.answer}</p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
