const express = require("express");
const router = express.Router();
const pluggingController = require("../controllers/pluggingController");
const authMiddleware = require("../middleware/auth");

router.post("/start", authMiddleware, pluggingController.startPlugging);
router.put("/:id/stop", authMiddleware, pluggingController.stopPlugging);
router.get("/", authMiddleware, pluggingController.getAllPluggings);
router.get("/active", authMiddleware, pluggingController.getActivePluggings);
router.get("/container/:containerId", authMiddleware, pluggingController.getContainerHistory);
router.get("/charges/:containerId", authMiddleware, pluggingController.getPluggingCharges);

module.exports = router;
