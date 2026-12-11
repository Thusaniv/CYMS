const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/user');
const db = require('../config/db');
const { ALL_PERMISSIONS } = require('../config/permissions');

exports.login = async (req, res) => {
  const { username, password } = req.body;

  try {
    const user = await User.findByUsername(username);
    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const payload = {
      user: {
        id: user.id,
        username: user.username,
        fullName: user.full_name,
        role: user.role || 'superadmin',
        allowedSystems: user.allowed_systems || 'both',
      },
    };

    const [configRows] = await db.query(
      "SELECT cyms_enabled, warehouse_enabled FROM system_config WHERE id = 1"
    );
    const systemConfig = configRows[0] || { cyms_enabled: 1, warehouse_enabled: 1 };

    const role = user.role || 'superadmin';
    const permissions =
      role === 'superadmin'
        ? ALL_PERMISSIONS.map((p) => p.key)
        : await User.getPermissions(user.id);

    const userData = {
      id: user.id,
      username: user.username,
      full_name: user.full_name,
      role,
      allowed_systems: user.allowed_systems || 'both',
      permissions,
      systemConfig: {
        cymsEnabled: Boolean(systemConfig.cyms_enabled),
        warehouseEnabled: Boolean(systemConfig.warehouse_enabled),
      },
    };

    jwt.sign(
      payload,
      process.env.JWT_SECRET,
      { expiresIn: '1d' },
      (err, token) => {
        if (err) throw err;
        res.json({ token, user: userData });
      }
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getMe = async (req, res) => {
  try {
    const userId = req.user.user ? req.user.user.id : req.user.id;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const [configRows] = await db.query(
      "SELECT cyms_enabled, warehouse_enabled FROM system_config WHERE id = 1"
    );
    const systemConfig = configRows[0] || { cyms_enabled: 1, warehouse_enabled: 1 };

    const permissions =
      user.role === 'superadmin'
        ? ALL_PERMISSIONS.map((p) => p.key)
        : await User.getPermissions(user.id);

    res.json({
      ...user,
      permissions,
      systemConfig: {
        cymsEnabled: Boolean(systemConfig.cyms_enabled),
        warehouseEnabled: Boolean(systemConfig.warehouse_enabled),
      },
    });
  } catch (err) {
    console.error("GET ME ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.changePassword = async (req, res) => {
  try {
    const userId = req.user.user ? req.user.user.id : req.user.id;
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || newPassword.length < 4) {
      return res.status(400).json({ message: "Valid current and new password (min 4 chars) required" });
    }
    const [rows] = await db.query("SELECT * FROM users WHERE id = ?", [userId]);
    const user = rows[0];
    if (!user) return res.status(404).json({ message: "User not found" });

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Current password is incorrect" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashed = await bcrypt.hash(newPassword, salt);
    await db.query("UPDATE users SET password = ? WHERE id = ?", [hashed, userId]);
    res.json({ message: "Password changed successfully" });
  } catch (err) {
    console.error("CHANGE PASSWORD ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};
