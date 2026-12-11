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

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white p-6 md:p-10">
      {/* Ambient glowing orbs */}
      <div className="pointer-events-none absolute -top-32 -left-32 w-96 h-96 rounded-full bg-indigo-600/20 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 -right-32 w-96 h-96 rounded-full bg-cyan-500/15 blur-3xl" />

      <div className="relative z-10 max-w-5xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-5">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate("/launcher")}
              className="bg-white/10 hover:bg-white/20 text-white border border-white/10"
            >
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold flex items-center gap-2.5 text-white">
                <span className="p-2 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/25">
                  <ShieldCheck className="w-5 h-5 text-white" />
                </span>
                Superadmin Control Panel
              </h1>
              <p className="text-sm text-slate-300 mt-1">
                Enable or disable systems globally and manage staff access.
              </p>
            </div>
          </div>
        </div>

        {/* Global System Modules */}
        <div className="relative bg-slate-900/75 backdrop-blur-xl rounded-2xl border border-white/10 p-6 space-y-4 overflow-hidden shadow-xl">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-cyan-400" />
          <h2 className="text-lg font-semibold text-white">Active Systems</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center justify-between p-4 rounded-xl bg-blue-500/10 border border-blue-400/25">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-lg bg-blue-500/20 text-blue-300">
                  <Container className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-semibold text-white text-sm">
                    Container Yard Management (CYMS)
                  </p>
                  <p className="text-xs text-slate-300">
                    Yard containers, plugging &amp; container billing
                  </p>
                </div>
              </div>
              <Switch
                checked={config.cymsEnabled}
                onCheckedChange={(v) => handleToggleConfig("cymsEnabled", v)}
              />
            </div>

            <div className="flex items-center justify-between p-4 rounded-xl bg-cyan-500/10 border border-cyan-400/25">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-lg bg-cyan-500/20 text-cyan-300">
                  <Snowflake className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-semibold text-white text-sm">
                    Warehouse Management (Cooling Store)
                  </p>
                  <p className="text-xs text-slate-300">
                    Cooling store, 3 outbound paths, gate passes &amp; slabs
                  </p>
                </div>
              </div>
              <Switch
                checked={config.warehouseEnabled}
                onCheckedChange={(v) => handleToggleConfig("warehouseEnabled", v)}
              />
            </div>
          </div>
        </div>

        {/* Create New User */}
        <div className="relative bg-slate-900/75 backdrop-blur-xl rounded-2xl border border-white/10 p-6 overflow-hidden shadow-xl">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-indigo-500 to-violet-500" />
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-indigo-400" />
            Add Staff / Admin User
          </h2>
          <form onSubmit={handleCreateUser} className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
            <div>
              <Label className="text-slate-300">Username</Label>
              <Input
                required
                value={newUser.username}
                onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
                placeholder="e.g. gatekeeper1"
                className="mt-1 bg-white/5 border-white/15 text-white placeholder:text-slate-500"
              />
            </div>
            <div>
              <Label className="text-slate-300">Full Name</Label>
              <Input
                required
                value={newUser.full_name}
                onChange={(e) => setNewUser({ ...newUser, full_name: e.target.value })}
                placeholder="Full name"
                className="mt-1 bg-white/5 border-white/15 text-white placeholder:text-slate-500"
              />
            </div>
            <div>
              <Label className="text-slate-300">Password</Label>
              <Input
                required
                type="password"
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                placeholder="Password"
                className="mt-1 bg-white/5 border-white/15 text-white placeholder:text-slate-500"
              />
            </div>
            <div>
              <Label className="text-slate-300">Role</Label>
              <select
                className="mt-1 w-full h-10 rounded-md border border-white/15 bg-slate-800 text-white px-3 text-sm"
                value={newUser.role}
                onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
              >
                <option value="staff">Staff</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div>
              <Label className="text-slate-300">Allowed Systems</Label>
              <select
                className="mt-1 w-full h-10 rounded-md border border-white/15 bg-slate-800 text-white px-3 text-sm"
                value={newUser.allowed_systems}
                onChange={(e) => setNewUser({ ...newUser, allowed_systems: e.target.value })}
              >
                <option value="both">Both Systems</option>
                <option value="cyms">CYMS Only</option>
                <option value="warehouse">Warehouse Only</option>
              </select>
            </div>
            <div className="md:col-span-5 flex justify-end">
              <Button
                type="submit"
                className="bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-400 hover:to-violet-500 text-white shadow-lg shadow-indigo-500/25"
              >
                Create User
              </Button>
            </div>
          </form>
        </div>

        {/* Users List */}
        <div className="relative bg-slate-900/75 backdrop-blur-xl rounded-2xl border border-white/10 p-6 overflow-hidden shadow-xl">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-cyan-400 to-blue-500" />
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Users className="w-5 h-5 text-cyan-400" />
            Users &amp; System Access
          </h2>
          {loading ? (
            <p className="text-sm text-slate-400">Loading users...</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="border-b border-white/10 text-slate-400">
                  <tr>
                    <th className="py-2.5 pr-4">Username</th>
                    <th className="py-2.5 pr-4">Full Name</th>
                    <th className="py-2.5 pr-4">Role</th>
                    <th className="py-2.5 pr-4">System Access</th>
                    <th className="py-2.5 pr-4">Feature Permissions</th>
                    <th className="py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {users
                    .filter((u) => u.role !== "superadmin")
                    .map((u) => (
                    <tr key={u.id} className="hover:bg-white/5 transition-colors">
                      <td className="py-3 pr-4 font-semibold text-white">{u.username}</td>
                      <td className="py-3 pr-4 text-slate-300">{u.full_name}</td>
                      <td className="py-3 pr-4">
                        {u.role === "superadmin" ? (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                            Superadmin (Owner)
                          </span>
                        ) : (
                          <select
                            className="h-8 rounded border border-white/15 bg-slate-800 text-white px-2 text-xs"
                            value={u.role || "staff"}
                            onChange={(e) => handleUpdateUserAccess(u, "role", e.target.value)}
                          >
                            <option value="staff">Staff</option>
                            <option value="admin">Admin</option>
                          </select>
                        )}
                      </td>
                      <td className="py-3 pr-4">
                        {u.role === "superadmin" ? (
                          <span className="text-xs text-slate-400">All Systems</span>
                        ) : (
                          <select
                            className="h-8 rounded border border-white/15 bg-slate-800 text-white px-2 text-xs"
                            value={u.allowed_systems || "both"}
                            onChange={(e) => handleUpdateUserAccess(u, "allowed_systems", e.target.value)}
                          >
                            <option value="both">Both Systems</option>
                            <option value="cyms">CYMS Only</option>
                            <option value="warehouse">Warehouse Only</option>
                          </select>
                        )}
                      </td>
                      <td className="py-3 pr-4">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openPermModal(u)}
                          className="gap-1.5 bg-white/5 border-white/15 text-slate-200 hover:bg-indigo-500/20 hover:border-indigo-400/40 hover:text-white text-xs"
                        >
                          <KeyRound className="w-3.5 h-3.5 text-indigo-400" />
                          Manage ({(u.permissions || []).length}/{PERMISSIONS_CATALOG.length})
                        </Button>
                      </td>
                      <td className="py-3 text-right">
                        {u.role === "superadmin" ? (
                          <span className="text-xs text-slate-500">Protected</span>
                        ) : (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteUser(u.id)}
                            className="text-rose-400 hover:text-rose-300 hover:bg-rose-500/10"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Staff Activity / Audit Logs */}
        <div className="relative bg-slate-900/75 backdrop-blur-xl rounded-2xl border border-white/10 p-6 overflow-hidden shadow-xl">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-400 to-cyan-500" />
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <History className="w-5 h-5 text-emerald-400" />
              Staff Activity / Audit Log
            </h2>
            <Button
              size="sm"
              variant="outline"
              onClick={loadData}
              className="gap-1.5 bg-white/5 border-white/15 text-slate-200 hover:bg-white/10 text-xs"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </Button>
          </div>
          <div className="overflow-x-auto max-h-80 overflow-y-auto">
            <table className="w-full text-xs text-left">
              <thead className="border-b border-white/10 text-slate-400">
                <tr>
                  <th className="py-2 pr-4">Time</th>
                  <th className="py-2 pr-4">User</th>
                  <th className="py-2 pr-4">System</th>
                  <th className="py-2 pr-4">Action</th>
                  <th className="py-2">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-white/5">
                    <td className="py-2.5 pr-4 text-slate-400 whitespace-nowrap">
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                    <td className="py-2.5 pr-4 font-semibold text-white">{log.username || "system"}</td>
                    <td className="py-2.5 pr-4 uppercase text-cyan-300">{log.system_name}</td>
                    <td className="py-2.5 pr-4 font-medium text-emerald-300">{log.action}</td>
                    <td className="py-2.5 text-slate-300">{log.details || "—"}</td>
                  </tr>
                ))}
                {auditLogs.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-slate-400">
                      No staff activity recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Manage Permissions Modal */}
      {permModalUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-2xl bg-slate-900 border border-white/15 rounded-2xl p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <KeyRound className="w-5 h-5 text-indigo-400" />
                  Permissions for {permModalUser.full_name} ({permModalUser.username})
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Select which features this user can see and access.
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setPermModalUser(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* CYMS Permissions */}
              <div className="bg-blue-500/5 border border-blue-400/20 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-blue-300 flex items-center gap-2">
                    <Container className="w-4 h-4" /> CYMS Features
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleSystemAll("cyms")}
                    className="text-xs text-blue-400 hover:underline"
                  >
                    Toggle All
                  </button>
                </div>
                <div className="space-y-2">
                  {PERMISSIONS_CATALOG.filter((p) => p.system === "cyms").map((p) => (
                    <label
                      key={p.key}
                      className="flex items-center gap-2.5 text-sm text-slate-200 cursor-pointer hover:text-white"
                    >
                      <input
                        type="checkbox"
                        checked={selectedPerms.includes(p.key)}
                        onChange={() => togglePerm(p.key)}
                        className="rounded border-white/20 bg-slate-800 text-blue-500 focus:ring-blue-500"
                      />
                      {p.label}
                    </label>
                  ))}
                </div>
              </div>

              {/* Warehouse Permissions */}
              <div className="bg-cyan-500/5 border border-cyan-400/20 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-cyan-300 flex items-center gap-2">
                    <Snowflake className="w-4 h-4" /> Cooling Warehouse
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleSystemAll("warehouse")}
                    className="text-xs text-cyan-400 hover:underline"
                  >
                    Toggle All
                  </button>
                </div>
                <div className="space-y-2">
                  {PERMISSIONS_CATALOG.filter((p) => p.system === "warehouse").map((p) => (
                    <label
                      key={p.key}
                      className="flex items-center gap-2.5 text-sm text-slate-200 cursor-pointer hover:text-white"
                    >
                      <input
                        type="checkbox"
                        checked={selectedPerms.includes(p.key)}
                        onChange={() => togglePerm(p.key)}
                        className="rounded border-white/20 bg-slate-800 text-cyan-500 focus:ring-cyan-500"
                      />
                      {p.label}
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-white/10 pt-4">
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
                className="bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-400 hover:to-violet-500 text-white"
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
