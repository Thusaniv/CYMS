const express = require("express");
const router = express.Router();
const invoiceController = require("../controllers/invoiceController");
const authMiddleware = require("../middleware/auth"); // optional
const { requirePermission } = require("../middleware/requirePermission");

router.post("/", authMiddleware, invoiceController.createInvoice);

router.get("/container/:containerId", authMiddleware, invoiceController.getInvoiceByContainerId);
router.get("/", authMiddleware, invoiceController.getInvoices);
router.get("/:id", authMiddleware, invoiceController.getInvoiceById);
router.put("/:id", authMiddleware, invoiceController.updateInvoice);
router.patch("/:id/pay", authMiddleware, invoiceController.markAsPaid);
router.post("/:id/delete-related", authMiddleware, requirePermission("cyms.invoices"), (req, res, next) => {
  if (req.body.scope === "invoice_out" || req.body.scope === "all") {
    return requirePermission("cyms.container_out")(req, res, () => {
      if (req.body.scope === "all") return requirePermission("cyms.container_in")(req, res, next);
      next();
    });
  }
  next();
}, invoiceController.deleteRelated);
router.delete("/:id", authMiddleware, invoiceController.deleteInvoice);

module.exports = router;
