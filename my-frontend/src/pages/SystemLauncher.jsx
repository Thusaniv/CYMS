import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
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
  Layers,
  KeyRound,
  ChevronDown,
  Check,
  X,
} from "lucide-react";

const getInitials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("") || "U";

export default function SystemLauncher() {
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const { toast } = useToast();
  const [showPwdModal, setShowPwdModal] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef(null);
  const [pwdForm, setPwdForm] = useState({ currentPassword: "", newPassword: "" });
  const [savingPwd, setSavingPwd] = useState(false);
  const [companyLogo, setCompanyLogo] = useState(() => localStorage.getItem("portal-logo") || "");
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const updateLogo = (event) => setCompanyLogo(event.detail || "");
    window.addEventListener("portal-logo-updated", updateLogo);
    return () => window.removeEventListener("portal-logo-updated", updateLogo);
  }, []);

  useEffect(() => {
    document.documentElement.classList.add("bg-[#090e1b]");
    document.body.classList.add("!bg-[#090e1b]");
    return () => {
      document.documentElement.classList.remove("bg-[#090e1b]");
      document.body.classList.remove("!bg-[#090e1b]");
    };
  }, []);

  useEffect(() => {
    const onDown = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setShowMenu(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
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
  const displayName = user?.full_name || user?.username || "User";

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

  const systems = [
    avail.cyms && {
      key: "cyms",
      title: "Container Yard",
      label: "Yard Operations",
      desc: "Manage container movements, reefer plugging, customers and invoices.",
      modules: ["Container IN / OUT", "Plugging", "Invoices", "Reports"],
      cta: "Open CYMS",
      Icon: Container,
      iconBox: "bg-[#103b4c] text-[#51d7ed]",
      check: "text-[#51d7ed]",
      ctaBox: "bg-[#113e4e] text-[#8ce9f7] group-hover:bg-[#15506a]",
      hover: "hover:border-[#3b7f90]",
    },
    avail.warehouse && {
      key: "warehouse",
      title: "Cooling Warehouse",
      label: "Cold Storage",
      desc: "Manage cooling stock, customer pickups, storage charges and reports.",
      modules: ["Cooling IN", "Outbound", "Inventory", "Slab Pricing"],
      cta: "Open Warehouse",
      Icon: Snowflake,
      iconBox: "bg-[#30234e] text-[#b9a1ff]",
      check: "text-[#b9a1ff]",
      ctaBox: "bg-[#33264f] text-[#d1bfff] group-hover:bg-[#40306320] group-hover:bg-[#412f66]",
      hover: "hover:border-[#6a55a3]",
    },
  ].filter(Boolean);

  const menuItem =
    "flex w-full items-center gap-2.5 px-3 py-2 text-left text-[13px] text-slate-300 transition-colors hover:bg-[#182337] hover:text-white";

  return (
    <div className="flex h-[100dvh] min-h-0 flex-col overflow-hidden bg-[#090e1b] text-slate-100">
      {/* Top bar */}
      <header className="relative z-40 flex h-14 flex-none items-center justify-between border-b border-[#1d293c] bg-[#0c1322] px-[clamp(16px,3vw,40px)]">
        <div className="flex items-center gap-3">
          {companyLogo ? (
            <img src={`/uploads/${encodeURIComponent(companyLogo)}`} alt="Company logo" className="h-9 w-auto max-w-[120px] object-contain" onError={() => setCompanyLogo("")} />
          ) : (
            <span className="grid h-8 w-8 place-items-center rounded-md bg-gradient-to-br from-[#2589e8] to-[#0fb9d0] text-white"><Layers size={16} /></span>
          )}
          <span className="text-sm font-semibold tracking-tight">Operations Portal</span>
        </div>

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setShowMenu((v) => !v)}
            className="flex items-center gap-2.5 rounded-md border border-transparent px-2 py-1.5 transition-colors hover:border-[#263348] hover:bg-[#121c2d]"
          >
            <span className="grid h-7 w-7 place-items-center rounded-full bg-[#263348] text-[11px] font-semibold text-slate-100">
              {getInitials(displayName)}
            </span>
            <span className="hidden text-left sm:block">
              <span className="block text-[13px] font-medium leading-tight text-slate-100">{displayName}</span>
              {user?.role && (
                <span className="block text-[10px] uppercase leading-tight tracking-wider text-[#8a9bb3]">
                  {user.role}
                </span>
              )}
            </span>
            <ChevronDown
              size={14}
              className={`text-[#8a9bb3] transition-transform ${showMenu ? "rotate-180" : ""}`}
            />
          </button>

          {showMenu && (
            <div className="absolute right-0 top-full mt-2 w-56 overflow-hidden rounded-lg border border-[#263348] bg-[#101827] py-1 shadow-xl shadow-black/40">
              <div className="border-b border-[#1d293c] px-3 py-2.5 sm:hidden">
                <p className="text-[13px] font-medium text-slate-100">{displayName}</p>
                {user?.role && <p className="text-[10px] uppercase tracking-wider text-[#8a9bb3]">{user.role}</p>}
              </div>
              <button
                type="button"
                className={menuItem}
                onClick={() => {
                  setShowMenu(false);
                  setShowPwdModal(true);
                }}
              >
                <KeyRound size={15} /> Change Password
              </button>
              <div className="my-1 border-t border-[#1d293c]" />
              <button
                type="button"
                className={`${menuItem} hover:!text-red-300`}
                onClick={() => {
                  setShowMenu(false);
                  signOut();
                }}
              >
                <LogOut size={15} /> Logout
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain [scrollbar-width:thin] [scrollbar-color:#40536a_#090e1b]">
        <div className="mx-auto w-full max-w-5xl px-5 pb-12 pt-10 sm:px-8">
          {/* Page heading */}
          <div className="border-b border-[#1d293c] pb-5">
            <h1 className="text-[22px] font-semibold tracking-tight text-slate-50">Workspaces</h1>
            <p className="mt-1 text-[13px] text-[#a8b7cb]">
              Select a system to continue. You have access to {systems.length}{" "}
              {systems.length === 1 ? "system" : "systems"}.
            </p>
          </div>

          {/* System cards */}
          {systems.length > 0 ? (
            <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
              {systems.map((s) => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => navigate(getFirstPermittedPath(user, s.key))}
                  className={`group flex min-w-0 flex-col rounded-lg border border-[#263348] bg-[#101827] text-left transition-colors duration-150 ${s.hover}`}
                >
                  <div className="p-6">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3.5">
                        <span className={`grid h-11 w-11 flex-none place-items-center rounded-lg ${s.iconBox}`}>
                          <s.Icon size={22} />
                        </span>
                        <div>
                          <h2 className="text-[17px] font-semibold leading-tight text-slate-50">{s.title}</h2>
                          <p className="mt-0.5 text-[11px] uppercase tracking-wider text-[#8a9bb3]">{s.label}</p>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1f4d3b] bg-[#0e2a20] px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Enabled
                      </span>
                    </div>

                    <p className="mt-4 text-[13px] leading-relaxed text-[#a9b8cc]">{s.desc}</p>

                    <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-[#1d293c] pt-5">
                      {s.modules.map((m) => (
                        <li key={m} className="flex items-center gap-2 text-[12px] text-[#c1cddd]">
                          <Check size={14} className={`flex-none ${s.check}`} />
                          {m}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div
                    className={`mx-6 mb-6 mt-auto flex items-center justify-between rounded-md px-4 py-2.5 text-[13px] font-semibold transition-colors ${s.ctaBox}`}
                  >
                    {s.cta}
                    <ArrowRight size={16} className="transition-transform duration-150 group-hover:translate-x-0.5" />
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="mt-6 rounded-lg border border-dashed border-[#40506a] p-7 text-[13px] leading-relaxed text-[#bac8da]">
              <p className="font-medium text-slate-100">No systems are currently enabled for your account.</p>
              <p className="mt-1">Contact your Superadmin to enable CYMS or Warehouse Management.</p>
            </div>
          )}

          {/* Administration (superadmin only) */}
          {isSuperadmin && (
            <div className="mt-10">
              <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-[#8a9bb3]">
                Administration
              </h3>
              <button
                type="button"
                onClick={() => navigate("/superadmin")}
                className="group flex w-full items-center justify-between gap-4 rounded-lg border border-[#263348] bg-[#101827] px-5 py-4 text-left transition-colors hover:border-[#6a55a3]"
              >
                <div className="flex items-center gap-3.5">
                  <span className="grid h-10 w-10 flex-none place-items-center rounded-lg bg-[#302850] text-violet-300">
                    <ShieldCheck size={20} />
                  </span>
                  <div>
                    <p className="text-[14px] font-semibold text-slate-50">Superadmin Control</p>
                    <p className="text-[12px] text-[#a9b8cc]">Manage users, permissions and system access.</p>
                  </div>
                </div>
                <ArrowRight
                  size={16}
                  className="flex-none text-[#a9b8cc] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-violet-300"
                />
              </button>
            </div>
          )}
        </div>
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
