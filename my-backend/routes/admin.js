const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/auth");
const adminController = require("../controllers/adminController");
const User = require("../models/user");

const superadminOnly = async (req, res, next) => {
  try {
    const userId = req.user.user ? req.user.user.id : req.user.id;
    const user = await User.findById(userId);
    if (!user || user.role !== "superadmin") {
      return res.status(403).json({ message: "Superadmin access required" });
    }
    next();
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

router.use(authMiddleware, superadminOnly);

router.get("/system-config", adminController.getSystemConfig);
router.put("/system-config", adminController.updateSystemConfig);
router.get("/permissions", adminController.getPermissionsCatalog);
router.get("/users", adminController.getUsers);
router.post("/users", adminController.createUser);
router.put("/users/:id", adminController.updateUser);
router.put("/users/:id/permissions", adminController.updateUserPermissions);
router.delete("/users/:id", adminController.deleteUser);
router.get("/audit-logs", adminController.getAuditLogs);

module.exports = router;
