const db = require('../config/db');

class User {
  static async findByUsername(username) {
    const [rows] = await db.query(
      'SELECT * FROM users WHERE username = ?',
      [username]
    );
    return rows[0];
  }

  static async findById(id) {
    const [rows] = await db.query(
      'SELECT id, username, full_name, role, allowed_systems FROM users WHERE id = ?',
      [id]
    );
    return rows[0];
  }

  static async getAll() {
    const [rows] = await db.query(
      'SELECT id, username, full_name, role, allowed_systems, created_at FROM users ORDER BY id ASC'
    );
    return rows;
  }

  static async create({ username, password, full_name, role = 'staff', allowed_systems = 'both' }) {
    const [result] = await db.query(
      'INSERT INTO users (username, password, full_name, role, allowed_systems) VALUES (?, ?, ?, ?, ?)',
      [username, password, full_name, role, allowed_systems]
    );
    return result.insertId;
  }

  static async update(id, { full_name, role, allowed_systems, password }) {
    if (password) {
      await db.query(
        'UPDATE users SET full_name = ?, role = ?, allowed_systems = ?, password = ? WHERE id = ?',
        [full_name, role, allowed_systems, password, id]
      );
    } else {
      await db.query(
        'UPDATE users SET full_name = ?, role = ?, allowed_systems = ? WHERE id = ?',
        [full_name, role, allowed_systems, id]
      );
    }
    return true;
  }

  static async delete(id) {
    const [result] = await db.query('DELETE FROM users WHERE id = ?', [id]);
    return result.affectedRows > 0;
  }

  static async getPermissions(userId) {
    const [rows] = await db.query(
      'SELECT permission_key FROM user_permissions WHERE user_id = ?',
      [userId]
    );
    return rows.map((r) => r.permission_key);
  }

  static async setPermissions(userId, permissions = []) {
    await db.query('DELETE FROM user_permissions WHERE user_id = ?', [userId]);
    if (Array.isArray(permissions) && permissions.length > 0) {
      const values = permissions.map((key) => [userId, key]);
      await db.query(
        'INSERT IGNORE INTO user_permissions (user_id, permission_key) VALUES ?',
        [values]
      );
    }
    return true;
  }
}

module.exports = User;
