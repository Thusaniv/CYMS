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
    document.documentElement.classList.add("launcher-background");
    return () => document.documentElement.classList.remove("launcher-background");
  }, []);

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
    <div className="launcher-page">
      <header className="launcher-header">
        <div className="launcher-brand">
          <span className="launcher-brand-icon"><Layers size={20} /></span>
          <div><h1>Operations Portal</h1><p>Signed in as <strong>{user?.full_name || user?.username}</strong>{user?.role && <span className="launcher-role">{user.role}</span>}</p></div>
        </div>
        <div className="launcher-header-actions">
          <Button variant="outline" onClick={() => setShowPwdModal(true)}><KeyRound size={16} /> Change Password</Button>
          {isSuperadmin && <Button className="launcher-admin-button" onClick={() => navigate("/superadmin")}><ShieldCheck size={16} /> Superadmin Control</Button>}
          <Button variant="outline" onClick={signOut}><LogOut size={16} /> Logout</Button>
        </div>
      </header>
      <main className="launcher-main">
        <section className="launcher-intro">
          <div><span className="launcher-eyebrow"><Sparkles size={14} /> OPERATIONS PORTAL</span>
            <h2>Choose your workspace</h2>
            <p>Access your container yard or cooling warehouse management system.</p>
          </div>
          <span className="launcher-intro-icon"><Layers size={32} /></span>
        </section>
        <div className="launcher-section-title"><div><h3>Your workspaces</h3><p>Select a system to get started.</p></div></div>
        <div className="launcher-workspaces">
          {avail.cyms && <motion.button type="button" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            onClick={() => navigate(getFirstPermittedPath(user, "cyms"))} className="launcher-workspace launcher-yard">
            <div className="launcher-workspace-top"><span className="launcher-workspace-icon"><Container size={26} /></span><span className="launcher-workspace-label">YARD OPERATIONS</span></div>
            <h3>Container Yard</h3><p>Manage container movements, reefer plugging, customers and invoices in one place.</p>
            <div className="launcher-tags">{["Container IN / OUT", "Plugging", "Invoices", "Reports"].map((tag) => <span key={tag}>{tag}</span>)}</div>
            <div className="launcher-open">Open CYMS <ArrowRight size={16} /></div>
          </motion.button>}
          {avail.warehouse && <motion.button type="button" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            onClick={() => navigate(getFirstPermittedPath(user, "warehouse"))} className="launcher-workspace launcher-warehouse">
            <div className="launcher-workspace-top"><span className="launcher-workspace-icon"><Snowflake size={26} /></span><span className="launcher-workspace-label">COLD STORAGE</span></div>
            <h3>Cooling Warehouse</h3><p>Manage cooling stock, customer pickups, storage charges and warehouse reports.</p>
            <div className="launcher-tags">{["Cooling IN", "Outbound", "Inventory", "Slab Pricing"].map((tag) => <span key={tag}>{tag}</span>)}</div>
            <div className="launcher-open">Open Warehouse <ArrowRight size={16} /></div>
          </motion.button>}
        </div>
        {!avail.cyms && !avail.warehouse && <div className="launcher-empty"><p>No systems are currently enabled for your account.</p><p>Contact your Superadmin to enable CYMS or Warehouse Management.</p></div>}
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
