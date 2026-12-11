import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "../api/axios"
import { getFirstPermittedPath } from "../lib/permissions";

export const getAvailableSystems = (user) => {
  if (!user) return { cyms: false, warehouse: false };
  const cfg = user.systemConfig || { cymsEnabled: true, warehouseEnabled: true };
  const allowed = user.allowed_systems || "both";
  return {
    cyms: cfg.cymsEnabled && (allowed === "both" || allowed === "cyms"),
    warehouse: cfg.warehouseEnabled && (allowed === "both" || allowed === "warehouse"),
  };
};

export const useAuth = () => {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(() => !localStorage.getItem("user"));
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const loadUser = async () => {
      const token = localStorage.getItem("token");
      if (!token) {
        setLoading(false);
        return;
      }

      if (localStorage.getItem("user")) {
        setLoading(false);
        return;
      }

      try {
        const res = await axios.get(`/auth/me`);
        setUser(res.data);
        localStorage.setItem("user", JSON.stringify(res.data));
      } catch (err) {
        console.error("Invalid token or server error", err);
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    loadUser();
  }, []);

  const signIn = async ({ username, password }) => {
    setError(null);
    try {
      const res = await axios.post(`/auth/login`, {
        username,
        password,
      });

      const { token, user: loginUser } = res.data;
      localStorage.setItem("token", token);

      let loggedUser = loginUser;
      if (!loggedUser) {
        const userRes = await axios.get(`/auth/me`);
        loggedUser = userRes.data;
      }

      localStorage.setItem("user", JSON.stringify(loggedUser));
      setUser(loggedUser);

      const available = getAvailableSystems(loggedUser);
      if (available.cyms && available.warehouse) {
        navigate("/launcher");
      } else if (available.warehouse) {
        navigate(getFirstPermittedPath(loggedUser, "warehouse"));
      } else if (available.cyms) {
        navigate(getFirstPermittedPath(loggedUser, "cyms"));
      } else {
        navigate("/launcher");
      }
      return true;
    } catch (err) {
      console.error("Login failed:", err);
      setError(
        err.response?.data?.message || "Invalid username or password"
      );
      return false;
    }
  };

  const signUp = async ({ username, password, fullName }) => {
    setError(null);
    try {
      await axios.post(`/auth/register`, {
        username,
        password,
        fullName,
      });
      const success = await signIn({ username, password });
      return success;
    } catch (err) {
      console.error("Registration failed:", err);
      setError(
        err.response?.data?.message || "Registration failed. Try again."
      );
      return false;
    }
  };

  const signOut = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setError(null);
    navigate("/"); 
  };

  return {
    user,
    loading,
    error,
    signIn,
    signUp,
    signOut,
  };
};