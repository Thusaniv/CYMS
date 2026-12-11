const ALL_PERMISSIONS = [
  // CYMS
  { key: "cyms.dashboard", system: "cyms", label: "Dashboard" },
  { key: "cyms.container_in", system: "cyms", label: "Container IN" },
  { key: "cyms.container_out", system: "cyms", label: "Container OUT" },
  { key: "cyms.containers", system: "cyms", label: "Container List" },
  { key: "cyms.invoices", system: "cyms", label: "Invoices" },
  { key: "cyms.plugging", system: "cyms", label: "Plugging" },
  { key: "cyms.customers", system: "cyms", label: "Customers" },
  { key: "cyms.reports", system: "cyms", label: "Reports" },
  { key: "cyms.settings", system: "cyms", label: "Yard Settings" },
  // Warehouse (Cooling Store)
  { key: "warehouse.dashboard", system: "warehouse", label: "Dashboard" },
  { key: "warehouse.item_master", system: "warehouse", label: "Item Master" },
  { key: "warehouse.in", system: "warehouse", label: "Cooling Store IN" },
  { key: "warehouse.inventory", system: "warehouse", label: "Inventory" },
  { key: "warehouse.outbound", system: "warehouse", label: "Outbound (3 Paths)" },
  { key: "warehouse.gate_passes", system: "warehouse", label: "Gate Pass & Tokens" },
  { key: "warehouse.customers", system: "warehouse", label: "Outside Customers" },
  { key: "warehouse.reports", system: "warehouse", label: "Reports" },
  { key: "warehouse.slabs", system: "warehouse", label: "Slab Pricing" },
  { key: "warehouse.settings", system: "warehouse", label: "Number Series & Config" },
];

const getDefaultPermissionsForSystem = (allowedSystems) => {
  if (allowedSystems === "cyms") {
    return ALL_PERMISSIONS.filter((p) => p.system === "cyms").map((p) => p.key);
  }
  if (allowedSystems === "warehouse") {
    return ALL_PERMISSIONS.filter((p) => p.system === "warehouse").map((p) => p.key);
  }
  return ALL_PERMISSIONS.map((p) => p.key);
};

module.exports = { ALL_PERMISSIONS, getDefaultPermissionsForSystem };
