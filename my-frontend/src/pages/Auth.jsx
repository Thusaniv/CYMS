import { useState } from "react";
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
  const { toast } = useToast();


  // SIMPLE VALIDATION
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

    // Use custom useAuth signIn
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
    { icon: Box, title: "Track Containers", desc: "Real-time IN/OUT tracking" },
    { icon: Truck, title: "Vehicle Management", desc: "Log all vehicle movements" },
    { icon: BarChart3, title: "Analytics", desc: "Comprehensive reports" },
  ];

  return (
    <div className="flex min-h-screen">
      {/* LEFT PANEL */}
      <div className="relative hidden overflow-hidden lg:flex lg:w-1/2 bg-sidebar">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute rounded-full top-20 left-20 w-72 h-72 bg-sidebar-primary blur-3xl animate-pulse" />
          <div className="absolute delay-1000 rounded-full bottom-20 right-20 w-96 h-96 bg-accent blur-3xl animate-pulse" />
        </div>

        <div className="absolute inset-0 opacity-5">
          <div
            className="w-full h-full"
            style={{
              backgroundImage: `linear-gradient(hsl(var(--sidebar-foreground)) 1px, transparent 1px),
              linear-gradient(90deg, hsl(var(--sidebar-foreground)) 1px, transparent 1px)`,
              backgroundSize: "60px 60px",
            }}
          />
        </div>

        <div className="relative z-10 flex flex-col justify-between w-full p-12">
          {/* LOGO */}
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
              <h1 className="text-2xl font-bold text-sidebar-foreground">Container Yard</h1>
              <p className="text-sm text-sidebar-foreground/60">Management System</p>
            </div>
          </motion.div>

          {/* CONTENT */}
          <div className="space-y-8">
            <h2 className="text-4xl font-bold leading-tight text-sidebar-foreground">
              Streamline Your <br />
              <span className="text-sidebar-primary">Container Operations</span>
            </h2>

            <div className="grid gap-4">
              {features.map((feature, index) => (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.4, delay: 0.5 + index * 0.1 }}
                  className="flex items-center gap-4 p-4 border rounded-xl bg-sidebar-accent/50 backdrop-blur border-sidebar-border/50"
                >
                  <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-sidebar-primary/20">
                    <feature.icon className="w-5 h-5 text-sidebar-primary" />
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
            © 2024 Container Yard Management System
          </p>
        </div>
      </div>

      {/* RIGHT PANEL */}
      <div className="flex items-center justify-center flex-1 p-6 bg-background">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md"
        >
          <div className="mb-8 text-center">
            <h2 className="text-2xl font-bold text-foreground">
              Welcome back
            </h2>
            <p className="mt-2 text-muted-foreground">
              Sign in to manage your container yard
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
            <div className="p-4 space-y-1 text-sm rounded-lg bg-muted/50">
              <p>
                <span className="text-muted-foreground">Username:</span>{" "}
                Admin
              </p>
              <p>
                <span className="text-muted-foreground">Password:</span>{" "}
                Admin
              </p>
            </div>


            <Button className="w-full h-12 text-base font-semibold group" disabled={loading}>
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
