export const PERMISSIONS_CATALOG = [
  // CYMS
  { key: "cyms.dashboard", system: "cyms", label: "Dashboard", path: "/dashboard" },
  { key: "cyms.container_in", system: "cyms", label: "Container IN", path: "/container-in" },
  { key: "cyms.container_out", system: "cyms", label: "Container OUT", path: "/container-out" },
  { key: "cyms.containers", system: "cyms", label: "Container List", path: "/containers" },
  { key: "cyms.invoices", system: "cyms", label: "Invoices", path: "/invoices" },
  { key: "cyms.plugging", system: "cyms", label: "Plugging", path: "/plugging" },
  { key: "cyms.customers", system: "cyms", label: "Customers", path: "/customers" },
  { key: "cyms.reports", system: "cyms", label: "Reports", path: "/reports" },
  { key: "cyms.settings", system: "cyms", label: "Yard Settings", path: "/settings" },
  // Warehouse
  { key: "warehouse.dashboard", system: "warehouse", label: "Dashboard", path: "/warehouse/dashboard" },
  { key: "warehouse.in", system: "warehouse", label: "Cooling Store IN", path: "/warehouse/in" },
  { key: "warehouse.outbound", system: "warehouse", label: "Outbound (3 Paths)", path: "/warehouse/outbound" },
  { key: "warehouse.inventory", system: "warehouse", label: "Inventory", path: "/warehouse/inventory" },
  { key: "warehouse.gate_passes", system: "warehouse", label: "Gate Pass & Tokens", path: "/warehouse/gate-passes" },
  { key: "warehouse.customers", system: "warehouse", label: "Outside Customers", path: "/warehouse/customers" },
  { key: "warehouse.reports", system: "warehouse", label: "Reports", path: "/warehouse/reports" },
  { key: "warehouse.item_master", system: "warehouse", label: "Item Master", path: "/warehouse/item-master" },
  { key: "warehouse.slabs", system: "warehouse", label: "Slab Pricing", path: "/warehouse/slabs" },
  { key: "warehouse.settings", system: "warehouse", label: "Number Series & Config", path: "/warehouse/settings" },
];

export const hasPermission = (user, permKey) => {
  if (!user) return false;
  if (user.role === "superadmin") return true;
  if (!Array.isArray(user.permissions)) return true; // fallback for legacy cached user
  return user.permissions.includes(permKey);
};

export const getFirstPermittedPath = (user, system) => {
  if (!user) return "/";
  const list = PERMISSIONS_CATALOG.filter((p) => p.system === system);
  if (user.role === "superadmin" || !Array.isArray(user.permissions)) {
    return list[0]?.path || "/launcher";
  }
  const match = list.find((p) => user.permissions.includes(p.key));
  return match?.path || "/launcher";
};
