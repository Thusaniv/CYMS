const Plugging = require("../models/Plugging");
const Container = require("../models/Container");

// Start plugging
exports.startPlugging = async (req, res) => {
  try {
    const { containerNo, temperature, ratePerHr } = req.body;

    if (!containerNo) return res.status(400).json({ message: "Container number is required" });

    const container = await Container.getByContainerNo(containerNo);
    if (!container) return res.status(404).json({ message: "Container not found" });

    if (!container.plugging_required) {
      return res.status(400).json({ message: "This container does not require plugging" });
    }

    const active = await Plugging.getActiveByContainerId(container.id);
    if (active) return res.status(400).json({ message: "Container is already plugged in" });

    const id = await Plugging.create({
      containerId: container.id,
      startTime: new Date(),
      temperature: temperature || null,
      ratePerHr: parseFloat(ratePerHr) || 50.0,
      status: "active",
    });

    res.status(201).json({ message: "Plugging started successfully", id });
  } catch (err) {
    console.error("START PLUGGING ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// Stop plugging
exports.stopPlugging = async (req, res) => {
  try {
    const { id } = req.params;
    const { endTime, duration } = req.body;

    const success = await Plugging.stop(id, new Date(endTime), parseFloat(duration));
    if (!success) return res.status(404).json({ message: "Plugging record not found" });

    res.json({ message: "Plugging stopped successfully" });
  } catch (err) {
    console.error("STOP PLUGGING ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// Get all pluggings
exports.getAllPluggings = async (req, res) => {
  try {
    const rows = await Plugging.getAll();
    res.json(rows);
  } catch (err) {
    console.error("GET ALL PLUGGINGS ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// Get active pluggings
exports.getActivePluggings = async (req, res) => {
  try {
    const rows = await Plugging.getAllActive();
    res.json(rows);
  } catch (err) {
    console.error("GET ACTIVE PLUGGINGS ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// Get container plugging history
exports.getContainerHistory = async (req, res) => {
  try {
    const { containerId } = req.params;
    const rows = await Plugging.getByContainer(containerId);
    res.json(rows);
  } catch (err) {
    console.error("GET CONTAINER HISTORY ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};
// Get total charges for a container
exports.getPluggingCharges = async (req, res) => {
  try {
    const { containerId } = req.params;
    const total = await Plugging.getSumByContainer(containerId);
    res.json({ total });
  } catch (err) {
    console.error("GET PLUGGING CHARGES ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};
