const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/auth");
const { requirePermission, requireAnyPermission } = require("../middleware/requirePermission");
const warehouseController = require("../controllers/warehouseController");

router.use(authMiddleware);

router.get("/dashboard", requirePermission("warehouse.dashboard"), warehouseController.getDashboard);

router.get(
  "/customers",
  requireAnyPermission(["warehouse.customers", "warehouse.in", "warehouse.reports"]),
  warehouseController.getCustomers
);
router.post(
  "/customers",
  requireAnyPermission(["warehouse.customers", "warehouse.in"]),
  warehouseController.createCustomer
);
router.put("/customers/:id", requirePermission("warehouse.customers"), warehouseController.updateCustomer);
router.delete("/customers/:id", requirePermission("warehouse.customers"), warehouseController.deleteCustomer);

router.get(
  "/slab-plans",
  requireAnyPermission(["warehouse.slabs", "warehouse.outbound", "warehouse.inventory"]),
  warehouseController.getSlabPlans
);
router.post("/slab-plans", requirePermission("warehouse.slabs"), warehouseController.createSlabPlan);
router.put("/slab-plans/:id", requirePermission("warehouse.slabs"), warehouseController.updateSlabPlan);
router.delete("/slab-plans/:id", requirePermission("warehouse.slabs"), warehouseController.deleteSlabPlan);

router.get("/slabs", requirePermission("warehouse.slabs"), warehouseController.getSlabs);
router.post("/slabs", requirePermission("warehouse.slabs"), warehouseController.createSlab);
router.put("/slabs/:id", requirePermission("warehouse.slabs"), warehouseController.updateSlab);
router.delete("/slabs/:id", requirePermission("warehouse.slabs"), warehouseController.deleteSlab);
router.get(
  "/slabs/preview",
  requireAnyPermission(["warehouse.outbound", "warehouse.inventory", "warehouse.in"]),
  warehouseController.previewSlabCharge
);

router.get(
  "/item-master",
  requireAnyPermission(["warehouse.item_master", "warehouse.in", "warehouse.slabs"]),
  warehouseController.getItemMaster
);
router.post(
  "/item-master",
  requireAnyPermission(["warehouse.item_master", "warehouse.in"]),
  warehouseController.createItemMaster
);
router.put("/item-master/:id", requirePermission("warehouse.item_master"), warehouseController.updateItemMaster);
router.delete("/item-master/:id", requirePermission("warehouse.item_master"), warehouseController.deleteItemMaster);

router.get(
  "/items",
  requireAnyPermission(["warehouse.inventory", "warehouse.outbound"]),
  warehouseController.getItems
);
router.post("/items", requirePermission("warehouse.in"), warehouseController.createItem);
router.get("/incoming", requirePermission("warehouse.in"), warehouseController.getIncoming);
router.put("/items/:id", requirePermission("warehouse.inventory"), warehouseController.updateItem);
router.delete("/items/:id", requirePermission("warehouse.inventory"), warehouseController.deleteItem);

router.post("/outbound", requirePermission("warehouse.outbound"), warehouseController.processOutbound);
router.get("/outbound", requireAnyPermission(["warehouse.outbound", "warehouse.reports"]), warehouseController.getOutboundLogs);
router.patch("/outbound/:id/pay", requireAnyPermission(["warehouse.outbound", "warehouse.reports"]), warehouseController.markOutboundPaid);
router.put("/outbound/:id", requirePermission("warehouse.outbound"), warehouseController.updateOutbound);
router.delete("/outbound/:id", requirePermission("warehouse.outbound"), warehouseController.deleteOutbound);

router.get(
  "/rent-payments",
  requireAnyPermission(["warehouse.inventory", "warehouse.outbound", "warehouse.customers", "warehouse.reports"]),
  warehouseController.getRentPayments
);
router.post(
  "/rent-payments",
  requireAnyPermission(["warehouse.inventory", "warehouse.outbound", "warehouse.customers"]),
  warehouseController.createRentPayment
);
router.delete(
  "/rent-payments/:id",
  requireAnyPermission(["warehouse.inventory", "warehouse.outbound"]),
  warehouseController.deleteRentPayment
);

router.get("/gate-passes", requirePermission("warehouse.gate_passes"), warehouseController.getGatePasses);
router.patch("/gate-passes/:id/verify", requirePermission("warehouse.gate_passes"), warehouseController.verifyGatePass);
router.patch("/gate-passes/:id/cancel", requirePermission("warehouse.gate_passes"), warehouseController.cancelGatePass);

router.get("/reports", requirePermission("warehouse.reports"), warehouseController.getReport);

router.get(
  "/number-series",
  requireAnyPermission(["warehouse.settings", "warehouse.in", "warehouse.outbound"]),
  warehouseController.getNumberSeries
);
router.put("/number-series/:key", requirePermission("warehouse.settings"), warehouseController.updateNumberSeries);

router.get(
  "/company-settings",
  requireAnyPermission(["warehouse.settings", "warehouse.in", "warehouse.outbound", "warehouse.gate_passes", "warehouse.reports"]),
  warehouseController.getCompanySettings
);
router.put("/company-settings", requirePermission("warehouse.settings"), warehouseController.saveCompanySettings);

router.get(
  "/print-templates",
  requireAnyPermission(["warehouse.settings", "warehouse.in", "warehouse.outbound", "warehouse.gate_passes", "warehouse.reports"]),
  warehouseController.getPrintTemplates
);
router.post("/print-templates", requirePermission("warehouse.settings"), warehouseController.createPrintTemplate);
router.put("/print-templates/:key", requirePermission("warehouse.settings"), warehouseController.updatePrintTemplate);
router.patch("/print-templates/:key/default", requirePermission("warehouse.settings"), warehouseController.setDefaultPrintTemplate);
router.patch("/print-templates/:key/auto-prompt", requirePermission("warehouse.settings"), warehouseController.setPrintTemplateAutoPrompt);
router.delete("/print-templates/:key", requirePermission("warehouse.settings"), warehouseController.deletePrintTemplate);

router.get(
  "/units",
  requireAnyPermission(["warehouse.settings", "warehouse.in", "warehouse.item_master", "warehouse.inventory"]),
  warehouseController.getUnits
);
router.post(
  "/units",
  requireAnyPermission(["warehouse.settings", "warehouse.in", "warehouse.item_master"]),
  warehouseController.createUnit
);
router.delete(
  "/units/:id",
  requireAnyPermission(["warehouse.settings", "warehouse.item_master"]),
  warehouseController.deleteUnit
);

router.get(
  "/rooms",
  requireAnyPermission(["warehouse.settings", "warehouse.in", "warehouse.inventory"]),
  warehouseController.getRooms
);
router.post(
  "/rooms",
  requireAnyPermission(["warehouse.settings", "warehouse.in"]),
  warehouseController.createRoom
);
router.delete(
  "/rooms/:id",
  requirePermission("warehouse.settings"),
  warehouseController.deleteRoom
);

router.get(
  "/categories",
  requireAnyPermission(["warehouse.settings", "warehouse.in", "warehouse.item_master", "warehouse.inventory", "warehouse.slabs"]),
  warehouseController.getCategories
);
router.post(
  "/categories",
  requireAnyPermission(["warehouse.settings", "warehouse.in", "warehouse.item_master"]),
  warehouseController.createCategory
);
router.delete(
  "/categories/:id",
  requireAnyPermission(["warehouse.settings", "warehouse.item_master"]),
  warehouseController.deleteCategory
);

module.exports = router;
