import { useRef, useState } from "react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { useToast } from "../hooks/use-toast";

import {
  Container,
  Loader2,
  Lock,
  User,
  ArrowRight,
  Box,
  Truck,
  BarChart3,
  Eye, EyeOff
} from "lucide-react";

import { z } from "zod";
import { motion } from "framer-motion";
import { useAuth } from "../hooks/useAuth";

const Auth = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const { signIn } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const passwordRef = useRef(null);
  const { toast } = useToast();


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
      validation.error.errors.forEach((err) => {
        fieldErrors[err.path[0]] = err.message;
      });
      setErrors(fieldErrors);
      setLoading(false);
      return;
    }

    const success = await signIn({ username, password });
    if (!success) {
      setErrors({ username: "Invalid login", password: "Check email & password" });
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
      color: "bg-blue-500/20 text-blue-400 border-blue-400/20",
    },
    {
      icon: Truck,
      title: "Cooling Warehouse",
      desc: "3 outbound paths, gate passes & slab billing",
      color: "bg-cyan-500/20 text-cyan-300 border-cyan-400/20",
    },
    {
      icon: BarChart3,
      title: "Unified Analytics",
      desc: "Role-based access & live reports",
      color: "bg-indigo-500/20 text-indigo-300 border-indigo-400/20",
    },
  ];

  return (
    <div className="flex min-h-screen">
      <div className="relative hidden overflow-hidden lg:flex lg:w-1/2 bg-sidebar">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute rounded-full top-20 left-20 w-72 h-72 bg-sidebar-primary blur-3xl animate-pulse" />
          <div className="absolute delay-1000 rounded-full bottom-20 right-20 w-96 h-96 bg-accent blur-3xl animate-pulse" />
        </div>

        <div className="relative z-10 flex flex-col justify-between w-full p-12">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="flex items-center gap-4"
          >
            <div className="flex items-center justify-center shadow-lg w-14 h-14 rounded-2xl bg-sidebar-primary shadow-sidebar-primary/30">
              <Container className="w-8 h-8 text-sidebar-primary-foreground" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-sidebar-foreground">Operations Portal</h1>
              <p className="text-sm text-sidebar-foreground/60">CYMS &amp; Cooling Warehouse</p>
            </div>
          </motion.div>

          <div className="space-y-8">
            <h2 className="text-4xl font-bold leading-tight text-sidebar-foreground">
              Streamline Your <br />
              <span className="bg-gradient-to-r from-blue-400 to-cyan-300 bg-clip-text text-transparent">
                Yard &amp; Cold Storage
              </span>
            </h2>

            <div className="grid gap-4">
              {features.map((feature, index) => (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.4, delay: 0.3 + index * 0.1 }}
                  className="flex items-center gap-4 p-4 border rounded-2xl bg-white/5 backdrop-blur-md border-white/10 hover:bg-white/10 transition-colors"
                >
                  <div className={`flex items-center justify-center w-11 h-11 rounded-xl border ${feature.color}`}>
                    <feature.icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-sidebar-foreground">{feature.title}</h3>
                    <p className="text-sm text-sidebar-foreground/60">{feature.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          <p className="text-sm text-sidebar-foreground/40">
            © 2026 Operations Portal
          </p>
        </div>
      </div>

      <div className="flex items-center justify-center flex-1 p-6 bg-gradient-to-br from-slate-50 via-white to-blue-50/50">
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.45 }}
          className="relative w-full max-w-md bg-white p-8 sm:p-10 rounded-3xl border border-slate-200/80 shadow-2xl shadow-slate-200/70 overflow-hidden"
        >
          <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500" />

          <div className="flex lg:hidden items-center justify-center gap-2.5 mb-6">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-md">
              <Container className="w-5 h-5" />
            </div>
            <span className="text-lg font-bold text-slate-900">Operations Portal</span>
          </div>

          <div className="mb-8 text-center">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Welcome back
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Sign in to access CYMS &amp; Cooling Warehouse
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div className="space-y-2">
              <Label>Username</Label>
              <div className="relative">
                <User className="absolute w-5 h-5 -translate-y-1/2 left-3 top-1/2 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Enter the username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      passwordRef.current?.focus();
                    }
                  }}
                  className="h-12 pl-11 bg-secondary/50 border-border focus:bg-background"
                />
              </div>
              {errors.username && (
                <p className="text-sm text-destructive">{errors.username}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label>Password</Label>
              <div className="relative">
                <Lock className="absolute w-5 h-5 -translate-y-1/2 left-3 top-1/2 text-muted-foreground" />
                <Input
                  ref={passwordRef}
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter the password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-12 pl-11 pr-11 bg-secondary/50 border-border focus:bg-background"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute -translate-y-1/2 right-3 top-1/2 text-muted-foreground"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              {errors.password && <p className="text-sm text-destructive">{errors.password}</p>}
            </div>
            <Button
              className="w-full h-12 rounded-xl text-base font-semibold group bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-lg shadow-blue-600/25 transition-all"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign In
                  <ArrowRight className="w-5 h-5 ml-2 transition-transform group-hover:translate-x-1" />
                </>
              )}
            </Button>
          </form>
        </motion.div>
      </div>
    </div>
  );
};

export default Auth;
