const db = require("../config/db");

class Plugging {
  static async create({ containerId, startTime, temperature, ratePerHr, status }) {
    const [result] = await db.query(
      `INSERT INTO pluggings (container_id, start_time, temperature, rate_per_hr, status)
       VALUES (?, ?, ?, ?, ?)`,
      [containerId, startTime, temperature || null, parseFloat(ratePerHr) || 50.0, status || "active"]
    );
    return result.insertId;
  }

  static async stop(id, endTime, duration) {
    const [result] = await db.query(
      `UPDATE pluggings
       SET end_time = ?, duration_hours = ?, status = 'completed'
       WHERE id = ? AND status = 'active'`,
      [endTime, duration, id]
    );
    return result.affectedRows > 0;
  }

  static async getAll() {
    const [rows] = await db.query(
      `SELECT p.*, c.container_no, cust.name AS customer_name, 
              (p.duration_hours * p.rate_per_hr) AS charges
       FROM pluggings p
       JOIN containers c ON p.container_id = c.id
       JOIN customers cust ON c.customer_id = cust.id
       ORDER BY p.start_time DESC`
    );
    return rows;
  }

  static async getAllActive() {
    const [rows] = await db.query(
      `SELECT p.*, c.container_no, cust.name AS customer_name
       FROM pluggings p
       JOIN containers c ON p.container_id = c.id
       JOIN customers cust ON c.customer_id = cust.id
       WHERE p.status = 'active'
       ORDER BY p.start_time DESC`
    );
    return rows;
  }

  static async getActiveByContainerId(containerId) {
    const [rows] = await db.query(
      `SELECT * FROM pluggings WHERE container_id = ? AND status = 'active'`,
      [containerId]
    );
    return rows[0] || null;
  }

  static async getByContainer(containerId) {
    const [rows] = await db.query(
      `SELECT p.*, c.container_no, cust.name AS customer_name, 
              (p.duration_hours * p.rate_per_hr) AS charges
       FROM pluggings p
       JOIN containers c ON p.container_id = c.id
       JOIN customers cust ON c.customer_id = cust.id
       WHERE c.id = ?
       ORDER BY p.start_time DESC`,
      [containerId]
    );
    return rows;
  }

  static async getSumByContainer(containerId) {
    const [rows] = await db.query(
      `SELECT SUM(duration_hours * rate_per_hr) AS total_plugging_charges
       FROM pluggings
       WHERE container_id = ? AND status = 'completed' AND invoice_id IS NULL`,
      [containerId]
    );
    return rows[0].total_plugging_charges || 0;
  }

  static async linkToInvoice(containerId, invoiceId) {
    const [result] = await db.query(
      `UPDATE pluggings
       SET invoice_id = ?
       WHERE container_id = ? AND status = 'completed' AND invoice_id IS NULL`,
      [invoiceId, containerId]
    );
    return result.affectedRows;
  }

  static async unlinkFromInvoice(containerId, invoiceId) {
    const [result] = await db.query(
      `UPDATE pluggings
       SET invoice_id = NULL
       WHERE container_id = ? AND invoice_id = ?`,
      [containerId, invoiceId]
    );
    return result.affectedRows;
  }
}

module.exports = Plugging;
