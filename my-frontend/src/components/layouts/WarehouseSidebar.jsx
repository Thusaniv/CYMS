import { SidebarShell } from "./SidebarShell";
import {
  LayoutDashboard,
  ArrowDownToLine,
  ArrowUpFromLine,
  Boxes,
  Users,
  Layers,
  Snowflake,
  Package,
  BarChart3,
  Settings,
} from "lucide-react";

const navItems = [
  { title: "Dashboard", url: "/warehouse/dashboard", icon: LayoutDashboard, permission: "warehouse.dashboard" },
  { title: "Cooling Store IN", url: "/warehouse/in", icon: ArrowDownToLine, permission: "warehouse.in" },
  { title: "Outbound (3 Paths)", url: "/warehouse/outbound", icon: ArrowUpFromLine, permission: "warehouse.outbound" },
  { title: "Inventory", url: "/warehouse/inventory", icon: Boxes, permission: "warehouse.inventory" },
  { title: "Outside Customers", url: "/warehouse/customers", icon: Users, permission: "warehouse.customers" },
  { title: "Reports", url: "/warehouse/reports", icon: BarChart3, permission: "warehouse.reports" },
  { title: "Item Master", url: "/warehouse/item-master", icon: Package, permission: "warehouse.item_master" },
  { title: "Slab Pricing", url: "/warehouse/slabs", icon: Layers, permission: "warehouse.slabs" },
  { title: "Settings & Print", url: "/warehouse/settings", icon: Settings, permission: "warehouse.settings" },
];

export function WarehouseSidebar(props) {
  return <SidebarShell {...props} navItems={navItems} title="Cooling Warehouse" subtitle="Warehouse Management" icon={Snowflake} />;
}
