const express = require("express");
const router = express.Router();
const dashboardController = require("../controllers/dashboardController");
const authMiddleware = require("../middleware/auth");

router.get("/stats", authMiddleware, dashboardController.getStats);
router.get("/weekly-movement", authMiddleware, dashboardController.getWeeklyMovement);
router.get("/customer-breakdown", authMiddleware, dashboardController.getCustomerBreakdown);
router.get("/recent-activity", authMiddleware, dashboardController.getRecentActivity);

module.exports = router;
