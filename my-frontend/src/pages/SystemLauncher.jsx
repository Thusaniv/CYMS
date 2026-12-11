import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import api from "../api/axios";
import { getAvailableSystems, useAuth } from "../hooks/useAuth";
import { getFirstPermittedPath } from "../lib/permissions";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { useToast } from "../hooks/use-toast";
import {
  Container,
  Snowflake,
  ShieldCheck,
  LogOut,
  ArrowRight,
  Sparkles,
  Layers,
  KeyRound,
  X,
} from "lucide-react";

export default function SystemLauncher() {
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const { toast } = useToast();
  const [showPwdModal, setShowPwdModal] = useState(false);
  const [pwdForm, setPwdForm] = useState({ currentPassword: "", newPassword: "" });
  const [savingPwd, setSavingPwd] = useState(false);
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  });

  useEffect(() => {
    api
      .get("/auth/me")
      .then((res) => {
        setUser(res.data);
        localStorage.setItem("user", JSON.stringify(res.data));
        const avail = getAvailableSystems(res.data);
        if (avail.cyms && !avail.warehouse && res.data.role !== "superadmin") {
          navigate(getFirstPermittedPath(res.data, "cyms"), { replace: true });
        } else if (!avail.cyms && avail.warehouse && res.data.role !== "superadmin") {
          navigate(getFirstPermittedPath(res.data, "warehouse"), { replace: true });
        }
      })
      .catch(() => {
        signOut();
      });
  }, []);

  const avail = getAvailableSystems(user);
  const isSuperadmin = user?.role === "superadmin";

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setSavingPwd(true);
    try {
      await api.put("/auth/change-password", pwdForm);
      toast({ title: "Success", description: "Password changed successfully" });
      setShowPwdModal(false);
      setPwdForm({ currentPassword: "", newPassword: "" });
    } catch (err) {
      toast({
        title: "Error",
        description: err.response?.data?.message || "Failed to change password",
        variant: "destructive",
      });
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white flex flex-col">
      {/* Ambient glowing orbs */}
      <div className="pointer-events-none absolute -top-32 -left-32 w-96 h-96 rounded-full bg-blue-600/20 blur-3xl" />
      <div className="pointer-events-none absolute top-1/3 -right-32 w-96 h-96 rounded-full bg-cyan-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 left-1/3 w-96 h-96 rounded-full bg-indigo-600/20 blur-3xl" />

      {/* Top Glass Header */}
      <header className="relative z-10 border-b border-white/10 bg-white/5 backdrop-blur-md px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-blue-500/25">
            <Layers className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white">
              Operations Portal
            </h1>
            <p className="text-xs text-slate-300">
              Signed in as{" "}
              <span className="font-semibold text-white">
                {user?.full_name || user?.username}
              </span>
              {user?.role && (
                <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                  {user.role}
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            onClick={() => setShowPwdModal(true)}
            className="gap-2 text-slate-300 hover:text-white hover:bg-white/10 border border-white/10"
          >
            <KeyRound className="w-4 h-4" />
            Change Password
          </Button>
          {isSuperadmin && (
            <Button
              onClick={() => navigate("/superadmin")}
              className="gap-2 bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-400 hover:to-violet-500 text-white border-0 shadow-lg shadow-indigo-500/25"
            >
              <ShieldCheck className="w-4 h-4" />
              Superadmin Control
            </Button>
          )}
          <Button
            variant="ghost"
            onClick={signOut}
            className="gap-2 text-slate-300 hover:text-white hover:bg-white/10 border border-white/10"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 py-12">
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="text-center max-w-2xl mb-12"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-cyan-300 mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            Unified Yard &amp; Cold Storage Platform
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-100 to-cyan-200 bg-clip-text text-transparent">
            Select a Management System
          </h2>
          <p className="text-slate-300 mt-3 text-sm sm:text-base">
            Choose the workspace you want to open. You can switch systems anytime from the sidebar.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-7 w-full max-w-4xl">
          {avail.cyms && (
            <motion.button
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.1 }}
              whileHover={{ y: -6 }}
              onClick={() => navigate(getFirstPermittedPath(user, "cyms"))}
              className="group relative text-left rounded-2xl p-8 bg-slate-900/75 backdrop-blur-xl border border-blue-500/30 hover:border-blue-400 shadow-xl hover:shadow-2xl hover:shadow-blue-500/20 transition-all duration-300 flex flex-col justify-between overflow-hidden"
            >
              {/* Top gradient accent bar */}
              <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-blue-500 via-indigo-500 to-blue-400" />

              <div>
                <div className="flex items-center justify-between mb-6">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center shadow-lg shadow-blue-500/30 group-hover:scale-105 transition-transform">
                    <Container className="w-7 h-7" />
                  </div>
                  <span className="text-xs font-semibold px-3 py-1 rounded-full bg-blue-500/15 text-blue-300 border border-blue-400/30">
                    Yard Operations
                  </span>
                </div>

                <h3 className="text-xl font-bold text-white group-hover:text-blue-300 transition-colors">
                  Container Yard Management (CYMS)
                </h3>
                <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                  Manage container Gate-IN / Gate-OUT, reefer power plugging, container customers, yard invoices, and reports.
                </p>

                <div className="flex flex-wrap gap-2 mt-5">
                  {["Gate IN / OUT", "Reefer Plugging", "Invoices", "Reports"].map((tag) => (
                    <span
                      key={tag}
                      className="text-[11px] px-2.5 py-1 rounded-md bg-white/5 border border-white/10 text-slate-300"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-8 inline-flex items-center justify-center w-full py-3 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 group-hover:from-blue-500 group-hover:to-indigo-500 text-white text-sm font-semibold shadow-md shadow-blue-600/25 transition-all">
                Open CYMS
                <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
              </div>
            </motion.button>
          )}

          {avail.warehouse && (
            <motion.button
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.2 }}
              whileHover={{ y: -6 }}
              onClick={() => navigate(getFirstPermittedPath(user, "warehouse"))}
              className="group relative text-left rounded-2xl p-8 bg-slate-900/75 backdrop-blur-xl border border-cyan-500/30 hover:border-cyan-400 shadow-xl hover:shadow-2xl hover:shadow-cyan-500/20 transition-all duration-300 flex flex-col justify-between overflow-hidden"
            >
              {/* Top gradient accent bar */}
              <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-cyan-400 via-teal-400 to-emerald-400" />

              <div>
                <div className="flex items-center justify-between mb-6">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-cyan-500 to-teal-500 text-white flex items-center justify-center shadow-lg shadow-cyan-500/30 group-hover:scale-105 transition-transform">
                    <Snowflake className="w-7 h-7" />
                  </div>
                  <span className="text-xs font-semibold px-3 py-1 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-400/30">
                    Cold Storage
                  </span>
                </div>

                <h3 className="text-xl font-bold text-white group-hover:text-cyan-300 transition-colors">
                  Warehouse Management (Cooling Store)
                </h3>
                <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                  Manage cooling store items, direct-to-store transfers, invoice pickups, outside customer storage, gate passes, and slab pricing.
                </p>

                <div className="flex flex-wrap gap-2 mt-5">
                  {["Cooling IN", "3 Outbound Paths", "Gate Pass & Tokens", "Slab Pricing"].map((tag) => (
                    <span
                      key={tag}
                      className="text-[11px] px-2.5 py-1 rounded-md bg-white/5 border border-white/10 text-slate-300"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-8 inline-flex items-center justify-center w-full py-3 px-4 rounded-xl bg-gradient-to-r from-cyan-600 to-teal-600 group-hover:from-cyan-500 group-hover:to-teal-500 text-white text-sm font-semibold shadow-md shadow-cyan-600/25 transition-all">
                Open Warehouse
                <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
              </div>
            </motion.button>
          )}
        </div>

        {!avail.cyms && !avail.warehouse && (
          <div className="text-center border border-dashed border-white/20 bg-white/5 backdrop-blur-md rounded-2xl p-8 max-w-md">
            <p className="text-white font-medium">
              No systems are currently enabled for your account.
            </p>
            <p className="text-xs text-slate-300 mt-1">
              Contact your Superadmin to enable CYMS or Warehouse Management.
            </p>
          </div>
        )}
      </main>

      {showPwdModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <form
            onSubmit={handleChangePassword}
            className="w-full max-w-md bg-slate-900 border border-white/15 rounded-2xl p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-cyan-400" /> Change Password
              </h3>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setShowPwdModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
            <div>
              <Label className="text-slate-300">Current Password</Label>
              <Input
                required
                type="password"
                value={pwdForm.currentPassword}
                onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
                className="mt-1 bg-white/5 border-white/15 text-white"
              />
            </div>
            <div>
              <Label className="text-slate-300">New Password (min 4 chars)</Label>
              <Input
                required
                type="password"
                minLength={4}
                value={pwdForm.newPassword}
                onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
                className="mt-1 bg-white/5 border-white/15 text-white"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setShowPwdModal(false)} className="text-slate-300">
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={savingPwd}
                className="bg-gradient-to-r from-cyan-600 to-blue-600 text-white"
              >
                {savingPwd ? "Updating..." : "Update Password"}
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
