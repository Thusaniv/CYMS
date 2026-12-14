const db = require("../config/db");

class WarehouseRoom {
  static async getAll() {
    const [rows] = await db.query(
      "SELECT id, name, default_temp, notes FROM warehouse_rooms ORDER BY id ASC"
    );
    return rows;
  }

  static async create({ name, default_temp, notes }) {
    const cleanName = String(name || "").trim();
    if (!cleanName) throw new Error("Room / Location name is required");
    const [existing] = await db.query(
      "SELECT id, name, default_temp, notes FROM warehouse_rooms WHERE LOWER(name) = LOWER(?)",
      [cleanName]
    );
    if (existing[0]) {
      return { room: existing[0], existed: true };
    }
    const [res] = await db.query(
      "INSERT INTO warehouse_rooms (name, default_temp, notes) VALUES (?, ?, ?)",
      [cleanName, default_temp || null, notes || null]
    );
    return {
      room: { id: res.insertId, name: cleanName, default_temp: default_temp || null, notes: notes || null },
      existed: false,
    };
  }

  static async remove(id) {
    const [res] = await db.query("DELETE FROM warehouse_rooms WHERE id = ?", [id]);
    return res.affectedRows > 0;
  }
}

module.exports = WarehouseRoom;
