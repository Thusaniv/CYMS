const pool = require("../config/db"); // your MySQL pool

const Customer = {
  getAll: async () => {
    const [rows] = await pool.query("SELECT id, name, address, contact, email, created_at FROM customers ORDER BY created_at DESC");
    return rows;
  },

  getById: async (id) => {
    const [rows] = await pool.query("SELECT * FROM customers WHERE id = ?", [id]);
    return rows[0];
  },

  create: async ({ name, address, contact, email }) => {
    const [result] = await pool.query(
      "INSERT INTO customers (name, address, contact, email) VALUES (?, ?, ?, ?)",
      [name, address, contact, email]
    );
    return result.insertId;
  },

  update: async (id, { name, address, contact, email }) => {
    const [result] = await pool.query(
      "UPDATE customers SET name = ?, address = ?, contact = ?, email = ? WHERE id = ?",
      [name, address, contact, email, id]
    );
    return result.affectedRows;
  },

  delete: async (id) => {
    const [result] = await pool.query("DELETE FROM customers WHERE id = ?", [id]);
    return result.affectedRows;
  },
};

module.exports = Customer;
