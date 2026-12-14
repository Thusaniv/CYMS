const Warehouse = require("../models/Warehouse");
const AuditLog = require("../models/AuditLog");
const NumberSeries = require("../models/NumberSeries");
const PrintConfig = require("../models/PrintConfig");
const WarehouseUnit = require("../models/WarehouseUnit");
const WarehouseRoom = require("../models/WarehouseRoom");
const WarehouseCategory = require("../models/WarehouseCategory");

exports.getDashboard = async (req, res) => {
  try {
    const stats = await Warehouse.getDashboardStats();
    res.json(stats);
  } catch (err) {
    console.error("WAREHOUSE DASHBOARD ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.getCustomers = async (req, res) => {
  try {
    const customers = await Warehouse.getCustomers();
    res.json(customers);
  } catch (err) {
    console.error("GET WH CUSTOMERS ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.createCustomer = async (req, res) => {
  try {
    const { name } = req.body;
    if (!name) return res.status(400).json({ message: "Customer name is required" });
    const id = await Warehouse.createCustomer(req.body);
    res.status(201).json({ id, message: "Customer created" });
  } catch (err) {
    console.error("CREATE WH CUSTOMER ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.updateCustomer = async (req, res) => {
  try {
    const ok = await Warehouse.updateCustomer(req.params.id, req.body);
    if (!ok) return res.status(404).json({ message: "Customer not found" });
    res.json({ message: "Customer updated" });
  } catch (err) {
    console.error("UPDATE WH CUSTOMER ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.deleteCustomer = async (req, res) => {
  try {
    const ok = await Warehouse.deleteCustomer(req.params.id);
    if (!ok) return res.status(404).json({ message: "Customer not found" });
    res.json({ message: "Customer deleted" });
  } catch (err) {
    console.error("DELETE WH CUSTOMER ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.getSlabs = async (req, res) => {
  try {
    const slabs = await Warehouse.getSlabs();
    res.json(slabs);
  } catch (err) {
    console.error("GET SLABS ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.createSlab = async (req, res) => {
  try {
    const id = await Warehouse.createSlab(req.body);
    res.status(201).json({ id, message: "Slab created" });
  } catch (err) {
    console.error("CREATE SLAB ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.updateSlab = async (req, res) => {
  try {
    const ok = await Warehouse.updateSlab(req.params.id, req.body);
    if (!ok) return res.status(404).json({ message: "Slab not found" });
    res.json({ message: "Slab updated" });
  } catch (err) {
    console.error("UPDATE SLAB ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.deleteSlab = async (req, res) => {
  try {
    const ok = await Warehouse.deleteSlab(req.params.id);
    if (!ok) return res.status(404).json({ message: "Slab not found" });
    res.json({ message: "Slab deleted" });
  } catch (err) {
    console.error("DELETE SLAB ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.getSlabPlans = async (req, res) => {
  try {
    const plans = await Warehouse.getSlabPlans();
    res.json(plans);
  } catch (err) {
    console.error("GET SLAB PLANS ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.createSlabPlan = async (req, res) => {
  try {
    const id = await Warehouse.createSlabPlan(req.body);
    await AuditLog.log(req, "warehouse", "CREATE_SLAB_PLAN", `Created slab plan ${req.body.plan_name}`);
    res.status(201).json({ id, message: "Slab plan created" });
  } catch (err) {
    console.error("CREATE SLAB PLAN ERROR:", err);
    res.status(400).json({ message: err.message || "Server error" });
  }
};

exports.updateSlabPlan = async (req, res) => {
  try {
    const ok = await Warehouse.updateSlabPlan(req.params.id, req.body);
    if (!ok) return res.status(404).json({ message: "Slab plan not found" });
    await AuditLog.log(req, "warehouse", "UPDATE_SLAB_PLAN", `Updated slab plan #${req.params.id}`);
    res.json({ message: "Slab plan updated" });
  } catch (err) {
    console.error("UPDATE SLAB PLAN ERROR:", err);
    res.status(400).json({ message: err.message || "Server error" });
  }
};

exports.deleteSlabPlan = async (req, res) => {
  try {
    const ok = await Warehouse.deleteSlabPlan(req.params.id);
    if (!ok) return res.status(404).json({ message: "Slab plan not found" });
    await AuditLog.log(req, "warehouse", "DELETE_SLAB_PLAN", `Deleted slab plan #${req.params.id}`);
    res.json({ message: "Slab plan deleted" });
  } catch (err) {
    console.error("DELETE SLAB PLAN ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.previewSlabCharge = async (req, res) => {
  try {
    const { inDate, outDate, quantity, item_name, item_category, plan_id } = req.query;
    if (!inDate || !outDate) {
      return res.status(400).json({ message: "inDate and outDate are required" });
    }
    const calc = await Warehouse.calculateSlabCharge(
      inDate,
      outDate,
      quantity || 1,
      item_name || null,
      plan_id || null,
      item_category || null
    );
    res.json(calc);
  } catch (err) {
    console.error("PREVIEW SLAB ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.getItemMaster = async (req, res) => {
  try {
    const items = await Warehouse.getItemMaster();
    res.json(items);
  } catch (err) {
    console.error("GET ITEM MASTER ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.createItemMaster = async (req, res) => {
  try {
    if (!req.body.item_name) {
      return res.status(400).json({ message: "Item name is required" });
    }
    const result = await Warehouse.createItemMaster(req.body);
    res.status(201).json(result);
  } catch (err) {
    console.error("CREATE ITEM MASTER ERROR:", err);
    res.status(400).json({ message: err.message || "Failed to create item master" });
  }
};

exports.updateItemMaster = async (req, res) => {
  try {
    const ok = await Warehouse.updateItemMaster(req.params.id, req.body);
    if (!ok) return res.status(404).json({ message: "Item not found" });
    res.json({ message: "Item master updated" });
  } catch (err) {
    console.error("UPDATE ITEM MASTER ERROR:", err);
    res.status(400).json({ message: err.message || "Failed to update item master" });
  }
};

exports.deleteItemMaster = async (req, res) => {
  try {
    const ok = await Warehouse.deleteItemMaster(req.params.id);
    if (!ok) return res.status(404).json({ message: "Item not found" });
    res.json({ message: "Item master deleted" });
  } catch (err) {
    console.error("DELETE ITEM MASTER ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.getItems = async (req, res) => {
  try {
    const items = await Warehouse.getItems(req.query);
    res.json(items);
  } catch (err) {
    console.error("GET ITEMS ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.getIncoming = async (req, res) => {
  try {
    res.json(await Warehouse.getIncoming());
  } catch (err) {
    console.error("GET INCOMING ERROR:", err);
    res.status(500).json({ message: "Failed to load incoming stock" });
  }
};

exports.createItem = async (req, res) => {
  try {
    if (!req.body.item_name || !req.body.in_date) {
      return res.status(400).json({ message: "Item name and IN date are required" });
    }
    const result = await Warehouse.createItem(req.body);
    await AuditLog.log(
      req,
      "warehouse",
      "COOLING_IN",
      `Batch ${result.batch_code} (${req.body.item_name}, qty: ${req.body.quantity} ${req.body.unit || "boxes"}, owner: ${req.body.owner_type || "internal"})`
    );
    res.status(201).json(result);
  } catch (err) {
    console.error("CREATE ITEM ERROR:", err);
    res.status(500).json({ message: err.message || "Server error" });
  }
};

exports.updateItem = async (req, res) => {
  try {
    const ok = await Warehouse.updateItem(req.params.id, req.body);
    if (!ok) return res.status(404).json({ message: "Item not found" });
    res.json({ message: "Item updated" });
  } catch (err) {
    console.error("UPDATE ITEM ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.deleteItem = async (req, res) => {
  try {
    const ok = await Warehouse.deleteItem(req.params.id);
    if (!ok) return res.status(404).json({ message: "Item not found" });
    res.json({ message: "Item deleted" });
  } catch (err) {
    console.error("DELETE ITEM ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.processOutbound = async (req, res) => {
  try {
    const result = await Warehouse.processOutbound(req.body);
    await AuditLog.log(
      req,
      "warehouse",
      `OUTBOUND_${String(req.body.outbound_path || "").toUpperCase()}`,
      `Item #${req.body.item_id}, qty: ${req.body.quantity_out}, pass: ${result.passNo || "N/A"}, charge: Rs.${result.totalCharge || 0}`
    );
    res.status(201).json(result);
  } catch (err) {
    console.error("OUTBOUND ERROR:", err);
    res.status(400).json({ message: err.message || "Outbound failed" });
  }
};

exports.markOutboundPaid = async (req, res) => {
  try {
    const ok = await Warehouse.markOutboundPaid(req.params.id, req.body?.payment_method);
    if (!ok) return res.status(404).json({ message: "Outbound log not found" });
    await AuditLog.log(req, "warehouse", "MARK_OUTBOUND_PAID", `Outbound log #${req.params.id} marked Paid`);
    res.json({ message: "Payment marked as paid" });
  } catch (err) {
    console.error("MARK OUTBOUND PAID ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.getOutboundLogs = async (req, res) => {
  try {
    const logs = await Warehouse.getOutboundLogs();
    res.json(logs);
  } catch (err) {
    console.error("GET OUTBOUND LOGS ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.updateOutbound = async (req, res) => {
  try {
    const ok = await Warehouse.updateOutbound(req.params.id, req.body);
    if (!ok) return res.status(404).json({ message: "Outbound log not found" });
    await AuditLog.log(req, "warehouse", "UPDATE_OUTBOUND", `Updated outbound log #${req.params.id}`);
    res.json({ message: "Outbound record updated" });
  } catch (err) {
    console.error("UPDATE OUTBOUND ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.deleteOutbound = async (req, res) => {
  try {
    const ok = await Warehouse.deleteOutbound(req.params.id);
    if (!ok) return res.status(404).json({ message: "Outbound log not found" });
    await AuditLog.log(req, "warehouse", "DELETE_OUTBOUND", `Deleted outbound log #${req.params.id} and restored stock`);
    res.json({ message: "Outbound record deleted and stock restored" });
  } catch (err) {
    console.error("DELETE OUTBOUND ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.getRentPayments = async (req, res) => {
  try {
    const rows = await Warehouse.getRentPayments(req.query.item_id || null);
    res.json(rows);
  } catch (err) {
    console.error("GET RENT PAYMENTS ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.createRentPayment = async (req, res) => {
  try {
    const payment = await Warehouse.createRentPayment(req.body);
    await AuditLog.log(
      req,
      "warehouse",
      "CREATE_RENT_PAYMENT",
      `Rent payment ${payment.receipt_no} for ${payment.batch_code}: Rs.${payment.amount} (${payment.payment_method})`
    );
    res.status(201).json(payment);
  } catch (err) {
    console.error("CREATE RENT PAYMENT ERROR:", err);
    res.status(400).json({ message: err.message || "Failed to record rent payment" });
  }
};

exports.deleteRentPayment = async (req, res) => {
  try {
    const ok = await Warehouse.deleteRentPayment(req.params.id);
    if (!ok) return res.status(404).json({ message: "Rent payment not found" });
    await AuditLog.log(req, "warehouse", "DELETE_RENT_PAYMENT", `Deleted rent payment #${req.params.id}`);
    res.json({ message: "Rent payment deleted" });
  } catch (err) {
    console.error("DELETE RENT PAYMENT ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.getGatePasses = async (req, res) => {
  try {
    const passes = await Warehouse.getGatePasses();
    res.json(passes);
  } catch (err) {
    console.error("GET GATE PASSES ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.verifyGatePass = async (req, res) => {
  try {
    const ok = await Warehouse.verifyGatePass(req.params.id);
    if (!ok) return res.status(400).json({ message: "Gate pass not active or not found" });
    await AuditLog.log(req, "warehouse", "GATE_PASS_VERIFIED", `Gate pass #${req.params.id} verified/exited`);
    res.json({ message: "Gate pass verified and marked as used" });
  } catch (err) {
    console.error("VERIFY GATE PASS ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.cancelGatePass = async (req, res) => {
  try {
    const ok = await Warehouse.cancelGatePass(req.params.id);
    if (!ok) return res.status(400).json({ message: "Gate pass not active or not found" });
    await AuditLog.log(req, "warehouse", "GATE_PASS_CANCELLED", `Gate pass #${req.params.id} cancelled`);
    res.json({ message: "Gate pass cancelled" });
  } catch (err) {
    console.error("CANCEL GATE PASS ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.getReport = async (req, res) => {
  try {
    const report = await Warehouse.getReport(req.query);
    res.json(report);
  } catch (err) {
    console.error("GET WAREHOUSE REPORT ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.getNumberSeries = async (req, res) => {
  try {
    const list = await NumberSeries.getAll();
    res.json(list);
  } catch (err) {
    console.error("GET NUMBER SERIES ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.updateNumberSeries = async (req, res) => {
  try {
    const ok = await NumberSeries.update(req.params.key, req.body);
    if (!ok) return res.status(404).json({ message: "Number series not found" });
    await AuditLog.log(
      req,
      "warehouse",
      "UPDATE_NUMBER_SERIES",
      `Updated ${req.params.key}: mode=${req.body.mode}, prefix=${req.body.prefix}, suffix=${req.body.suffix}, reset=${req.body.reset_type}`
    );
    res.json({ message: "Number series updated" });
  } catch (err) {
    console.error("UPDATE NUMBER SERIES ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.getCompanySettings = async (req, res) => {
  try {
    const settings = await PrintConfig.getCompanySettings();
    res.json(settings);
  } catch (err) {
    console.error("GET COMPANY SETTINGS ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.saveCompanySettings = async (req, res) => {
  try {
    const saved = await PrintConfig.saveCompanySettings(req.body);
    await AuditLog.log(req, "warehouse", "UPDATE_COMPANY_SETTINGS", `Updated company details (${saved.company_name})`);
    res.json(saved);
  } catch (err) {
    console.error("SAVE COMPANY SETTINGS ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.getPrintTemplates = async (req, res) => {
  try {
    const list = await PrintConfig.getTemplates();
    res.json(list);
  } catch (err) {
    console.error("GET PRINT TEMPLATES ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.updatePrintTemplate = async (req, res) => {
  try {
    const ok = await PrintConfig.updateTemplate(req.params.key, req.body);
    if (!ok) return res.status(404).json({ message: "Print template not found" });
    await AuditLog.log(req, "warehouse", "UPDATE_PRINT_TEMPLATE", `Updated print template ${req.params.key}`);
    res.json({ message: "Print template saved" });
  } catch (err) {
    console.error("UPDATE PRINT TEMPLATE ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.createPrintTemplate = async (req, res) => {
  try {
    const created = await PrintConfig.createTemplate(req.body);
    await AuditLog.log(req, "warehouse", "CREATE_PRINT_TEMPLATE", `Created print template ${created.template_key}`);
    res.status(201).json(created);
  } catch (err) {
    console.error("CREATE PRINT TEMPLATE ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.setDefaultPrintTemplate = async (req, res) => {
  try {
    const ok = await PrintConfig.setDefaultTemplate(req.params.key);
    if (!ok) return res.status(404).json({ message: "Print template not found" });
    res.json({ message: "Default print template updated" });
  } catch (err) {
    console.error("SET DEFAULT PRINT TEMPLATE ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.setPrintTemplateAutoPrompt = async (req, res) => {
  try {
    const enabled = Boolean(req.body?.auto_prompt_print);
    const ok = await PrintConfig.setTemplateAutoPrompt(req.params.key, enabled);
    if (!ok) return res.status(404).json({ message: "Print template not found" });
    res.json({ message: "Auto-print prompt setting updated", auto_prompt_print: enabled });
  } catch (err) {
    console.error("SET PRINT AUTO PROMPT ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.deletePrintTemplate = async (req, res) => {
  try {
    const ok = await PrintConfig.deleteTemplate(req.params.key);
    if (!ok) return res.status(400).json({ message: "Cannot delete default or missing template" });
    res.json({ message: "Print template deleted" });
  } catch (err) {
    console.error("DELETE PRINT TEMPLATE ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.getUnits = async (req, res) => {
  try {
    const units = await WarehouseUnit.getAll();
    res.json(units);
  } catch (err) {
    console.error("GET UNITS ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.createUnit = async (req, res) => {
  try {
    const label = req.body?.label || req.body?.name;
    if (!label || !String(label).trim()) {
      return res.status(400).json({ message: "Unit name is required" });
    }
    const result = await WarehouseUnit.create(label);
    if (!result.existed) {
      await AuditLog.log(req, "warehouse", "CREATE_UNIT", `Created unit ${result.unit.label}`);
    }
    res.status(result.existed ? 200 : 201).json(result.unit);
  } catch (err) {
    console.error("CREATE UNIT ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.deleteUnit = async (req, res) => {
  try {
    const ok = await WarehouseUnit.remove(req.params.id);
    if (!ok) return res.status(404).json({ message: "Unit not found" });
    await AuditLog.log(req, "warehouse", "DELETE_UNIT", `Deleted unit #${req.params.id}`);
    res.json({ message: "Unit deleted" });
  } catch (err) {
    console.error("DELETE UNIT ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.getRooms = async (req, res) => {
  try {
    const rooms = await WarehouseRoom.getAll();
    res.json(rooms);
  } catch (err) {
    console.error("GET ROOMS ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.createRoom = async (req, res) => {
  try {
    const result = await WarehouseRoom.create(req.body || {});
    if (!result.existed) {
      await AuditLog.log(req, "warehouse", "CREATE_ROOM", `Created room ${result.room.name}`);
    }
    res.status(result.existed ? 200 : 201).json(result.room);
  } catch (err) {
    console.error("CREATE ROOM ERROR:", err);
    res.status(400).json({ message: err.message || "Failed to create room" });
  }
};

exports.deleteRoom = async (req, res) => {
  try {
    const ok = await WarehouseRoom.remove(req.params.id);
    if (!ok) return res.status(404).json({ message: "Room not found" });
    await AuditLog.log(req, "warehouse", "DELETE_ROOM", `Deleted room #${req.params.id}`);
    res.json({ message: "Room deleted" });
  } catch (err) {
    console.error("DELETE ROOM ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.getCategories = async (req, res) => {
  try {
    const rows = await WarehouseCategory.getAll();
    res.json(rows);
  } catch (err) {
    console.error("GET CATEGORIES ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.createCategory = async (req, res) => {
  try {
    const result = await WarehouseCategory.create(req.body?.name);
    if (!result.existed) {
      await AuditLog.log(req, "warehouse", "CREATE_CATEGORY", `Created category ${result.category.name}`);
    }
    res.status(result.existed ? 200 : 201).json(result.category);
  } catch (err) {
    console.error("CREATE CATEGORY ERROR:", err);
    res.status(400).json({ message: err.message || "Failed to create category" });
  }
};

exports.deleteCategory = async (req, res) => {
  try {
    const ok = await WarehouseCategory.remove(req.params.id);
    if (!ok) return res.status(404).json({ message: "Category not found" });
    await AuditLog.log(req, "warehouse", "DELETE_CATEGORY", `Deleted category #${req.params.id}`);
    res.json({ message: "Category deleted" });
  } catch (err) {
    console.error("DELETE CATEGORY ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};
