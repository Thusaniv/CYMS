const db = require("../config/db");

class WarehouseCategory {
  static async getAll() {
    const [rows] = await db.query(
      "SELECT id, name FROM warehouse_categories ORDER BY name ASC"
    );
    return rows;
  }

  static async create(rawName) {
    const cleanName = String(rawName || "").trim();
    if (!cleanName) throw new Error("Category name is required");
    const [existing] = await db.query(
      "SELECT id, name FROM warehouse_categories WHERE LOWER(name) = LOWER(?)",
      [cleanName]
    );
    if (existing[0]) {
      return { category: existing[0], existed: true };
    }
    const [res] = await db.query(
      "INSERT INTO warehouse_categories (name) VALUES (?)",
      [cleanName]
    );
    return {
      category: { id: res.insertId, name: cleanName },
      existed: false,
    };
  }

  static async remove(id) {
    const [res] = await db.query("DELETE FROM warehouse_categories WHERE id = ?", [id]);
    return res.affectedRows > 0;
  }
}

module.exports = WarehouseCategory;
