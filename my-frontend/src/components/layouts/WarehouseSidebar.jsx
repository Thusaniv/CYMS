import { useNavigate } from "react-router-dom";
import { NavLink } from "../NavLink";
import { cn } from "../../lib/utils";
import {
  LayoutDashboard,
  ArrowDownToLine,
  ArrowUpFromLine,
  Boxes,
  TicketCheck,
  Users,
  Layers,
  Snowflake,
  LogOut,
  LayoutGrid,
  ChevronLeft,
  Package,
  BarChart3,
  Settings,
} from "lucide-react";
import { Button } from "../ui/button";
import { useAuth, getAvailableSystems } from "../../hooks/useAuth";
import { hasPermission } from "../../lib/permissions";

const navItems = [
  { title: "Dashboard", url: "/warehouse/dashboard", icon: LayoutDashboard, permission: "warehouse.dashboard" },
  { title: "Cooling Store IN", url: "/warehouse/in", icon: ArrowDownToLine, permission: "warehouse.in" },
  { title: "Outbound (3 Paths)", url: "/warehouse/outbound", icon: ArrowUpFromLine, permission: "warehouse.outbound" },
  { title: "Inventory", url: "/warehouse/inventory", icon: Boxes, permission: "warehouse.inventory" },
  { title: "Gate Pass & Tokens", url: "/warehouse/gate-passes", icon: TicketCheck, permission: "warehouse.gate_passes" },
  { title: "Outside Customers", url: "/warehouse/customers", icon: Users, permission: "warehouse.customers" },
  { title: "Reports", url: "/warehouse/reports", icon: BarChart3, permission: "warehouse.reports" },
  { title: "Item Master", url: "/warehouse/item-master", icon: Package, permission: "warehouse.item_master" },
  { title: "Slab Pricing", url: "/warehouse/slabs", icon: Layers, permission: "warehouse.slabs" },
  { title: "Settings & Print", url: "/warehouse/settings", icon: Settings, permission: "warehouse.settings" },
];

export function WarehouseSidebar({ collapsed, onToggle, mobileOpen, setMobileOpen }) {
  const { signOut, user } = useAuth();
  const navigate = useNavigate();
  const avail = getAvailableSystems(user);
  const canSwitch = (avail.cyms && avail.warehouse) || user?.role === "superadmin";

  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-40 h-screen bg-sidebar border-r border-sidebar-border transition-transform duration-300 ease-in-out lg:translate-x-0",
        mobileOpen ? "translate-x-0" : "-translate-x-full",
        collapsed ? "lg:w-16" : "lg:w-64",
        "w-64"
      )}
    >
      <div className="flex items-center h-16 px-4 border-b border-sidebar-border">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="flex items-center justify-center flex-shrink-0 w-8 h-8 rounded-lg bg-cyan-600 text-white">
            <Snowflake className="w-5 h-5" />
          </div>
          {(!collapsed || mobileOpen) && (
            <div>
              <h1 className="text-sm font-semibold truncate text-sidebar-foreground">
                Cooling Warehouse
              </h1>
              <p className="text-xs truncate text-sidebar-foreground/60">
                Warehouse Management
              </p>
            </div>
          )}
        </div>
      </div>

      <nav className="flex flex-col gap-1 p-3 mt-2">
        {navItems
          .filter((item) => hasPermission(user, item.permission))
          .map((item) => (
          <NavLink
            key={item.url}
            to={item.url}
            onClick={() => setMobileOpen && setMobileOpen(false)}
            className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground transition-all duration-200",
              collapsed && !mobileOpen && "justify-center px-0"
            )}
            activeClassName="bg-sidebar-accent text-sidebar-foreground font-medium"
          >
            <item.icon className="flex-shrink-0 w-5 h-5" />
            {(!collapsed || mobileOpen) && (
              <span className="text-sm truncate">{item.title}</span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="absolute left-0 right-0 px-3 space-y-2 bottom-4">
        {canSwitch && (
          <Button
            variant="ghost"
            onClick={() => navigate("/launcher")}
            className={cn(
              "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground transition-all",
              collapsed && !mobileOpen && "justify-center px-0"
            )}
          >
            <LayoutGrid className="flex-shrink-0 w-5 h-5" />
            {(!collapsed || mobileOpen) && <span className="text-sm">Switch System</span>}
          </Button>
        )}

        <Button
          variant="ghost"
          onClick={signOut}
          className={cn(
            "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sidebar-foreground/70 hover:bg-destructive/10 hover:text-destructive transition-all",
            collapsed && !mobileOpen && "justify-center px-0"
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
            "hidden lg:flex w-full justify-center text-sidebar-foreground/60 hover:text-sidebar-foreground",
            collapsed && "rotate-180"
          )}
        >
          <ChevronLeft className="w-4 h-4" />
        </Button>
      </div>
    </aside>
  );
}
