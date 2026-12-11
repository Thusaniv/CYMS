const db = require("../config/db");

class AuditLog {
  static async log(req, systemName, action, details = "") {
    try {
      const userId = req.user?.user ? req.user.user.id : req.user?.id || null;
      const username = req.user?.user ? req.user.user.username : req.user?.username || "system";
      await db.query(
        `INSERT INTO audit_logs (user_id, username, system_name, action, details)
         VALUES (?, ?, ?, ?, ?)`,
        [userId, username, systemName, action, details ? String(details) : null]
      );
    } catch (err) {
      console.error("AUDIT LOG ERROR:", err.message);
    }
  }

  static async getRecent(limit = 100, systemName = null) {
    if (systemName && systemName !== "all") {
      const [rows] = await db.query(
        "SELECT * FROM audit_logs WHERE system_name = ? ORDER BY created_at DESC LIMIT ?",
        [systemName, Number(limit)]
      );
      return rows;
    }
    const [rows] = await db.query(
      "SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT ?",
      [Number(limit)]
    );
    return rows;
  }
}

module.exports = AuditLog;
