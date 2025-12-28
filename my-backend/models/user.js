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
      'SELECT id, username, full_name FROM users WHERE id = ?',
      [id]
    );
    return rows[0];
  }

  static async create({ username, password, full_name }) {
    const [result] = await db.query(
      'INSERT INTO users (username, password, full_name) VALUES (?, ?, ?)',
      [username, password, full_name]
    );
    return result.insertId;
  }
}

module.exports = User;
