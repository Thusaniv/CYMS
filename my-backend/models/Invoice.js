const db = require("../config/db");
const Plugging = require("./Plugging");

const formatDate = (date) => {
    if (!date) return null;
    return new Date(date).toISOString().split("T")[0];
};

class Invoice {
    static async create(data) {
        const {
            invoiceNo,
            containerId,
            customerId,
            inDate,
            outDate,
            daysStayed,
            ratePerDay, 
            groundRent,
            pluggingCharges,
            totalAmount,
            status
        } = data;

        const [result] = await db.query(
            `INSERT INTO invoices
             (invoice_no, container_id, customer_id, in_date, out_date, 
              days_stayed, rate_per_day, ground_rent, plugging_charges, total_amount, status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                invoiceNo,
                containerId,
                customerId,
                formatDate(inDate),
                formatDate(outDate),
                daysStayed,
                ratePerDay || 0,
                groundRent || 0,
                pluggingCharges || 0,
                totalAmount,
                status || 'pending'
            ]
        );

        const invoiceId = result.insertId;

        if (invoiceId) {
            await Plugging.linkToInvoice(containerId, invoiceId);
        }

        return invoiceId;
    }

    static async getAll() {
        const [rows] = await db.query(
            `SELECT 
                i.*,
                c.container_no, 
                cust.name as customer_name,
                c.size AS container_size
             FROM invoices i
             JOIN containers c ON i.container_id = c.id
             JOIN customers cust ON i.customer_id = cust.id
             ORDER BY i.created_at DESC`
        );

        return rows.map(row => ({
            ...row,
            in_date: formatDate(row.in_date),
            out_date: formatDate(row.out_date),
        }));
    }

    static async getById(id) {
        const [rows] = await db.query(
            `SELECT 
                i.*,
                c.container_no, 
                cust.name as customer_name,
                c.size AS container_size
             FROM invoices i
             JOIN containers c ON i.container_id = c.id
             JOIN customers cust ON i.customer_id = cust.id
             WHERE i.id = ?`,
            [id]
        );

        if (!rows[0]) return null;

        return {
            ...rows[0],
            in_date: formatDate(rows[0].in_date),
            out_date: formatDate(rows[0].out_date),
        };
    }

    static async findByContainerId(containerId) {
        const [rows] = await db.query(
            "SELECT * FROM invoices WHERE container_id = ?",
            [containerId]
        );

        if (!rows[0]) return null;

        return {
            ...rows[0],
            in_date: formatDate(rows[0].in_date),
            out_date: formatDate(rows[0].out_date),
        };
    }

    static async update(id, data) {
        const fields = [];
        const values = [];

        if (data.ratePerDay !== undefined) {
            fields.push("rate_per_day = ?");
            values.push(data.ratePerDay);
        }
        if (data.groundRent !== undefined) {
            fields.push("ground_rent = ?");
            values.push(data.groundRent);
        }
        if (data.pluggingCharges !== undefined) {
            fields.push("plugging_charges = ?");
            values.push(data.pluggingCharges);
        }
        if (data.totalAmount !== undefined) {
            fields.push("total_amount = ?");
            values.push(data.totalAmount);
        }
        if (data.status !== undefined) {
            fields.push("status = ?");
            values.push(data.status);
        }
        if (data.inDate !== undefined) {
            fields.push("in_date = ?");
            values.push(formatDate(data.inDate));
        }
        if (data.outDate !== undefined) {
            fields.push("out_date = ?");
            values.push(formatDate(data.outDate));
        }

        if (fields.length === 0) return false;

        values.push(id);

        const [result] = await db.query(
            `UPDATE invoices SET ${fields.join(", ")} WHERE id = ?`,
            values
        );
        return result.affectedRows > 0;
    }

    static async delete(id) {
        // First, unlink pluggings
        const invoice = await this.getById(id);
        if (!invoice) return false;

        await Plugging.unlinkFromInvoice(invoice.container_id, id);

        const [result] = await db.query(
            "DELETE FROM invoices WHERE id = ?",
            [id]
        );
        return result.affectedRows > 0;
    }
}

module.exports = Invoice;
