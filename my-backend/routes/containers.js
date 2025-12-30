const express = require("express");
const router = express.Router();
const containerController = require("../controllers/containerController");
const authMiddleware = require("../middleware/auth"); // optional
router.post("/", authMiddleware, containerController.createContainer);
router.get("/", authMiddleware, containerController.getContainers);
router.get("/pluggable", authMiddleware, containerController.getPluggableContainers);
router.get("/by-container-no/:containerNo", authMiddleware, containerController.getContainerByNo);
router.get("/:id", authMiddleware, containerController.getContainerById);
router.put("/:id", authMiddleware, containerController.updateContainerDetails);
router.put("/:id/out", authMiddleware, containerController.updateContainerOut);
router.delete("/:id", authMiddleware, containerController.deleteContainer);

module.exports = router;
