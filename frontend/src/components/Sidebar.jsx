import { Building2, Clock, FileText, LogOut, Moon, ShieldCheck, Sparkles, Sun } from "lucide-react";

export default function Sidebar({ user, activeTab, onTabChange, docCount, historyCount, onLogout, dark, onToggleTheme }) {
  const navItems = [
    { id: "ask", label: "Ask & Search", icon: Sparkles },
    { id: "documents", label: "Knowledge Base", icon: FileText, badge: docCount },
    { id: "history", label: "Answer History", icon: Clock, badge: historyCount || undefined },
    ...(user.role === "admin" ? [{ id: "admin", label: "Governance & Cache", icon: ShieldCheck }] : []),
  ];

  return (
    <aside className="w-64 shrink-0 bg-white dark:bg-[#13161D] border-r border-gray-200/80 dark:border-zinc-800/90 flex flex-col justify-between min-h-screen sticky top-0 h-screen">
      <div className="p-4">
        <div className="flex items-center justify-between gap-2 px-2 py-2 mb-5">
          <div className="min-w-0">
            <div className="text-base font-bold tracking-tight text-gray-900 dark:text-zinc-100 leading-tight">
              NexusAI
            </div>
            <div className="flex items-center gap-1 text-[11px] text-gray-500 dark:text-zinc-400 truncate mt-0.5">
              <Building2 className="h-3 w-3 shrink-0" />
              <span className="truncate">{user.company_name || `Company #${user.company_id}`}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            title={dark ? "Switch to light mode" : "Switch to dark mode"}
            className="p-1.5 rounded-lg text-gray-400 dark:text-zinc-400 hover:text-gray-700 dark:hover:text-zinc-100 hover:bg-gray-100 dark:hover:bg-zinc-800 transition cursor-pointer shrink-0"
          >
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium transition cursor-pointer ${
                  active
                    ? "bg-gray-100 dark:bg-[#1C2029] text-gray-900 dark:text-zinc-100"
                    : "text-gray-600 dark:text-zinc-400 hover:bg-gray-50 dark:hover:bg-zinc-800/50 hover:text-gray-900 dark:hover:text-zinc-100"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className={`h-4 w-4 ${active ? "text-indigo-600 dark:text-indigo-400" : "text-gray-400 dark:text-zinc-500"}`} />
                  <span>{item.label}</span>
                </span>
                {typeof item.badge === "number" && (
                  <span className="text-[11px] font-medium px-1.5 py-0.5 rounded-md bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-zinc-300 border border-gray-200/70 dark:border-zinc-700/70">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-3 border-t border-gray-100 dark:border-zinc-800/80">
        <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-gray-50/80 dark:bg-[#191D26] border border-gray-200/60 dark:border-zinc-800">
          <div className="min-w-0">
            <div className="text-xs font-medium text-gray-900 dark:text-zinc-100 truncate">{user.email}</div>
            <span
              className={`inline-flex items-center text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded mt-1 ${
                user.role === "admin"
                  ? "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/60"
                  : "bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-zinc-300 border border-gray-200 dark:border-zinc-700"
              }`}
            >
              {user.role}
            </span>
          </div>
          <button
            type="button"
            onClick={onLogout}
            title="Sign out"
            className="p-1.5 text-gray-400 dark:text-zinc-400 hover:text-gray-700 dark:hover:text-zinc-100 hover:bg-white dark:hover:bg-zinc-800 rounded-lg transition cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
