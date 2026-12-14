import { useEffect, useRef, useState } from "react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { useToast } from "../hooks/use-toast";

import {
  Layers,
  Snowflake,
  Loader2,
  Lock,
  User,
  ArrowRight,
  Box,
  BarChart3,
  Eye, EyeOff
} from "lucide-react";

import { z } from "zod";
import { useAuth } from "../hooks/useAuth";

const Auth = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const { signIn } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [activeFeature, setActiveFeature] = useState(0);
  const passwordRef = useRef(null);
  const { toast } = useToast();

  useEffect(() => {
    const timer = window.setInterval(() => setActiveFeature((current) => (current + 1) % 3), 6000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const htmlClasses = ["bg-[#090e1b]", "overscroll-none", "overflow-x-hidden"];
    const bodyClasses = ["!bg-[#090e1b]", "overscroll-none", "overflow-x-hidden", "lg:overflow-hidden"];
    const addedHtmlClasses = htmlClasses.filter((name) => !html.classList.contains(name));
    const addedBodyClasses = bodyClasses.filter((name) => !body.classList.contains(name));
    html.classList.add(...addedHtmlClasses);
    body.classList.add(...addedBodyClasses);
    return () => {
      html.classList.remove(...addedHtmlClasses);
      body.classList.remove(...addedBodyClasses);
    };
  }, []);


  const loginSchema = z.object({
    username: z.string().min(3, "Username is required"),
    password: z.string().min(4, "Password must be at least 4 characters"),
  });


  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});

    const validation = loginSchema.safeParse({ username, password });
    if (!validation.success) {
      const fieldErrors = {};
      validation.error.issues.forEach((err) => {
        fieldErrors[err.path[0]] = err.message;
      });
      setErrors(fieldErrors);
      setLoading(false);
      return;
    }

    const success = await signIn({ username, password });
    if (!success) {
      setErrors({ username: "Invalid login", password: "Check username and password" });
    } else {
      toast({
        title: "Success",
        description: "Logged in successfully",
      });
    }
    setLoading(false);
  };

  const features = [
    {
      icon: Box,
      title: "Container Yard (CYMS)",
      desc: "Real-time Gate IN/OUT & reefer plugging",
      color: "bg-[#103b4c] text-[#51d7ed] border-cyan-400/20",
    },
    {
      icon: Snowflake,
      title: "Cooling Warehouse",
      desc: "3 outbound paths, gate passes & slab billing",
      color: "bg-[#30234e] text-violet-300 border-violet-400/20",
    },
    {
      icon: BarChart3,
      title: "Unified Analytics",
      desc: "Role-based access & live reports",
      color: "bg-indigo-500/20 text-indigo-300 border-indigo-400/20",
    },
  ];

  return (
    <main className="min-h-[100dvh] overflow-x-hidden overscroll-none bg-[#090e1b] p-3 text-slate-100 sm:p-4 lg:h-[100dvh] lg:overflow-hidden">
      <div className="mx-auto grid min-h-[calc(100dvh-1.5rem)] max-w-[1440px] overflow-hidden rounded-2xl border border-[#29364b] bg-[#101827] shadow-2xl sm:min-h-[calc(100dvh-2rem)] lg:h-[calc(100dvh-2rem)] lg:min-h-0 lg:grid-cols-2">
        <section className="flex min-h-0 flex-col px-6 py-6 sm:px-12 lg:order-2 lg:overflow-y-auto lg:px-16">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#2589e8] to-[#0fb9d0] text-white"><Layers size={22} /></div>
            <div><h1 className="text-base font-bold">Operations Portal</h1><p className="text-xs text-slate-400">CYMS &amp; Cooling Warehouse</p></div>
          </div>

          <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-6">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-cyan-400">Welcome back</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-white">Sign in to your account</h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">Access your container yard and cooling warehouse workspace.</p>

            <form onSubmit={handleLogin} className="mt-8 space-y-5">
              <div className="space-y-2">
                <Label htmlFor="login-username" className="text-slate-300">Username</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input id="login-username" type="text" autoComplete="username" aria-invalid={!!errors.username}
                    placeholder="Enter your username" value={username} onChange={(e) => setUsername(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); passwordRef.current?.focus(); } }}
                    className="h-12 rounded-lg border-[#36445a] bg-[#0b1423] pl-10 text-slate-100 placeholder:text-slate-500 focus-visible:ring-cyan-500" />
                </div>
                {errors.username && <p role="alert" className="text-sm text-red-400">{errors.username}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="login-password" className="text-slate-300">Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input ref={passwordRef} id="login-password" type={showPassword ? "text" : "password"} autoComplete="current-password"
                    aria-invalid={!!errors.password} placeholder="Enter your password" value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-12 rounded-lg border-[#36445a] bg-[#0b1423] pl-10 pr-11 text-slate-100 placeholder:text-slate-500 focus-visible:ring-cyan-500" />
                  <button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
                </div>
                {errors.password && <p role="alert" className="text-sm text-red-400">{errors.password}</p>}
              </div>
              <Button type="submit" disabled={loading} className="group h-12 w-full rounded-lg bg-gradient-to-r from-[#2589e8] to-[#0fb9d0] font-semibold text-white hover:from-blue-500 hover:to-cyan-400">
                {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Signing in...</> : <>Sign in <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" /></>}
              </Button>
            </form>
          </div>
          <p className="text-xs text-slate-500">© {new Date().getFullYear()} Operations Portal</p>
        </section>

        <section className="relative m-3 hidden min-h-0 overflow-hidden rounded-xl bg-[linear-gradient(145deg,#0b1c33_0%,#0d5269_58%,#252255_100%)] p-7 lg:order-1 lg:flex lg:flex-col lg:overflow-y-auto xl:p-9">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute -right-24 -top-32 h-96 w-96 rounded-full bg-cyan-300/10 blur-3xl" />
            <div className="absolute -bottom-40 -left-20 h-96 w-96 rounded-full bg-violet-500/15 blur-3xl" />
            <div className="absolute left-0 right-0 top-[43%] border-t border-white/10" />
          </div>

          <div className="relative flex items-center justify-between"><span className="inline-flex items-center gap-2 rounded-full border border-cyan-200/20 bg-white/5 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-cyan-200"><Layers size={14} /> Operations portal</span><span className="text-xs font-medium text-cyan-100/60">YARD &amp; COLD STORAGE</span></div>

          <div className="relative mx-auto flex min-h-0 w-full max-w-[520px] flex-1 items-center justify-center py-2">
            <img src="/yard-operations.png" alt="Illustration of a container terminal and refrigerated container" className="max-h-full w-full object-contain" />
          </div>

          <div className="relative"><p className="text-xs font-semibold uppercase tracking-widest text-cyan-200">One place for your operations</p><h2 className="mt-3 text-3xl font-bold tracking-tight text-white xl:text-4xl">Your yard and cold storage,<br />working together.</h2><p className="mt-4 max-w-lg text-sm leading-6 text-slate-200/80">Manage container movements, cooling stock and customer activity with a clear view of your daily operations.</p></div>

          <div className="relative mt-5 rounded-xl border border-white/15 bg-[#0b1c33]/55 p-4">
            {features.map((feature, index) => index === activeFeature && (
              <div key={feature.title} className="flex min-w-0 items-center gap-3">
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${feature.color}`}><feature.icon size={19} /></span>
                <div><h3 className="text-sm font-semibold text-white">{feature.title}</h3><p className="mt-1 text-xs leading-5 text-slate-300">{feature.desc}</p></div>
              </div>
            ))}
          </div>
          <div className="relative mt-3 flex items-center gap-2" aria-label="Workspace features">
            {features.map((feature, index) => (
              <button key={feature.title} type="button" onClick={() => setActiveFeature(index)} aria-label={`Show ${feature.title}`} aria-pressed={activeFeature === index}
                className={`h-2 rounded-full transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 ${activeFeature === index ? "w-6 bg-cyan-400" : "w-2 bg-slate-400/50 hover:bg-slate-300"}`} />
            ))}
          </div>
        </section>
      </div>
    </main>
  );
};

export default Auth;
