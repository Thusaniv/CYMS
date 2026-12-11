const bcrypt = require("bcryptjs");
const db = require("../config/db");
const User = require("../models/user");
const AuditLog = require("../models/AuditLog");
const { ALL_PERMISSIONS, getDefaultPermissionsForSystem } = require("../config/permissions");

exports.getSystemConfig = async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT cyms_enabled, warehouse_enabled FROM system_config WHERE id = 1"
    );
    const cfg = rows[0] || { cyms_enabled: 1, warehouse_enabled: 1 };
    res.json({
      cymsEnabled: Boolean(cfg.cyms_enabled),
      warehouseEnabled: Boolean(cfg.warehouse_enabled),
    });
  } catch (err) {
    console.error("GET SYSTEM CONFIG ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.updateSystemConfig = async (req, res) => {
  try {
    const { cymsEnabled, warehouseEnabled } = req.body;
    await db.query(
      `INSERT INTO system_config (id, cyms_enabled, warehouse_enabled)
       VALUES (1, ?, ?)
       ON DUPLICATE KEY UPDATE
         cyms_enabled = VALUES(cyms_enabled),
         warehouse_enabled = VALUES(warehouse_enabled)`,
      [cymsEnabled ? 1 : 0, warehouseEnabled ? 1 : 0]
    );
    res.json({
      message: "System configuration updated",
      cymsEnabled: Boolean(cymsEnabled),
      warehouseEnabled: Boolean(warehouseEnabled),
    });
  } catch (err) {
    console.error("UPDATE SYSTEM CONFIG ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.getPermissionsCatalog = async (req, res) => {
  res.json(ALL_PERMISSIONS);
};

exports.getUsers = async (req, res) => {
  try {
    const users = await User.getAll();
    const nonSuper = users.filter((u) => u.role !== "superadmin");
    const withPerms = await Promise.all(
      nonSuper.map(async (u) => ({
        ...u,
        permissions: await User.getPermissions(u.id),
      }))
    );
    res.json(withPerms);
  } catch (err) {
    console.error("GET USERS ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.createUser = async (req, res) => {
  try {
    const { username, password, full_name, role, allowed_systems, permissions } = req.body;
    if (!username || !password || !full_name) {
      return res.status(400).json({ message: "Username, password, and full name are required" });
    }

    const existing = await User.findByUsername(username);
    if (existing) {
      return res.status(400).json({ message: "Username already exists" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const safeRole = role === "admin" ? "admin" : "staff";
    const safeSystems = allowed_systems || "both";

    const id = await User.create({
      username,
      password: hashedPassword,
      full_name,
      role: safeRole,
      allowed_systems: safeSystems,
    });

    const permsToSave = Array.isArray(permissions)
      ? permissions
      : getDefaultPermissionsForSystem(safeSystems);
    await User.setPermissions(id, permsToSave);

    res.status(201).json({ id, message: "User created successfully" });
  } catch (err) {
    console.error("CREATE USER ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { full_name, role, allowed_systems, password } = req.body;

    const existing = await User.findById(id);
    if (!existing) {
      return res.status(404).json({ message: "User not found" });
    }
    if (existing.role === "superadmin") {
      return res.status(403).json({ message: "Superadmin account cannot be modified here" });
    }

    const safeRole = role === "admin" ? "admin" : "staff";

    let hashedPassword = null;
    if (password && password.trim().length > 0) {
      const salt = await bcrypt.genSalt(10);
      hashedPassword = await bcrypt.hash(password, salt);
    }

    await User.update(id, {
      full_name,
      role: safeRole,
      allowed_systems,
      password: hashedPassword,
    });

    res.json({ message: "User updated successfully" });
  } catch (err) {
    console.error("UPDATE USER ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.updateUserPermissions = async (req, res) => {
  try {
    const { id } = req.params;
    const { permissions } = req.body;
    const existing = await User.findById(id);
    if (!existing) {
      return res.status(404).json({ message: "User not found" });
    }
    if (existing.role === "superadmin") {
      return res.status(403).json({ message: "Superadmin permissions cannot be modified" });
    }
    await User.setPermissions(id, Array.isArray(permissions) ? permissions : []);
    await AuditLog.log(req, "admin", "UPDATE_PERMISSIONS", `Updated permissions for user #${id} (${existing.username})`);
    res.json({ message: "User permissions updated successfully" });
  } catch (err) {
    console.error("UPDATE USER PERMISSIONS ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.getAuditLogs = async (req, res) => {
  try {
    const { system, limit } = req.query;
    const logs = await AuditLog.getRecent(limit || 100, system || "all");
    res.json(logs);
  } catch (err) {
    console.error("GET AUDIT LOGS ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    const currentUserId = req.user.user ? req.user.user.id : req.user.id;
    if (Number(id) === Number(currentUserId)) {
      return res.status(400).json({ message: "You cannot delete your own account" });
    }
    const existing = await User.findById(id);
    if (existing?.role === "superadmin") {
      return res.status(403).json({ message: "Superadmin account cannot be deleted" });
    }
    await User.delete(id);
    res.json({ message: "User deleted successfully" });
  } catch (err) {
    console.error("DELETE USER ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};
