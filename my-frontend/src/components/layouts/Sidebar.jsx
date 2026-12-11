import { SidebarShell } from "./SidebarShell";
import {
  LayoutDashboard,
  ArrowDownToLine,
  ArrowUpFromLine,
  List,
  FileText,
  Plug,
  Users,
  Settings,
  Container,
  BarChart3,
} from "lucide-react";

const navItems = [
  {
    title: "Dashboard",
    url: "/dashboard",
    icon: LayoutDashboard,
    permission: "cyms.dashboard",
  },
  {
    title: "Container IN",
    url: "/container-in",
    icon: ArrowDownToLine,
    permission: "cyms.container_in",
  },
  {
    title: "Container OUT",
    url: "/container-out",
    icon: ArrowUpFromLine,
    permission: "cyms.container_out",
  },
  {
    title: "Container List",
    url: "/containers",
    icon: List,
    permission: "cyms.containers",
  },
  {
    title: "Invoices",
    url: "/invoices",
    icon: FileText,
    permission: "cyms.invoices",
  },
  {
    title: "Plugging",
    url: "/plugging",
    icon: Plug,
    permission: "cyms.plugging",
  },
  {
    title: "Customers",
    url: "/customers",
    icon: Users,
    permission: "cyms.customers",
  },
  {
    title: "Reports",
    url: "/reports",
    icon: BarChart3,
    permission: "cyms.reports",
  },
  {
    title: "Settings",
    url: "/settings",
    icon: Settings,
    permission: "cyms.settings",
  },
];

export function Sidebar(props) {
  return (
    <SidebarShell
      {...props}
      navItems={navItems}
      title="Container Yard"
      subtitle="Management System"
      icon={Container}
    />
  );
}
