import React from "react";
import { Toaster } from "./components/ui/toaster";
import { Toaster as Sonner } from "./components/ui/sonner";
import { TooltipProvider } from "./components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Index from "./pages/Index";
import ContainerIn from "./pages/ContainerIn";
import ContainerOut from "./pages/ContainerOut";
import ContainerList from "./pages/ContainerList";
import Invoices from "./pages/Invoices";
import Plugging from "./pages/Plugging";
import Customers from "./pages/Customers";
import Settings from "./pages/Settings";
import NotFound from "./pages/NotFound";
import Auth from "./pages/Auth";
import Reports from "./pages/Report";

const queryClient = new QueryClient();

// 🛡 Simple Private Route to protect pages
function PrivateRoute({ children }) {
  const isLoggedIn = localStorage.getItem("token");
  return isLoggedIn ? children : <Navigate to="/" replace />;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />

        <BrowserRouter>
          <Routes>

            {/* LOGIN PAGE */}
            <Route path="/" element={<Auth />} />

            {/* PROTECTED ROUTES */}
            <Route
              path="/dashboard"
              element={
                <PrivateRoute>
                  <Index />
                </PrivateRoute>
              }
            />

            <Route
              path="/container-in"
              element={
                <PrivateRoute>
                  <ContainerIn />
                </PrivateRoute>
              }
            />

            <Route
              path="/container-out"
              element={
                <PrivateRoute>
                  <ContainerOut />
                </PrivateRoute>
              }
            />

            <Route
              path="/containers"
              element={
                <PrivateRoute>
                  <ContainerList />
                </PrivateRoute>
              }
            />

            <Route
              path="/invoices"
              element={
                <PrivateRoute>
                  <Invoices />
                </PrivateRoute>
              }
            />

            <Route
              path="/plugging"
              element={
                <PrivateRoute>
                  <Plugging />
                </PrivateRoute>
              }
            />

            <Route
              path="/customers"
              element={
                <PrivateRoute>
                  <Customers />
                </PrivateRoute>
              }
            />
            <Route
              path="/reports"
              element={
                <PrivateRoute>
                  <Reports />
                </PrivateRoute>
              }
            />

            <Route
              path="/settings"
              element={
                <PrivateRoute>
                  <Settings />
                </PrivateRoute>
              }
            />

            {/* 404 */}
            <Route path="*" element={<NotFound />} />

          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
