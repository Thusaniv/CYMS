const Invoice = require("../models/Invoice");
const Container = require("../models/Container");

exports.createInvoice = async (req, res) => {
    try {
        // Check if invoice already exists for this container
        const existingInvoice = await Invoice.findByContainerId(req.body.containerId);
        if (existingInvoice) {
            return res.status(400).json({
                message: "An invoice already exists for this container. Use update instead."
            });
        }

        const id = await Invoice.create(req.body);

        // Optionally update container invoice status (if you still want this)
        // await Container.updateInvoiceStatus(req.body.containerId, 'generated');

        res.status(201).json({
            message: "Invoice created successfully",
            invoiceId: id,
        });
    } catch (error) {
        console.error("CREATE INVOICE ERROR:", error);
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(400).json({
                message: "Invoice number already exists",
            });
        }
        res.status(500).json({ message: "Server error" });
    }
};

exports.getInvoices = async (req, res) => {
    try {
        const invoices = await Invoice.getAll();
        res.json(invoices);
    } catch (error) {
        console.error("GET INVOICES ERROR:", error);
        res.status(500).json({ message: "Server error" });
    }
};

exports.getInvoiceById = async (req, res) => {
    try {
        const invoice = await Invoice.getById(req.params.id);
        if (!invoice) {
            return res.status(404).json({ message: "Invoice not found" });
        }
        res.json(invoice);
    } catch (error) {
        console.error("GET INVOICE BY ID ERROR:", error);
        res.status(500).json({ message: "Server error" });
    }
};

exports.updateInvoice = async (req, res) => {
    try {
        const invoice = await Invoice.getById(req.params.id);
        if (!invoice) {
            return res.status(404).json({ message: "Invoice not found" });
        }

        // Prevent update if already paid
        if (invoice.status === "paid") {
            return res.status(400).json({
                message: "Cannot update a paid invoice"
            });
        }

        const updated = await Invoice.update(req.params.id, req.body);
        if (!updated) {
            return res.status(404).json({ message: "Invoice not found" });
        }

        res.json({ message: "Invoice updated successfully" });
    } catch (error) {
        console.error("UPDATE INVOICE ERROR:", error);
        res.status(500).json({ message: "Server error" });
    }
};

exports.getInvoiceByContainerId = async (req, res) => {
    try {
        const invoice = await Invoice.findByContainerId(req.params.containerId);
        if (!invoice) {
            return res.status(404).json({ message: "Invoice not found" });
        }
        res.json(invoice);
    } catch (error) {
        console.error("GET INVOICE BY CONTAINER ID ERROR:", error);
        res.status(500).json({ message: "Server error" });
    }
};

// NEW: Mark invoice as paid
exports.markAsPaid = async (req, res) => {
    try {
        const invoice = await Invoice.getById(req.params.id);
        if (!invoice) {
            return res.status(404).json({ message: "Invoice not found" });
        }

        if (invoice.status === "paid") {
            return res.status(400).json({ message: "Invoice is already paid" });
        }

        if (invoice.status !== "pending") {
            return res.status(400).json({ message: "Only pending invoices can be marked as paid" });
        }

        const updated = await Invoice.update(req.params.id, { status: "paid" });
        if (!updated) {
            return res.status(500).json({ message: "Failed to update status" });
        }

        res.json({ message: "Invoice marked as paid successfully" });
    } catch (error) {
        console.error("MARK AS PAID ERROR:", error);
        res.status(500).json({ message: "Server error" });
    }
};