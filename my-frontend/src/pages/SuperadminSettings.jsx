import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Switch } from "../components/ui/switch";
import { useToast } from "../hooks/use-toast";
import {
  ArrowLeft,
  ShieldCheck,
  UserPlus,
  Trash2,
  Container,
  Snowflake,
  Users,
  KeyRound,
  X,
  History,
  RefreshCw,
} from "lucide-react";
import { PERMISSIONS_CATALOG } from "../lib/permissions";

const chevron =
  "appearance-none bg-no-repeat bg-[right_0.75rem_center] bg-[length:16px_16px] bg-[url(data:image/svg+xml,%3Csvg%20xmlns=%27http://www.w3.org/2000/svg%27%20viewBox=%270%200%2024%2024%27%20fill=%27none%27%20stroke=%27%238a9bb3%27%20stroke-width=%272%27%20stroke-linecap=%27round%27%20stroke-linejoin=%27round%27%3E%3Cpath%20d=%27m6%209%206%206%206-6%27/%3E%3C/svg%3E)]";

const inputCls =
  "mt-1.5 h-10 border-[#263348] bg-[#0c1322] text-slate-100 placeholder:text-[#5d6e86] focus-visible:ring-1 focus-visible:ring-[#3b7f90]";
const selectCls = `${chevron} mt-1.5 h-10 w-full rounded-md border border-[#263348] bg-[#0c1322] pl-3 pr-10 text-sm text-slate-100 outline-none focus:border-[#3b7f90]`;
const miniSelectCls = `${chevron} h-8 rounded-md border border-[#263348] bg-[#0c1322] pl-2.5 pr-8 text-xs text-slate-100 outline-none focus:border-[#3b7f90]`;
const outlineBtn =
  "h-8 gap-1.5 rounded-md border-[#344257] bg-transparent text-xs text-slate-300 hover:bg-[#182337] hover:text-white";
const labelCls = "text-[12px] font-medium text-[#a8b7cb]";
const th = "px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#8a9bb3]";

