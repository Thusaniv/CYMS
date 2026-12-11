const Container = require("../models/Container");

exports.createContainer = async (req, res) => {
  try {
    const id = await Container.create(req.body);

    res.status(201).json({
      message: "Container checked in successfully",
      containerId: id,
    });
  } catch (error) {
    console.error("CREATE CONTAINER ERROR:", error);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(400).json({
        message: "Container number already exists",
      });
    }

    res.status(500).json({ message: "Server error" });
  }
};

exports.getContainerById = async (req, res) => {
  try {
    const container = await Container.getById(req.params.id);
    if (!container) {
      return res.status(404).json({ message: "Container not found" });
    }
    res.json(container);
  } catch (error) {
    console.error("GET CONTAINER BY ID ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
};

exports.getContainerByNo = async (req, res) => {
  try {
    const container = await Container.getByContainerNo(req.params.containerNo);
    if (!container) {
      return res.status(404).json({ message: "Container not found" });
    }
    res.json(container);
  } catch (error) {
    console.error("GET CONTAINER BY NO ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
};

exports.updateContainerDetails = async (req, res) => {
  try {
    const { id } = req.params;
    const success = await Container.updateDetails(id, req.body);

    if (!success) {
      return res.status(404).json({ message: "Container not found" });
    }

    res.json({ message: "Container updated successfully" });
  } catch (error) {
    console.error("UPDATE CONTAINER DETAILS ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
};

exports.getContainers = async (req, res) => {
  try {
    const containers = await Container.getAll();
    res.json(containers);
  } catch (error) {
    console.error("GET CONTAINERS ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
};

exports.getPluggableContainers = async (req, res) => {
  try {
    const containers = await Container.getPluggableContainers();
    res.json(containers);
  } catch (error) {
    console.error("GET PLUGGABLE CONTAINERS ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
};

exports.updateContainerOut = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = {
      ...req.body,
      is_out: 1
    };

    const success = await Container.update(id, updateData);

    if (!success) {
      return res.status(404).json({ message: "Container not found" });
    }

    res.json({
      message: "Container checked out successfully",
      containerId: id
    });
  } catch (error) {
    console.error("UPDATE CONTAINER ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
};

exports.updateOutDetails = async (req, res) => {
  try {
    const { outDate, outTime, outVehicleNo } = req.body;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(outDate || "") || !/^([01]\d|2[0-3]):[0-5]\d$/.test(outTime || "") || typeof outVehicleNo !== "string" || !outVehicleNo.trim()) {
      return res.status(400).json({ message: "Valid departure date, time and vehicle number are required" });
    }
    const updated = await Container.updateOutDetails(req.params.id, { outDate, outTime, outVehicleNo: outVehicleNo.trim() });
    if (!updated) return res.status(404).json({ message: "Departed container not found" });
    res.json({ message: "Departure details updated" });
  } catch (error) {
    console.error("UPDATE OUT DETAILS ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
};

exports.deleteContainerOut = async (req, res) => {
  try {
    const success = await Container.deleteOut(req.params.id);
    if (!success) return res.status(404).json({ message: "Container OUT record not found" });
    res.json({ message: "Container OUT removed; container returned to yard" });
  } catch (error) {
    if (error.message === "Cannot remove check-out while an invoice exists for this container") return res.status(409).json({ message: error.message });
    console.error("DELETE CONTAINER OUT ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
};

exports.deleteContainer = async (req, res) => {
  try {
    const { id } = req.params;
    const success = await Container.delete(id);

    if (!success) {
      return res.status(404).json({ message: "Container not found" });
    }

    res.json({ message: "Container deleted successfully" });
  } catch (error) {
    console.error("DELETE CONTAINER ERROR:", error);
    
    if (error.message === "Cannot delete container with existing invoice" || error.message === "Delete the container OUT record first before deleting the IN record") {
      return res.status(400).json({ message: error.message });
    }

    res.status(500).json({ message: "Server error" });
  }
};
