const Invoice = require("../models/Invoice");
const Container = require("../models/Container");

exports.createInvoice = async (req, res) => {
    try {
        const existingInvoice = await Invoice.findByContainerId(req.body.containerId);
        if (existingInvoice) {
            return res.status(400).json({
                message: "An invoice already exists for this container. Use update instead."
            });
        }

        const id = await Invoice.create(req.body);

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
        res.json(invoices); // rate_per_day is now directly from DB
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

exports.deleteRelated = async (req, res) => {
    try {
        const { scope } = req.body;
        if (!["invoice", "invoice_out", "all"].includes(scope)) return res.status(400).json({ message: "Invalid deletion option" });
        await Invoice.deleteRelated(req.params.id, scope);
        res.json({ message: "Selected records deleted successfully" });
    } catch (error) {
        if (error.status) return res.status(error.status).json({ message: error.message });
        console.error("DELETE RELATED INVOICE ERROR:", error);
        res.status(500).json({ message: "Failed to delete selected records" });
    }
};

exports.deleteInvoice = async (req, res) => {
    try {
        const invoice = await Invoice.getById(req.params.id);
        if (!invoice) {
            return res.status(404).json({ message: "Invoice not found" });
        }

        if (invoice.status === "paid") {
            return res.status(400).json({
                message: "Cannot delete a paid invoice"
            });
        }

        const deleted = await Invoice.delete(req.params.id);
        if (!deleted) {
            return res.status(500).json({ message: "Failed to delete invoice" });
        }

        res.json({ message: "Invoice deleted successfully" });
    } catch (error) {
        console.error("DELETE INVOICE ERROR:", error);
        res.status(500).json({ message: "Server error" });
    }
};