function Card({ icon: Icon, iconClass = "text-[#8a9bb3]", title, subtitle, action, children }) {
  return (
    <section className="rounded-lg border border-[#263348] bg-[#101827]">
      <div className="flex items-center justify-between gap-3 border-b border-[#1d293c] px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="grid h-8 w-8 flex-none place-items-center rounded-md bg-[#182337]">
            <Icon size={16} className={iconClass} />
          </span>
          <div>
            <h2 className="text-[15px] font-semibold leading-tight text-slate-50">{title}</h2>
            {subtitle && <p className="mt-0.5 text-[12px] text-[#8a9bb3]">{subtitle}</p>}
          </div>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export default function SuperadminSettings() {
  const navigate = useNavigate();
  const { toast } = useToast();

  const [config, setConfig] = useState({ cymsEnabled: true, warehouseEnabled: true });
  const [users, setUsers] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [permModalUser, setPermModalUser] = useState(null);
  const [selectedPerms, setSelectedPerms] = useState([]);
  const [savingPerms, setSavingPerms] = useState(false);

  const [newUser, setNewUser] = useState({
    username: "",
    full_name: "",
    password: "",
    role: "staff",
    allowed_systems: "both",
  });

  useEffect(() => {
    document.documentElement.classList.add("bg-[#090e1b]");
    document.body.classList.add("!bg-[#090e1b]");
    return () => {
      document.documentElement.classList.remove("bg-[#090e1b]");
      document.body.classList.remove("!bg-[#090e1b]");
    };
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [cfgRes, usersRes, logsRes] = await Promise.all([
        api.get("/admin/system-config"),
        api.get("/admin/users"),
        api.get("/admin/audit-logs?limit=50"),
      ]);
      setConfig(cfgRes.data);
      setUsers(usersRes.data);
      setAuditLogs(logsRes.data || []);
    } catch (err) {
      toast({
        title: "Access Denied",
        description: err.response?.data?.message || "Superadmin access required",
        variant: "destructive",
      });
      navigate("/launcher");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleToggleConfig = async (key, val) => {
    const updated = { ...config, [key]: val };
    setConfig(updated);
    try {
      await api.put("/admin/system-config", updated);
      const cached = JSON.parse(localStorage.getItem("user") || "null");
      if (cached) {
        cached.systemConfig = updated;
        localStorage.setItem("user", JSON.stringify(cached));
      }
      toast({ title: "Saved", description: "System configuration updated" });
    } catch {
      toast({ title: "Error", description: "Failed to update config", variant: "destructive" });
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      await api.post("/admin/users", newUser);
      toast({ title: "Created", description: "User added successfully" });
      setNewUser({ username: "", full_name: "", password: "", role: "staff", allowed_systems: "both" });
      loadData();
    } catch (err) {
      toast({
        title: "Error",
        description: err.response?.data?.message || "Failed to create user",
        variant: "destructive",
      });
    }
  };

  const handleUpdateUserAccess = async (u, field, value) => {
    try {
      await api.put(`/admin/users/${u.id}`, {
        full_name: u.full_name,
        role: field === "role" ? value : u.role,
        allowed_systems: field === "allowed_systems" ? value : u.allowed_systems,
      });
      toast({ title: "Updated", description: `Updated ${u.username}` });
      loadData();
    } catch {
      toast({ title: "Error", description: "Failed to update user", variant: "destructive" });
    }
  };

  const handleDeleteUser = async (id) => {
    try {
      await api.delete(`/admin/users/${id}`);
      toast({ title: "Deleted", description: "User removed" });
      loadData();
    } catch (err) {
      toast({
        title: "Error",
        description: err.response?.data?.message || "Failed to delete user",
        variant: "destructive",
      });
    }
  };

  const openPermModal = (u) => {
    setPermModalUser(u);
    setSelectedPerms(Array.isArray(u.permissions) ? [...u.permissions] : []);
  };

  const togglePerm = (key) => {
    setSelectedPerms((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const toggleSystemAll = (sys) => {
    const sysKeys = PERMISSIONS_CATALOG.filter((p) => p.system === sys).map((p) => p.key);
    const allSelected = sysKeys.every((k) => selectedPerms.includes(k));
    if (allSelected) {
      setSelectedPerms((prev) => prev.filter((k) => !sysKeys.includes(k)));
    } else {
      setSelectedPerms((prev) => Array.from(new Set([...prev, ...sysKeys])));
    }
  };

  const handleSavePermissions = async () => {
    if (!permModalUser) return;
    setSavingPerms(true);
    try {
      await api.put(`/admin/users/${permModalUser.id}/permissions`, {
        permissions: selectedPerms,
      });
      toast({
        title: "Permissions Updated",
        description: `Saved permissions for ${permModalUser.username}`,
      });
      setPermModalUser(null);
      loadData();
    } catch (err) {
      toast({
        title: "Error",
        description: err.response?.data?.message || "Failed to save permissions",
        variant: "destructive",
      });
    } finally {
      setSavingPerms(false);
    }
  };

  const visibleUsers = users.filter((u) => u.role !== "superadmin");

  const systemRows = [
    {
      key: "cymsEnabled",
      title: "Container Yard Management (CYMS)",
      desc: "Yard containers, plugging & container billing",
      Icon: Container,
      iconBox: "bg-[#103b4c] text-[#51d7ed]",
    },
    {
      key: "warehouseEnabled",
      title: "Warehouse Management (Cooling Store)",
      desc: "Cooling store, 3 outbound paths, gate passes & slabs",
      Icon: Snowflake,
      iconBox: "bg-[#30234e] text-[#b9a1ff]",
    },
  ];

  return (
    <div className="flex h-[100dvh] min-h-0 flex-col overflow-hidden bg-[#090e1b] text-slate-100">
      {/* Top bar */}
      <header className="relative z-40 flex h-14 flex-none items-center justify-between border-b border-[#1d293c] bg-[#0c1322] px-[clamp(16px,3vw,40px)]">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/launcher")}
            className="h-8 w-8 rounded-md text-slate-300 hover:bg-[#182337] hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <span className="h-5 w-px bg-[#263348]" />
          <span className="grid h-8 w-8 place-items-center rounded-md bg-[#302850] text-violet-300">
            <ShieldCheck size={16} />
          </span>
          <span className="text-sm font-semibold tracking-tight">Superadmin Control</span>
        </div>
        <Button className={outlineBtn} variant="outline" onClick={() => navigate("/launcher")}>
          Back to Workspaces
        </Button>
      </header>

      <main className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain [scrollbar-width:thin] [scrollbar-color:#40536a_#090e1b]">
        <div className="mx-auto w-full max-w-6xl space-y-6 px-5 pb-12 pt-10 sm:px-8">
          {/* Page heading */}
          <div className="border-b border-[#1d293c] pb-5">
            <h1 className="text-[22px] font-semibold tracking-tight text-slate-50">Administration</h1>
            <p className="mt-1 text-[13px] text-[#a8b7cb]">
              Enable or disable systems globally and manage staff access.
            </p>
          </div>

          {/* Active Systems */}
          <Card
            icon={Container}
            iconClass="text-[#51d7ed]"
            title="Active Systems"
            subtitle="Turning a system off hides it for every user."
          >
            <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2">
              {systemRows.map((s) => (
                <div
                  key={s.key}
                  className="flex items-center justify-between gap-4 rounded-lg border border-[#263348] bg-[#0c1322] p-4"
                >
                  <div className="flex items-center gap-3.5">
                    <span className={`grid h-10 w-10 flex-none place-items-center rounded-lg ${s.iconBox}`}>
                      <s.Icon size={20} />
                    </span>
                    <div>
                      <p className="text-[13px] font-semibold text-slate-50">{s.title}</p>
                      <p className="mt-0.5 text-[12px] text-[#a9b8cc]">{s.desc}</p>
                    </div>
                  </div>
                  <Switch
                    checked={config[s.key]}
                    onCheckedChange={(v) => handleToggleConfig(s.key, v)}
                  />
                </div>
              ))}
            </div>
          </Card>

          {/* Create user */}
          <Card
            icon={UserPlus}
            iconClass="text-violet-300"
            title="Add Staff / Admin User"
            subtitle="Create a new account and choose which systems it can open."
          >
            <form onSubmit={handleCreateUser} className="p-5">
              <div className="grid grid-cols-1 items-end gap-4 md:grid-cols-5">
                <div>
                  <Label className={labelCls}>Username</Label>
                  <Input
                    required
                    value={newUser.username}
                    onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
                    placeholder="e.g. gatekeeper1"
                    className={inputCls}
                  />
                </div>
                <div>
                  <Label className={labelCls}>Full Name</Label>
                  <Input
                    required
                    value={newUser.full_name}
                    onChange={(e) => setNewUser({ ...newUser, full_name: e.target.value })}
                    placeholder="Full name"
                    className={inputCls}
                  />
                </div>
                <div>
                  <Label className={labelCls}>Password</Label>
                  <Input
                    required
                    type="password"
                    value={newUser.password}
                    onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                    placeholder="Password"
                    className={inputCls}
                  />
                </div>
                <div>
                  <Label className={labelCls}>Role</Label>
                  <select
                    className={selectCls}
                    value={newUser.role}
                    onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                  >
                    <option value="staff">Staff</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div>
                  <Label className={labelCls}>Allowed Systems</Label>
                  <select
                    className={selectCls}
                    value={newUser.allowed_systems}
                    onChange={(e) => setNewUser({ ...newUser, allowed_systems: e.target.value })}
                  >
                    <option value="both">Both Systems</option>
                    <option value="cyms">CYMS Only</option>
                    <option value="warehouse">Warehouse Only</option>
                  </select>
                </div>
              </div>
              <div className="mt-5 flex justify-end border-t border-[#1d293c] pt-4">
                <Button
                  type="submit"
                  className="h-9 gap-2 rounded-md bg-[#7445d6] text-xs text-white hover:bg-[#8557e5]"
                >
                  <UserPlus size={15} /> Create User
                </Button>
              </div>
            </form>
          </Card>

          {/* Users list */}
          <Card
            icon={Users}
            iconClass="text-[#51d7ed]"
            title="Users & System Access"
            subtitle={`${visibleUsers.length} ${visibleUsers.length === 1 ? "user" : "users"}`}
          >
            {loading ? (
              <p className="px-5 py-6 text-sm text-[#8a9bb3]">Loading users...</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#1d293c] bg-[#0c1322]">
                    <tr>
                      <th className={th}>Username</th>
                      <th className={th}>Full Name</th>
                      <th className={th}>Role</th>
                      <th className={th}>System Access</th>
                      <th className={th}>Feature Permissions</th>
                      <th className={`${th} text-right`}>Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1d293c]">
                    {visibleUsers.map((u) => (
                      <tr key={u.id} className="transition-colors hover:bg-[#0f1626]">
                        <td className="px-5 py-3.5 font-medium text-slate-50">{u.username}</td>
                        <td className="px-5 py-3.5 text-[#c1cddd]">{u.full_name}</td>
                        <td className="px-5 py-3.5">
                          {u.role === "superadmin" ? (
                            <span className="inline-flex items-center rounded border border-[#3a3060] bg-[#241e40] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-violet-300">
                              Superadmin (Owner)
                            </span>
                          ) : (
                            <select
                              className={miniSelectCls}
                              value={u.role || "staff"}
                              onChange={(e) => handleUpdateUserAccess(u, "role", e.target.value)}
                            >
                              <option value="staff">Staff</option>
                              <option value="admin">Admin</option>
                            </select>
                          )}
                        </td>
                        <td className="px-5 py-3.5">
                          {u.role === "superadmin" ? (
                            <span className="text-xs text-[#8a9bb3]">All Systems</span>
                          ) : (
                            <select
                              className={miniSelectCls}
                              value={u.allowed_systems || "both"}
                              onChange={(e) => handleUpdateUserAccess(u, "allowed_systems", e.target.value)}
                            >
                              <option value="both">Both Systems</option>
                              <option value="cyms">CYMS Only</option>
                              <option value="warehouse">Warehouse Only</option>
                            </select>
                          )}
                        </td>
                        <td className="px-5 py-3.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openPermModal(u)}
                            className={outlineBtn}
                          >
                            <KeyRound className="h-3.5 w-3.5 text-violet-300" />
                            Manage ({(u.permissions || []).length}/{PERMISSIONS_CATALOG.length})
                          </Button>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          {u.role === "superadmin" ? (
                            <span className="text-xs text-[#5d6e86]">Protected</span>
                          ) : (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDeleteUser(u.id)}
                              className="h-8 w-8 text-[#8a9bb3] hover:bg-rose-500/10 hover:text-rose-300"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                    {visibleUsers.length === 0 && (
                      <tr>
                        <td colSpan={6} className="px-5 py-8 text-center text-[13px] text-[#8a9bb3]">
                          No users yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          {/* Audit log */}
          <Card
            icon={History}
            iconClass="text-emerald-300"
            title="Staff Activity / Audit Log"
            subtitle="Latest 50 actions across both systems."
            action={
              <Button size="sm" variant="outline" onClick={loadData} className={outlineBtn}>
                <RefreshCw className="h-3.5 w-3.5" /> Refresh
              </Button>
            }
          >
            <div className="max-h-96 overflow-auto [scrollbar-width:thin] [scrollbar-color:#40536a_#101827]">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 border-b border-[#1d293c] bg-[#0c1322]">
                  <tr>
                    <th className={th}>Time</th>
                    <th className={th}>User</th>
                    <th className={th}>System</th>
                    <th className={th}>Action</th>
                    <th className={th}>Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1d293c]">
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="transition-colors hover:bg-[#0f1626]">
                      <td className="whitespace-nowrap px-5 py-3 text-[#8a9bb3]">
                        {new Date(log.created_at).toLocaleString()}
                      </td>
                      <td className="px-5 py-3 font-medium text-slate-50">{log.username || "system"}</td>
                      <td className="px-5 py-3 font-mono text-[11px] uppercase text-[#51d7ed]">
                        {log.system_name}
                      </td>
                      <td className="px-5 py-3 font-medium text-emerald-300">{log.action}</td>
                      <td className="px-5 py-3 text-[#c1cddd]">{log.details || "—"}</td>
                    </tr>
                  ))}
                  {auditLogs.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-5 py-8 text-center text-[13px] text-[#8a9bb3]">
                        No staff activity recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </main>

      {/* Manage Permissions Modal */}
      {permModalUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="relative max-h-[90vh] w-full max-w-2xl space-y-5 overflow-y-auto rounded-xl border border-[#263348] bg-[#101827] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-[#1d293c] pb-4">
              <div>
                <h3 className="flex items-center gap-2 text-base font-semibold text-slate-50">
                  <KeyRound className="h-4 w-4 text-violet-300" />
                  Permissions for {permModalUser.full_name} ({permModalUser.username})
                </h3>
                <p className="mt-1 text-xs text-[#8a9bb3]">
                  Select which features this user can see and access.
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setPermModalUser(null)}
                className="h-8 w-8 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {/* CYMS Permissions */}
              <div className="space-y-3 rounded-lg border border-[#263348] bg-[#0c1322] p-4">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm font-semibold text-[#51d7ed]">
                    <Container className="h-4 w-4" /> CYMS Features
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleSystemAll("cyms")}
                    className="text-xs text-[#8ce9f7] hover:underline"
                  >
                    Toggle All
                  </button>
                </div>
                <div className="space-y-2.5 border-t border-[#1d293c] pt-3">
                  {PERMISSIONS_CATALOG.filter((p) => p.system === "cyms").map((p) => (
                    <label
                      key={p.key}
                      className="flex cursor-pointer items-center gap-2.5 text-[13px] text-[#c1cddd] hover:text-white"
                    >
                      <input
                        type="checkbox"
                        checked={selectedPerms.includes(p.key)}
                        onChange={() => togglePerm(p.key)}
                        className="rounded border-[#344257] bg-[#101827] text-cyan-500 focus:ring-cyan-500"
                      />
                      {p.label}
                    </label>
                  ))}
                </div>
              </div>

              {/* Warehouse Permissions */}
              <div className="space-y-3 rounded-lg border border-[#263348] bg-[#0c1322] p-4">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm font-semibold text-[#b9a1ff]">
                    <Snowflake className="h-4 w-4" /> Cooling Warehouse
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleSystemAll("warehouse")}
                    className="text-xs text-[#d1bfff] hover:underline"
                  >
                    Toggle All
                  </button>
                </div>
                <div className="space-y-2.5 border-t border-[#1d293c] pt-3">
                  {PERMISSIONS_CATALOG.filter((p) => p.system === "warehouse").map((p) => (
                    <label
                      key={p.key}
                      className="flex cursor-pointer items-center gap-2.5 text-[13px] text-[#c1cddd] hover:text-white"
                    >
                      <input
                        type="checkbox"
                        checked={selectedPerms.includes(p.key)}
                        onChange={() => togglePerm(p.key)}
                        className="rounded border-[#344257] bg-[#101827] text-violet-500 focus:ring-violet-500"
                      />
                      {p.label}
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-[#1d293c] pt-4">
              <Button
                variant="ghost"
                onClick={() => setPermModalUser(null)}
                className="text-slate-300 hover:text-white"
              >
                Cancel
              </Button>
              <Button
                onClick={handleSavePermissions}
                disabled={savingPerms}
                className="bg-[#7445d6] text-white hover:bg-[#8557e5]"
              >
                {savingPerms ? "Saving..." : "Save Permissions"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}