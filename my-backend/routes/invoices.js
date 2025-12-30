const express = require("express");
const router = express.Router();
const invoiceController = require("../controllers/invoiceController");
const authMiddleware = require("../middleware/auth"); // optional

router.post("/", authMiddleware, invoiceController.createInvoice);

router.get("/container/:containerId", authMiddleware, invoiceController.getInvoiceByContainerId);
router.get("/", authMiddleware, invoiceController.getInvoices);
router.get("/:id", authMiddleware, invoiceController.getInvoiceById);
router.put("/:id", authMiddleware, invoiceController.updateInvoice);
router.patch("/:id/pay", authMiddleware, invoiceController.markAsPaid);
router.delete("/:id", authMiddleware, invoiceController.deleteInvoice);

module.exports = router;