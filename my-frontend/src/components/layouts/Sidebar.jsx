import { useState } from "react";
import { NavLink } from "../NavLink";
import { cn } from "../../lib/utils";
import {
  LayoutDashboard,
  ArrowDownToLine,
  ArrowUpFromLine,
  List,
  FileText,
  Plug,
  Users,
  Settings,
  ChevronLeft,
  Container,
  LogOut,
  BarChart3,
} from "lucide-react";
import { Button } from "../ui/button";
import { useAuth } from "../../hooks/useAuth";

const navItems = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
  { title: "Container IN", url: "/container-in", icon: ArrowDownToLine },
  { title: "Container OUT", url: "/container-out", icon: ArrowUpFromLine },
  { title: "Container List", url: "/containers", icon: List },
  { title: "Invoices", url: "/invoices", icon: FileText },
  { title: "Plugging", url: "/plugging", icon: Plug },
  { title: "Customers", url: "/customers", icon: Users },
  { title: "Reports", url: "/reports", icon: BarChart3 },
  { title: "Settings", url: "/settings", icon: Settings },
];

export function Sidebar({ collapsed, onToggle, mobileOpen, setMobileOpen }) {
  const { signOut } = useAuth();

  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-40 h-screen bg-sidebar border-r border-sidebar-border transition-transform duration-300 ease-in-out lg:translate-x-0",
        mobileOpen ? "translate-x-0" : "-translate-x-full",
        collapsed ? "lg:w-16" : "lg:w-64",
        "w-64"
      )}
    >
      {/* Logo Section */}
      <div className="flex items-center h-16 px-4 border-b border-sidebar-border">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="flex items-center justify-center flex-shrink-0 w-8 h-8 rounded-lg bg-sidebar-primary">
            <Container className="w-5 h-5 text-sidebar-primary-foreground" />
          </div>
          {(!collapsed || mobileOpen) && (
            <div className="animate-fade-in">
              <h1 className="text-sm font-semibold truncate text-sidebar-foreground">
                Container Yard
              </h1>
              <p className="text-xs truncate text-sidebar-foreground/60">
                Management System
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex flex-col gap-1 p-3 mt-2">
        {navItems.map((item) => (
          <NavLink
            key={item.url}
            to={item.url}
            onClick={() => setMobileOpen && setMobileOpen(false)}
            className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground transition-all duration-200 group",
              (collapsed && !mobileOpen) && "justify-center px-0"
            )}
            activeClassName="bg-sidebar-accent text-sidebar-foreground font-medium"
          >
            <item.icon className="flex-shrink-0 w-5 h-5" />
            {(!collapsed || mobileOpen) && (
              <span className="text-sm truncate animate-fade-in">{item.title}</span>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Logout & Collapse */}
      <div className="absolute left-0 right-0 px-3 space-y-2 bottom-4">
        <Button
          variant="ghost"
          onClick={signOut}
          className={cn(
            "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sidebar-foreground/70 hover:bg-destructive/10 hover:text-destructive transition-all",
            (collapsed && !mobileOpen) && "justify-center px-0"
          )}
        >
          <LogOut className="flex-shrink-0 w-5 h-5" />
          {(!collapsed || mobileOpen) && <span className="text-sm">Logout</span>}
        </Button>

        <Button
          variant="ghost"
          size="icon"
          onClick={onToggle}
          className={cn(
            "w-full h-8 rounded-lg bg-sidebar-accent text-sidebar-foreground hover:bg-sidebar-primary hover:text-sidebar-primary-foreground transition-all hidden lg:flex items-center justify-center"
          )}
        >
          <ChevronLeft
            className={cn(
              "w-4 h-4 transition-transform duration-300",
              collapsed && "rotate-180"
            )}
          />
        </Button>
      </div>
    </aside>
  );
}