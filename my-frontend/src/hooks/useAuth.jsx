// src/hooks/useAuth.js
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "../api/axios"

export const useAuth = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  // Load user from token on app start
  useEffect(() => {
    const loadUser = async () => {
      const token = localStorage.getItem("token");
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const res = await axios.get(`/auth/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        setUser(res.data); // { id, username, fullName }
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

  // Sign In with backend
  const signIn = async ({ username, password }) => {
    setError(null);
    try {
      const res = await axios.post(`/auth/login`, {
        username,
        password,
      });

      const { token } = res.data;
      localStorage.setItem("token", token);

      // Fetch user data
      const userRes = await axios.get(`/auth/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const loggedUser = userRes.data;
      localStorage.setItem("user", JSON.stringify(loggedUser));
      setUser(loggedUser);

      navigate("/dashboard"); // or wherever your dashboard is
      return true;
    } catch (err) {
      console.error("Login failed:", err);
      setError(
        err.response?.data?.message || "Invalid username or password"
      );
      return false;
    }
  };

  // Sign Up (optional - if you want to allow registration from frontend)
  const signUp = async ({ username, password, fullName }) => {
    setError(null);
    try {
      await axios.post(`/auth/register`, {
        username,
        password,
        fullName,
      });
      // After successful registration, auto-login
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

  // Sign Out
  const signOut = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setError(null);
    navigate("/"); // back to login page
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