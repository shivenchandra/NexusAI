import { useCallback, useEffect, useState } from "react";
import { api, getToken, setToken } from "./lib/api";
import LandingPage from "./components/LandingPage";
import AuthScreen from "./components/AuthScreen";
import Sidebar from "./components/Sidebar";
import AskWorkspace from "./components/AskWorkspace";
import KnowledgeBase from "./components/KnowledgeBase";
import AnswerHistory from "./components/AnswerHistory";
import AdminConsole from "./components/AdminConsole";

export default function App() {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);
  const [activeTab, setActiveTab] = useState("ask");
  const [documents, setDocuments] = useState([]);
  const [history, setHistory] = useState([]);
  const [selectedHistoryItem, setSelectedHistoryItem] = useState(null);
  const [authView, setAuthView] = useState(null); // null -> landing page, "login" | "register" -> AuthScreen
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));

  function toggleTheme() {
    setDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      localStorage.setItem("nexusai_theme", next ? "dark" : "light");
      return next;
    });
  }

  const refreshDocuments = useCallback(async () => {
    try {
      const docs = await api.listDocuments();
      setDocuments(docs);
    } catch {
      // ignore if unauthenticated
    }
  }, []);

  useEffect(() => {
    async function init() {
      if (!getToken()) {
        setBooting(false);
        return;
      }
      try {
        const me = await api.me();
        setUser(me);
        await refreshDocuments();
      } catch {
        setToken(null);
      } finally {
        setBooting(false);
      }
    }
    init();
  }, [refreshDocuments]);

  async function handleAuthenticated(me) {
    setUser(me);
    setActiveTab("ask");
    await refreshDocuments();
  }

  function handleLogout() {
    setToken(null);
    setUser(null);
    setDocuments([]);
    setHistory([]);
    setSelectedHistoryItem(null);
    setAuthView(null);
  }

  function handleRecordHistory(entry) {
    setHistory((prev) => [entry, ...prev].slice(0, 30));
  }

  function handleOpenHistoryItem(item) {
    setSelectedHistoryItem(item);
    setActiveTab("ask");
  }

  if (booting) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFAFB] dark:bg-[#0B0D12] text-sm text-gray-400 dark:text-zinc-500">
        Loading workspace...
      </div>
    );
  }

  if (!user) {
    if (!authView) {
      return (
        <LandingPage
          onOpenAuth={(mode) => setAuthView(mode)}
          dark={dark}
          onToggleTheme={toggleTheme}
        />
      );
    }
    return (
      <AuthScreen
        onAuthenticated={handleAuthenticated}
        dark={dark}
        onToggleTheme={toggleTheme}
        initialMode={authView}
        onBack={() => setAuthView(null)}
      />
    );
  }

  return (
    <div className="min-h-screen flex bg-[#FAFAFB] dark:bg-[#0B0D12]">
      <Sidebar
        user={user}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        docCount={documents.length}
        historyCount={history.length}
        onLogout={handleLogout}
        dark={dark}
        onToggleTheme={toggleTheme}
      />
      <main className="flex-1 min-w-0">
        {activeTab === "ask" && (
          <AskWorkspace
            docCount={documents.length}
            user={user}
            selectedHistoryItem={selectedHistoryItem}
            onRecordHistory={handleRecordHistory}
          />
        )}
        {activeTab === "documents" && (
          <KnowledgeBase user={user} documents={documents} onRefresh={refreshDocuments} />
        )}
        {activeTab === "history" && (
          <AnswerHistory
            history={history}
            onOpenItem={handleOpenHistoryItem}
            onClear={() => setHistory([])}
          />
        )}
        {activeTab === "admin" && user.role === "admin" && <AdminConsole />}
      </main>
    </div>
  );
}
