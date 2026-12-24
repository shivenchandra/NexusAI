import { useEffect, useState } from "react";
import { Check, Plus, RefreshCw, Shield, Trash2, UserPlus, Users, Zap } from "lucide-react";
import { api } from "../lib/api";

const ACTION_STYLES = {
  upload: "bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200/80 dark:border-blue-800/60",
  ask: "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border-indigo-200/80 dark:border-indigo-800/60",
  ask_cached: "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/60",
  role_change: "bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200/80 dark:border-amber-800/60",
};

const PERM_COLUMNS = [
  { key: "can_ask", label: "Ask AI" },
  { key: "can_upload", label: "Upload Docs" },
  { key: "can_manage_users", label: "Manage Users" },
  { key: "can_view_audit", label: "View Audit" },
  { key: "can_view_restricted", label: "Restricted Docs" },
];

function PermissionToggle({ enabled, disabled, onClick }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
        enabled ? "bg-indigo-600" : "bg-gray-200 dark:bg-zinc-700"
      }`}
    >
      <span
        className={`inline-flex h-4 w-4 items-center justify-center rounded-full bg-white shadow-xs transition-transform ${
          enabled ? "translate-x-6" : "translate-x-1"
        }`}
      >
        {enabled && <Check className="h-2.5 w-2.5 text-indigo-600" />}
      </span>
    </button>
  );
}

export default function AdminConsole() {
  const [cacheStats, setCacheStats] = useState({ entries: 0, total_hits: 0, items: [] });
  const [logs, setLogs] = useState([]);
  const [roles, setRoles] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [memberEmail, setMemberEmail] = useState("");
  const [memberPassword, setMemberPassword] = useState("");
  const [memberRole, setMemberRole] = useState("member");
  const [newRoleName, setNewRoleName] = useState("");
  const [showAddRole, setShowAddRole] = useState(false);
  const [inviteMsg, setInviteMsg] = useState("");
  const [error, setError] = useState("");

  async function loadAll() {
    setLoading(true);
    setError("");
    try {
      const [stats, audit, roleList, userList] = await Promise.all([
        api.getCacheStats(),
        api.getAudit(),
        api.listRoles(),
        api.listUsers(),
      ]);
      setCacheStats(stats);
      setLogs(audit);
      setRoles(roleList);
      setUsers(userList);
    } catch (err) {
      setError(err.message || "Failed to load governance data");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleClearCache() {
    try {
      await api.clearCache();
      await loadAll();
    } catch (err) {
      setError(err.message || "Failed to clear cache");
    }
  }

  async function handleInvite(e) {
    e.preventDefault();
    setInviteMsg("");
    setError("");
    try {
      const res = await api.addMember(memberEmail, memberPassword, memberRole);
      setInviteMsg(`Added ${res.email} with role "${res.role}".`);
      setMemberEmail("");
      setMemberPassword("");
      setMemberRole("member");
      await loadAll();
    } catch (err) {
      setError(err.message || "Failed to add member");
    }
  }

  async function handleTogglePermission(role, key) {
    try {
      const updated = await api.updateRole(role.id, { [key]: !role[key] });
      setRoles((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    } catch (err) {
      setError(err.message || "Failed to update permission");
    }
  }

  async function handleAddRole(e) {
    e.preventDefault();
    if (!newRoleName.trim()) return;
    setError("");
    try {
      const created = await api.createRole({ name: newRoleName.trim() });
      setRoles((prev) => [...prev, created]);
      setNewRoleName("");
      setShowAddRole(false);
    } catch (err) {
      setError(err.message || "Failed to create role");
    }
  }

  async function handleUserRoleChange(userId, nextRole) {
    setError("");
    try {
      const updated = await api.updateUserRole(userId, nextRole);
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      const audit = await api.getAudit();
      setLogs(audit);
    } catch (err) {
      setError(err.message || "Failed to update user role");
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-gray-900 dark:text-zinc-100">Governance & Cache</h1>
          <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1">
            Roles &amp; permissions matrix, semantic cache metrics, audit trail, and workspace users.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadAll}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-zinc-200 bg-white dark:bg-[#13161D] hover:bg-gray-50 dark:hover:bg-[#1C2029] border border-gray-200 dark:border-zinc-800 rounded-xl transition cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={handleClearCache}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-600 dark:text-red-400 bg-white dark:bg-[#13161D] hover:bg-red-50 dark:hover:bg-red-950/40 border border-red-200 dark:border-red-900/60 rounded-xl transition cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear Cache
          </button>
        </div>
      </div>

      {error && (
        <div className="text-xs text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 rounded-xl px-4 py-2.5">
          {error}
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="bg-white dark:bg-[#13161D] border border-gray-200/80 dark:border-zinc-800 rounded-2xl p-5">
          <div className="text-xs font-medium text-gray-500 dark:text-zinc-400">Cached Questions</div>
          <div className="text-2xl font-semibold text-gray-900 dark:text-zinc-100 mt-1">{cacheStats.entries}</div>
        </div>
        <div className="bg-white dark:bg-[#13161D] border border-gray-200/80 dark:border-zinc-800 rounded-2xl p-5">
          <div className="text-xs font-medium text-gray-500 dark:text-zinc-400">Total Cache Hits</div>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-2xl font-semibold text-gray-900 dark:text-zinc-100">{cacheStats.total_hits}</span>
            <Zap className="h-4 w-4 text-emerald-500" />
          </div>
        </div>
        <div className="bg-white dark:bg-[#13161D] border border-gray-200/80 dark:border-zinc-800 rounded-2xl p-5">
          <div className="text-xs font-medium text-gray-500 dark:text-zinc-400">Recent Audit Events</div>
          <div className="text-2xl font-semibold text-gray-900 dark:text-zinc-100 mt-1">{logs.length}</div>
        </div>
      </div>

      {/* Roles & Permissions Matrix */}
      <div className="bg-white dark:bg-[#13161D] border border-gray-200/80 dark:border-zinc-800 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-sm font-semibold text-gray-900 dark:text-zinc-100">Roles &amp; Permissions</h2>
          </div>
          <button
            type="button"
            onClick={() => setShowAddRole((v) => !v)}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl transition cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Role
          </button>
        </div>

        {showAddRole && (
          <form onSubmit={handleAddRole} className="px-5 py-3 bg-gray-50/70 dark:bg-[#181C25] border-b border-gray-100 dark:border-zinc-800 flex items-center gap-2.5">
            <input
              type="text"
              required
              value={newRoleName}
              onChange={(e) => setNewRoleName(e.target.value)}
              placeholder="Role name (e.g. engineering, hr, legal)"
              className="flex-1 px-3 py-1.5 text-xs bg-white dark:bg-[#0F1218] text-gray-900 dark:text-zinc-100 border border-gray-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              className="px-3 py-1.5 text-xs font-medium bg-gray-900 dark:bg-indigo-600 text-white rounded-lg cursor-pointer"
            >
              Create
            </button>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50/70 dark:bg-[#181C25] text-gray-500 dark:text-zinc-400">
              <tr>
                <th className="px-5 py-3 font-medium">Role</th>
                {PERM_COLUMNS.map((col) => (
                  <th key={col.key} className="px-4 py-3 font-medium text-center">
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-zinc-800/80">
              {roles.map((role) => (
                <tr key={role.id} className="hover:bg-gray-50/60 dark:hover:bg-zinc-800/30">
                  <td className="px-5 py-3.5 font-medium text-gray-900 dark:text-zinc-100 capitalize">
                    {role.name}
                  </td>
                  {PERM_COLUMNS.map((col) => (
                    <td key={col.key} className="px-4 py-3.5 text-center">
                      <PermissionToggle
                        enabled={Boolean(role[col.key])}
                        disabled={role.name === "admin" && col.key === "can_manage_users"}
                        onClick={() => handleTogglePermission(role, col.key)}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Team Members & Role Assignment */}
      <div className="bg-white dark:bg-[#13161D] border border-gray-200/80 dark:border-zinc-800 rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <UserPlus className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          <h2 className="text-sm font-semibold text-gray-900 dark:text-zinc-100">Team Members &amp; Role Assignment</h2>
        </div>

        <form onSubmit={handleInvite} className="flex flex-wrap items-center gap-2.5">
          <input
            type="email"
            required
            value={memberEmail}
            onChange={(e) => setMemberEmail(e.target.value)}
            placeholder="member@acme.com"
            className="flex-1 min-w-[200px] px-3 py-2 text-sm bg-white dark:bg-[#0F1218] text-gray-900 dark:text-zinc-100 placeholder:text-gray-400 dark:placeholder:text-zinc-500 border border-gray-200 dark:border-zinc-700 rounded-xl focus:outline-none focus:border-indigo-500"
          />
          <input
            type="password"
            required
            minLength={8}
            value={memberPassword}
            onChange={(e) => setMemberPassword(e.target.value)}
            placeholder="Password (min 8 chars)"
            className="flex-1 min-w-[160px] px-3 py-2 text-sm bg-white dark:bg-[#0F1218] text-gray-900 dark:text-zinc-100 placeholder:text-gray-400 dark:placeholder:text-zinc-500 border border-gray-200 dark:border-zinc-700 rounded-xl focus:outline-none focus:border-indigo-500"
          />
          <select
            value={memberRole}
            onChange={(e) => setMemberRole(e.target.value)}
            className="px-3 py-2 text-sm bg-white dark:bg-[#0F1218] text-gray-900 dark:text-zinc-100 border border-gray-200 dark:border-zinc-700 rounded-xl focus:outline-none focus:border-indigo-500 capitalize"
          >
            {roles.map((r) => (
              <option key={r.id} value={r.name}>
                {r.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="px-4 py-2 text-sm font-medium bg-gray-900 dark:bg-indigo-600 hover:bg-gray-800 dark:hover:bg-indigo-500 text-white rounded-xl transition cursor-pointer"
          >
            Add User
          </button>
        </form>
        {inviteMsg && <p className="text-xs text-emerald-700 dark:text-emerald-400">{inviteMsg}</p>}

        {users.length > 0 && (
          <div className="border-t border-gray-100 dark:border-zinc-800 pt-3 divide-y divide-gray-100 dark:divide-zinc-800/80">
            {users.map((u) => (
              <div key={u.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <Users className="h-3.5 w-3.5 text-gray-400 dark:text-zinc-500 shrink-0" />
                  <span className="font-medium text-gray-800 dark:text-zinc-200 truncate">{u.email}</span>
                </div>
                <select
                  value={u.role}
                  onChange={(e) => handleUserRoleChange(u.id, e.target.value)}
                  className="px-2.5 py-1 text-xs bg-gray-50 dark:bg-[#0F1218] text-gray-800 dark:text-zinc-200 border border-gray-200 dark:border-zinc-700 rounded-lg capitalize cursor-pointer"
                >
                  {roles.map((r) => (
                    <option key={r.id} value={r.name}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Semantic Cache Table */}
      <div className="bg-white dark:bg-[#13161D] border border-gray-200/80 dark:border-zinc-800 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 dark:border-zinc-800">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-zinc-100">Semantic Cache Entries</h2>
        </div>
        {cacheStats.items.length === 0 ? (
          <div className="p-6 text-xs text-gray-400 dark:text-zinc-500 text-center">No cached entries yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50/70 dark:bg-[#181C25] text-gray-500 dark:text-zinc-400">
                <tr>
                  <th className="px-5 py-2.5 font-medium">Question</th>
                  <th className="px-4 py-2.5 font-medium">Role Scope</th>
                  <th className="px-4 py-2.5 font-medium">Top K</th>
                  <th className="px-4 py-2.5 font-medium">Hits</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-zinc-800/80">
                {cacheStats.items.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50/60 dark:hover:bg-zinc-800/30">
                    <td className="px-5 py-3 text-gray-900 dark:text-zinc-100 font-medium max-w-md truncate">{item.question}</td>
                    <td className="px-4 py-3 text-gray-600 dark:text-zinc-400 capitalize">{item.access_scope}</td>
                    <td className="px-4 py-3 text-gray-600 dark:text-zinc-400">{item.top_k}</td>
                    <td className="px-4 py-3 font-semibold text-emerald-700 dark:text-emerald-400">{item.hit_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Audit Log */}
      <div className="bg-white dark:bg-[#13161D] border border-gray-200/80 dark:border-zinc-800 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 dark:border-zinc-800">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-zinc-100">Audit Log</h2>
        </div>
        {logs.length === 0 ? (
          <div className="p-6 text-xs text-gray-400 dark:text-zinc-500 text-center">No audit events recorded yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50/70 dark:bg-[#181C25] text-gray-500 dark:text-zinc-400">
                <tr>
                  <th className="px-5 py-2.5 font-medium">Action</th>
                  <th className="px-4 py-2.5 font-medium">Detail</th>
                  <th className="px-4 py-2.5 font-medium">Doc IDs</th>
                  <th className="px-4 py-2.5 font-medium">User</th>
                  <th className="px-5 py-2.5 font-medium">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-zinc-800/80">
                {logs.map((log, i) => (
                  <tr key={i} className="hover:bg-gray-50/60 dark:hover:bg-zinc-800/30">
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                          ACTION_STYLES[log.action] || "bg-gray-100 dark:bg-zinc-800 text-gray-700 dark:text-zinc-300 border-gray-200 dark:border-zinc-700"
                        }`}
                      >
                        {log.action}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-800 dark:text-zinc-200 max-w-sm truncate">{log.detail}</td>
                    <td className="px-4 py-3 text-gray-500 dark:text-zinc-400">{log.document_ids || "—"}</td>
                    <td className="px-4 py-3 text-gray-500 dark:text-zinc-400">#{log.user_id}</td>
                    <td className="px-5 py-3 text-gray-400 dark:text-zinc-500 whitespace-nowrap">
                      {log.time ? new Date(log.time).toLocaleString() : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
