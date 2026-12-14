import React from "react";
import { Toaster } from "./components/ui/toaster";
import { Toaster as Sonner } from "./components/ui/sonner";
import { TooltipProvider } from "./components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { hasPermission } from "./lib/permissions";
import BrowserIdentity from "./components/BrowserIdentity";

import Index from "./pages/container-yard/Index";
import ContainerIn from "./pages/container-yard/ContainerIn";
import ContainerOut from "./pages/container-yard/ContainerOut";
import Invoices from "./pages/container-yard/Invoices";
import Plugging from "./pages/container-yard/Plugging";
import Customers from "./pages/container-yard/Customers";
import Settings from "./pages/container-yard/Settings";
import NotFound from "./pages/NotFound";
import Auth from "./pages/Auth";
import Reports from "./pages/container-yard/Report";
import SystemLauncher from "./pages/SystemLauncher";
import SuperadminSettings from "./pages/SuperadminSettings";
import WarehouseDashboard from "./pages/warehouse/WarehouseDashboard";
import WarehouseIn from "./pages/warehouse/WarehouseIn";
import WarehouseInventory from "./pages/warehouse/WarehouseInventory";
import WarehouseOutbound from "./pages/warehouse/WarehouseOutbound";
import WarehouseCustomers from "./pages/warehouse/WarehouseCustomers";
import WarehouseSlabs from "./pages/warehouse/WarehouseSlabs";
import WarehouseItemMaster from "./pages/warehouse/WarehouseItemMaster";
import WarehouseReports from "./pages/warehouse/WarehouseReports";
import WarehouseSettings from "./pages/warehouse/WarehouseSettings";
import VisualPrintDesigner from "./pages/warehouse/VisualPrintDesigner";

const queryClient = new QueryClient();

function PrivateRoute({ children, permission }) {
  const isLoggedIn = localStorage.getItem("token");
  if (!isLoggedIn) return <Navigate to="/" replace />;
  if (permission) {
    try {
      const user = JSON.parse(localStorage.getItem("user") || "null");
      if (!hasPermission(user, permission)) {
        return <Navigate to="/launcher" replace />;
      }
    } catch {
      return <Navigate to="/launcher" replace />;
    }
  }
  return children;
}

function SuperadminRoute({ children }) {
  const isLoggedIn = localStorage.getItem("token");
  if (!isLoggedIn) return <Navigate to="/" replace />;
  try {
    const user = JSON.parse(localStorage.getItem("user") || "null");
    if (user?.role !== "superadmin") {
      return <Navigate to="/launcher" replace />;
    }
  } catch {
    return <Navigate to="/launcher" replace />;
  }
  return children;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Sonner />

        <BrowserRouter>
          <BrowserIdentity />
          <Toaster />
          <Routes>

            <Route path="/" element={<Auth />} />

            <Route path="/dashboard" element={<PrivateRoute permission="cyms.dashboard"><Index /></PrivateRoute>} />
            <Route path="/container-in" element={<PrivateRoute permission="cyms.container_in"><ContainerIn /></PrivateRoute>} />
            <Route path="/container-out" element={<PrivateRoute permission="cyms.container_out"><ContainerOut /></PrivateRoute>} />
            <Route path="/invoices" element={<PrivateRoute permission="cyms.invoices"><Invoices /></PrivateRoute>} />
            <Route path="/plugging" element={<PrivateRoute permission="cyms.plugging"><Plugging /></PrivateRoute>} />
            <Route path="/customers" element={<PrivateRoute permission="cyms.customers"><Customers /></PrivateRoute>} />
            <Route path="/reports" element={<PrivateRoute permission="cyms.reports"><Reports /></PrivateRoute>} />
            <Route path="/settings" element={<PrivateRoute permission="cyms.settings"><Settings /></PrivateRoute>} />

            <Route
              path="/launcher"
              element={
                <PrivateRoute>
                  <SystemLauncher />
                </PrivateRoute>
              }
            />

            <Route
              path="/superadmin"
              element={
                <SuperadminRoute>
                  <SuperadminSettings />
                </SuperadminRoute>
              }
            />

            <Route path="/warehouse/dashboard" element={<PrivateRoute permission="warehouse.dashboard"><WarehouseDashboard /></PrivateRoute>} />
            <Route path="/warehouse/item-master" element={<PrivateRoute permission="warehouse.item_master"><WarehouseItemMaster /></PrivateRoute>} />
            <Route path="/warehouse/in" element={<PrivateRoute permission="warehouse.in"><WarehouseIn /></PrivateRoute>} />
            <Route path="/warehouse/inventory" element={<PrivateRoute permission="warehouse.inventory"><WarehouseInventory /></PrivateRoute>} />
            <Route path="/warehouse/outbound" element={<PrivateRoute permission="warehouse.outbound"><WarehouseOutbound /></PrivateRoute>} />
            <Route path="/warehouse/gate-passes" element={<Navigate to="/warehouse/outbound" replace />} />
            <Route path="/warehouse/customers" element={<PrivateRoute permission="warehouse.customers"><WarehouseCustomers /></PrivateRoute>} />
            <Route path="/warehouse/reports" element={<PrivateRoute permission="warehouse.reports"><WarehouseReports /></PrivateRoute>} />
            <Route path="/warehouse/slabs" element={<PrivateRoute permission="warehouse.slabs"><WarehouseSlabs /></PrivateRoute>} />
            <Route path="/warehouse/settings" element={<PrivateRoute permission="warehouse.settings"><WarehouseSettings /></PrivateRoute>} />
            <Route path="/warehouse/print-designer" element={<PrivateRoute permission="warehouse.settings"><VisualPrintDesigner /></PrivateRoute>} />

            <Route path="*" element={<NotFound />} />

          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
