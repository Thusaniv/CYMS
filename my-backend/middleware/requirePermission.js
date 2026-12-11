const User = require("../models/user");

const requireAnyPermission = (allowedKeys = []) => {
  return async (req, res, next) => {
    try {
      const userId = req.user?.user ? req.user.user.id : req.user?.id;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      const user = await User.findById(userId);
      if (!user) {
        return res.status(401).json({ message: "User not found" });
      }
      if (user.role === "superadmin") {
        return next();
      }
      const perms = await User.getPermissions(userId);
      const hasAny = allowedKeys.some((k) => perms.includes(k));
      if (!hasAny) {
        return res.status(403).json({
          message: "You do not have permission to perform this action",
        });
      }
      next();
    } catch (err) {
      console.error("PERMISSION CHECK ERROR:", err);
      res.status(500).json({ message: "Server error" });
    }
  };
};

const requirePermission = (key) => requireAnyPermission([key]);

module.exports = { requirePermission, requireAnyPermission };
