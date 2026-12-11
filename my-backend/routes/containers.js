const express = require("express");
const router = express.Router();
const containerController = require("../controllers/containerController");
const authMiddleware = require("../middleware/auth"); // optional
const { requirePermission } = require("../middleware/requirePermission");
router.post("/", authMiddleware, containerController.createContainer);
router.get("/", authMiddleware, containerController.getContainers);
router.get("/pluggable", authMiddleware, containerController.getPluggableContainers);
router.get("/by-container-no/:containerNo", authMiddleware, containerController.getContainerByNo);
router.get("/:id", authMiddleware, containerController.getContainerById);
router.put("/:id", authMiddleware, containerController.updateContainerDetails);
router.put("/:id/out", authMiddleware, containerController.updateContainerOut);
router.patch("/:id/out-details", authMiddleware, requirePermission("cyms.container_out"), containerController.updateOutDetails);
router.delete("/:id/out", authMiddleware, requirePermission("cyms.container_out"), containerController.deleteContainerOut);
router.delete("/:id", authMiddleware, containerController.deleteContainer);

module.exports = router;
