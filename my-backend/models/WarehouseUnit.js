const db = require("../config/db");

class WarehouseUnit {
  static async getAll() {
    const [rows] = await db.query(
      "SELECT id, name, label FROM warehouse_units ORDER BY id ASC"
    );
    return rows;
  }

  static async create(rawLabel) {
    const label = String(rawLabel || "").trim();
    if (!label) throw new Error("Unit name is required");
    const name = label.toLowerCase();
    const [existing] = await db.query(
      "SELECT id, name, label FROM warehouse_units WHERE name = ?",
      [name]
    );
    if (existing[0]) {
      return { unit: existing[0], existed: true };
    }
    const [res] = await db.query(
      "INSERT INTO warehouse_units (name, label) VALUES (?, ?)",
      [name, label]
    );
    return {
      unit: { id: res.insertId, name, label },
      existed: false,
    };
  }

  static async remove(id) {
    const [res] = await db.query("DELETE FROM warehouse_units WHERE id = ?", [id]);
    return res.affectedRows > 0;
  }
}

module.exports = WarehouseUnit;
