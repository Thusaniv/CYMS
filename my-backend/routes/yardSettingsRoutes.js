const express = require("express");
const router = express.Router();
const controller = require("../controllers/yardSettingsController");
const authMiddleware = require("../middleware/auth");

const upload = require("../middleware/upload");

router.get("/", authMiddleware, controller.getSettings);
router.post("/", authMiddleware, upload.single("logo"), controller.saveSettings);

module.exports = router;
