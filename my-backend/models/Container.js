const db = require("../config/db");

class Container {
  static async create(data) {
    const {
      containerNo,
      size,
      status,
      customer_id,
      vehicleNo,
      cargo,
      receiveDate,
      pluggingRequired,
    } = data;

    const [result] = await db.query(
      `INSERT INTO containers
     (container_no, size, status, customer_id, vehicle_no, cargo, receive_date, plugging_required)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        containerNo,
        size,
        status,
        customer_id,
        vehicleNo,
        cargo || null,
        receiveDate,
        pluggingRequired ? 1 : 0,
      ]
    );

    return result.insertId;
  }


  static async getAll() {
    const [rows] = await db.query(
      `SELECT c.*, cust.name as customer_name,
              i.id as invoice_id,
              i.status as linked_invoice_status
       FROM containers c
       LEFT JOIN customers cust ON c.customer_id = cust.id
       LEFT JOIN invoices i ON c.id = i.container_id
       ORDER BY c.created_at DESC`
    );
    return rows;
  }

  static async getPluggableContainers() {
    const [rows] = await db.query(
      `SELECT c.id, c.container_no, c.size, cust.name as customer_name
       FROM containers c
       LEFT JOIN customers cust ON c.customer_id = cust.id
       WHERE c.plugging_required = 1 
       AND (c.is_out = 0 OR c.is_out IS NULL)
       ORDER BY c.container_no ASC`
    );
    return rows;
  }

  static async update(id, data) {
    const {
      outDate,
      outTime,
      outVehicleNo,
      invoiceStatus,
      is_out
    } = data;

    const [result] = await db.query(
      `UPDATE containers 
       SET out_date = ?, 
           out_time = ?, 
           out_vehicle_no = ?, 
           invoice_status = ?, 
           is_out = ?,
           status = 'empty'
       WHERE id = ?`,
      [
        outDate,
        outTime,
        outVehicleNo,
        invoiceStatus,
        is_out ? 1 : 0,
        id
      ]
    );

    return result.affectedRows > 0;
  }

  static async updateOutDetails(id, { outDate, outTime, outVehicleNo }) {
    const [result] = await db.query(
      "UPDATE containers SET out_date = ?, out_time = ?, out_vehicle_no = ? WHERE id = ? AND is_out = 1",
      [outDate, outTime, outVehicleNo, id]
    );
    return result.affectedRows > 0;
  }

  static async getById(id) {
    const [rows] = await db.query(
      `SELECT c.*, cust.name as customer_name 
       FROM containers c
       LEFT JOIN customers cust ON c.customer_id = cust.id
       WHERE c.id = ?`,
      [id]
    );
    return rows[0];
  }

  static async getByContainerNo(containerNo) {
    const [rows] = await db.query(
      `SELECT c.*, cust.name as customer_name 
       FROM containers c
       LEFT JOIN customers cust ON c.customer_id = cust.id
       WHERE c.container_no = ?`,
      [containerNo]
    );
    return rows[0];
  }

  static async updateDetails(id, data) {
    const containerNo = data.containerNo !== undefined ? data.containerNo : data.container_no;
    const size = data.size;
    const status = data.status;
    const customer_id = data.customer_id; // usually snake_case in both
    const vehicleNo = data.vehicleNo !== undefined ? data.vehicleNo : data.vehicle_no;
    const cargo = data.cargo;
    const receiveDate = data.receiveDate !== undefined ? data.receiveDate : data.receive_date;
    const invoiceStatus = data.invoiceStatus !== undefined ? data.invoiceStatus : data.invoice_status;

    let fields = [];
    let values = [];

    if (containerNo !== undefined) { fields.push("container_no = ?"); values.push(containerNo); }
    if (size !== undefined) { fields.push("size = ?"); values.push(size); }
    if (status !== undefined) { fields.push("status = ?"); values.push(status); }
    if (customer_id !== undefined) { fields.push("customer_id = ?"); values.push(customer_id); }
    if (vehicleNo !== undefined) { fields.push("vehicle_no = ?"); values.push(vehicleNo); }
    if (cargo !== undefined) { fields.push("cargo = ?"); values.push(cargo); }
    if (receiveDate !== undefined) { fields.push("receive_date = ?"); values.push(receiveDate); }
    if (invoiceStatus !== undefined) { fields.push("invoice_status = ?"); values.push(invoiceStatus); }

    if (fields.length === 0) return true; 
    values.push(id);

    const [result] = await db.query(
      `UPDATE containers SET ${fields.join(", ")} WHERE id = ?`,
      values
    );
    return result.affectedRows > 0;
  }

  static async updateInvoiceStatus(id, status) {
    const [result] = await db.query(
      "UPDATE containers SET invoice_status = ? WHERE id = ?",
      [status, id]
    );
    return result.affectedRows > 0;
  }

  static async deleteOut(id) {
    const [result] = await db.query(
      `UPDATE containers SET out_date = NULL, out_time = NULL, out_vehicle_no = NULL, is_out = 0
       WHERE id = ? AND is_out = 1 AND NOT EXISTS (SELECT 1 FROM invoices WHERE container_id = ?)`,
      [id, id]
    );
    if (result.affectedRows) return true;
    const [rows] = await db.query("SELECT is_out FROM containers WHERE id = ?", [id]);
    if (rows.length && Number(rows[0].is_out) === 1) throw new Error("Cannot remove check-out while an invoice exists for this container");
    return false;
  }

  static async delete(id) {
    const [containers] = await db.query("SELECT is_out FROM containers WHERE id = ?", [id]);
    if (!containers.length) return false;
    if (Number(containers[0].is_out) === 1) throw new Error("Delete the container OUT record first before deleting the IN record");
    // Check if container has an invoice
    const [invoiceCheck] = await db.query(
      "SELECT id FROM invoices WHERE container_id = ?",
      [id]
    );
    
    if (invoiceCheck.length > 0) {
      throw new Error("Cannot delete container with existing invoice");
    }

    const [result] = await db.query(
      "DELETE FROM containers WHERE id = ? AND (is_out = 0 OR is_out IS NULL) AND NOT EXISTS (SELECT 1 FROM invoices WHERE container_id = ?)",
      [id, id]
    );
    return result.affectedRows > 0;
  }
}

module.exports = Container;
