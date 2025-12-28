const db = require("../config/db");

class Invoice {
    static async create(data) {
        const {
            invoiceNo,
            containerId,
            customerId,
            inDate,
            outDate,
            daysStayed,
            groundRent,
            pluggingCharges,
            totalAmount,
            status
        } = data;

        const [result] = await db.query(
            `INSERT INTO invoices 
       (invoice_no, container_id, customer_id, in_date, out_date, days_stayed, ground_rent, plugging_charges, total_amount, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                invoiceNo,
                containerId,
                customerId,
                inDate,
                outDate,
                daysStayed,
                groundRent || 0,
                pluggingCharges || 0,
                totalAmount,
                status || 'pending'
            ]
        );

        return result.insertId;
    }

    static async getAll() {
        const [rows] = await db.query(
            `SELECT i.*, c.container_no, cust.name as customer_name 
       FROM invoices i
       JOIN containers c ON i.container_id = c.id
       JOIN customers cust ON i.customer_id = cust.id
       ORDER BY i.created_at DESC`
        );
        return rows;
    }

    static async getById(id) {
        const [rows] = await db.query(
            `SELECT i.*, c.container_no, cust.name as customer_name 
       FROM invoices i
       JOIN containers c ON i.container_id = c.id
       JOIN customers cust ON i.customer_id = cust.id
       WHERE i.id = ?`,
            [id]
        );
        return rows[0];
    }

    static async findByContainerId(containerId) {
        const [rows] = await db.query(
            "SELECT * FROM invoices WHERE container_id = ?",
            [containerId]
        );
        return rows[0];
    }

    static async update(id, data) {
        const fields = [];
        const values = [];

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

        if (fields.length === 0) return false;

        values.push(id);

        const [result] = await db.query(
            `UPDATE invoices SET ${fields.join(", ")} WHERE id = ?`,
            values
        );
        return result.affectedRows > 0;
    }
}

module.exports = Invoice;
