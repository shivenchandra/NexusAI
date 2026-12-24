import { useState } from "react";
import { CheckCircle2, FileText, Globe, Lock, Upload } from "lucide-react";
import { api } from "../lib/api";

export default function KnowledgeBase({ user, documents, onRefresh }) {
  const [visibility, setVisibility] = useState("all");
  const [filter, setFilter] = useState("everything");
  const [uploading, setUploading] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [error, setError] = useState("");

  async function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    setStatusMsg("");
    try {
      const res = await api.uploadDocument(file, visibility);
      setStatusMsg(`Uploaded "${res.filename}" (${res.total_chunks} chunks indexed).`);
      await onRefresh();
    } catch (err) {
      setError(err.message || "Upload failed");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  const filteredDocs = documents.filter((d) => {
    if (filter === "everything") return true;
    return d.visibility === filter;
  });

  return (
    <div className="max-w-5xl mx-auto px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-gray-900 dark:text-zinc-100">Knowledge Base</h1>
          <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1">
            Documents indexed for {user.company_name || `Company #${user.company_id}`}.
          </p>
        </div>

        <div className="inline-flex bg-gray-100 dark:bg-[#1C2029] p-1 rounded-xl">
          {[
            { id: "everything", label: "All" },
            { id: "all", label: "All Members" },
            ...(user.role === "admin" ? [{ id: "admin", label: "Admin Only" }] : []),
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1 text-xs font-medium rounded-lg transition cursor-pointer ${
                filter === tab.id
                  ? "bg-white dark:bg-[#262B36] text-gray-900 dark:text-zinc-100 shadow-xs"
                  : "text-gray-500 dark:text-zinc-400 hover:text-gray-800 dark:hover:text-zinc-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {user.role === "admin" ? (
        <div className="bg-white dark:bg-[#13161D] border border-gray-200/90 dark:border-zinc-800 rounded-2xl p-5 shadow-[0_1px_2px_rgba(0,0,0,0.02)] dark:shadow-none">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-sm font-semibold text-gray-900 dark:text-zinc-100">Upload PDF Document</h2>
              <p className="text-xs text-gray-500 dark:text-zinc-400 mt-0.5">
                Uploading automatically chunks, embeds, and invalidates stale semantic cache entries.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500 dark:text-zinc-400">Visibility:</span>
              <div className="inline-flex bg-gray-100 dark:bg-[#1C2029] p-0.5 rounded-lg">
                <button
                  type="button"
                  onClick={() => setVisibility("all")}
                  className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition cursor-pointer ${
                    visibility === "all"
                      ? "bg-white dark:bg-[#262B36] text-gray-900 dark:text-zinc-100 shadow-xs"
                      : "text-gray-500 dark:text-zinc-400"
                  }`}
                >
                  <Globe className="h-3 w-3" /> All
                </button>
                <button
                  type="button"
                  onClick={() => setVisibility("admin")}
                  className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition cursor-pointer ${
                    visibility === "admin"
                      ? "bg-white dark:bg-[#262B36] text-gray-900 dark:text-zinc-100 shadow-xs"
                      : "text-gray-500 dark:text-zinc-400"
                  }`}
                >
                  <Lock className="h-3 w-3" /> Admin
                </button>
              </div>
            </div>
          </div>

          <label className="flex flex-col items-center justify-center border border-dashed border-gray-300 dark:border-zinc-700 hover:border-indigo-400 dark:hover:border-indigo-500 bg-gray-50/50 dark:bg-[#0F1218] hover:bg-indigo-50/20 dark:hover:bg-indigo-950/20 rounded-xl py-7 px-4 transition cursor-pointer">
            <Upload className="h-5 w-5 text-gray-400 dark:text-zinc-500 mb-2" />
            <span className="text-sm font-medium text-gray-700 dark:text-zinc-200">
              {uploading ? "Processing & embedding PDF..." : "Click to choose a PDF file (max 10 MB)"}
            </span>
            <span className="text-xs text-gray-400 dark:text-zinc-500 mt-1">
              Visible to: {visibility === "admin" ? "Admins only" : "Everyone in company"}
            </span>
            <input
              type="file"
              accept=".pdf,application/pdf"
              disabled={uploading}
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          {statusMsg && (
            <div className="mt-3 flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 rounded-xl px-3 py-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{statusMsg}</span>
            </div>
          )}
          {error && (
            <div className="mt-3 text-xs text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 rounded-xl px-3 py-2">
              {error}
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white dark:bg-[#13161D] border border-gray-200/80 dark:border-zinc-800 rounded-xl px-4 py-3 text-xs text-gray-500 dark:text-zinc-400">
          Member access: you can search and ask questions on documents marked <strong className="text-gray-700 dark:text-zinc-200">All Members</strong>.
        </div>
      )}

      {filteredDocs.length === 0 ? (
        <div className="bg-white dark:bg-[#13161D] border border-gray-200/80 dark:border-zinc-800 rounded-2xl p-12 text-center">
          <FileText className="h-8 w-8 text-gray-300 dark:text-zinc-600 mx-auto mb-2" />
          <p className="text-sm font-medium text-gray-700 dark:text-zinc-200">No documents found</p>
          <p className="text-xs text-gray-400 dark:text-zinc-500 mt-1">
            {user.role === "admin" ? "Upload a PDF above to start indexing." : "Ask an admin to upload documents."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredDocs.map((doc) => (
            <div
              key={doc.id}
              className="bg-white dark:bg-[#13161D] border border-gray-200/80 dark:border-zinc-800 hover:border-gray-300 dark:hover:border-zinc-700 rounded-2xl p-4 transition flex flex-col justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <div className="h-9 w-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <FileText className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-medium text-gray-900 dark:text-zinc-100 truncate" title={doc.filename}>
                    {doc.filename}
                  </div>
                  <div className="text-xs text-gray-400 dark:text-zinc-500 mt-0.5">
                    ID #{doc.id} · {doc.created_at ? new Date(doc.created_at).toLocaleDateString() : "Indexed"}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-gray-100 dark:border-zinc-800">
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full">
                  {doc.status}
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full ${
                    doc.visibility === "admin"
                      ? "bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/60"
                      : "bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-zinc-300"
                  }`}
                >
                  {doc.visibility === "admin" ? <Lock className="h-3 w-3" /> : <Globe className="h-3 w-3" />}
                  {doc.visibility}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
