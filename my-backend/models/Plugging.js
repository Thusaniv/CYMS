const db = require("../config/db");

class Plugging {
    static async create(data) {
        const {
            containerId,
            startTime,
            temperature,
            status
        } = data;

        const [result] = await db.query(
            `INSERT INTO pluggings 
             (container_id, start_time, temperature, status)
             VALUES (?, ?, ?, ?)`,
            [
                containerId,
                startTime,
                temperature,
                status || 'active'
            ]
        );
        return result.insertId;
    }

    static async getActiveByContainerId(containerId) {
        const [rows] = await db.query(
            "SELECT * FROM pluggings WHERE container_id = ? AND status = 'active'",
            [containerId]
        );
        return rows[0];
    }

    static async getAllActive() {
        const [rows] = await db.query(
            `SELECT p.*, c.container_no, cust.name as customer_name 
             FROM pluggings p
             JOIN containers c ON p.container_id = c.id
             JOIN customers cust ON c.customer_id = cust.id
             WHERE p.status = 'active'
             ORDER BY p.start_time DESC`
        );
        return rows;
    }

    static async getAll() {
        const [rows] = await db.query(
            `SELECT p.*, c.container_no, cust.name as customer_name 
             FROM pluggings p
             JOIN containers c ON p.container_id = c.id
             JOIN customers cust ON c.customer_id = cust.id
             ORDER BY p.start_time DESC`
        );
        return rows;
    }

    static async getHistoryByContainerId(containerId) {
        const [rows] = await db.query(
            `SELECT * FROM pluggings 
             WHERE container_id = ? 
             ORDER BY start_time DESC`,
            [containerId]
        );
        return rows;
    }

    static async stop(id, endTime, duration) {
        const [result] = await db.query(
            `UPDATE pluggings 
             SET end_time = ?, duration_hours = ?, status = 'completed'
             WHERE id = ?`,
            [endTime, duration, id]
        );
        return result.affectedRows > 0;
    }
}

module.exports = Plugging;
