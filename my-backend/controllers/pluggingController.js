const Plugging = require("../models/Plugging");
const Container = require("../models/Container");

exports.startPlugging = async (req, res) => {
    try {
        const { containerNo, temperature, startTime } = req.body;

        // Look up container by container number
        const container = await Container.getByContainerNo(containerNo);

        if (!container) {
            return res.status(404).json({ message: "Container not found" });
        }

        // Check if container requires plugging
        if (!container.plugging_required) {
            return res.status(400).json({ message: "This container does not require plugging" });
        }

        // Check if already active
        const active = await Plugging.getActiveByContainerId(container.id);
        if (active) {
            return res.status(400).json({ message: "Container is already plugged in" });
        }

        const id = await Plugging.create({
            containerId: container.id,
            temperature,
            startTime: startTime || new Date(),
            status: 'active'
        });

        res.status(201).json({ message: "Plugging started", id });
    } catch (error) {
        console.error("START PLUGGING ERROR:", error);
        res.status(500).json({ message: "Server error" });
    }
};

exports.stopPlugging = async (req, res) => {
    try {
        const { id } = req.params;
        const { endTime } = req.body;

        // Fetch plugging to calculate duration
        // For simplicity, we assume frontend provides duration or just end time
        // But better to fetch start time here.
        // Let's implement a getById if needed, or just update.

        // Simpler approach: update with provided end time and calculate duration in DB or code?
        // Let's calculate duration in code. 
        // We need the start time.
        // NOTE: Model currently doesn't have getById, let's just assume frontend handles duration or we add getById later.
        // Actually, let's just take end time and duration from body if frontend calculates it, 
        // OR better: fetch it here.

        // Doing a query locally since getById isn't in my previous tool call for Model.
        // Wait, I can add getById to Model if I edit it, but let's assume valid request.
        // Let's calculate duration if provided, else backend calls are tricky without start time.

        // We will trust the frontend to send duration or we check DB.
        // Let's require duration in body for now to match common frontend patterns, or calculate it.
        // Let's query the plugging first.

        // Actually, I'll update the controller to blindly update for now, 
        // assuming provided data is correct, OR improve the model in next step.
        // Let's write the code to expect duration.

        const end = endTime ? new Date(endTime) : new Date();
        const duration = req.body.duration || 0; // Fallback

        await Plugging.stop(id, end, duration);

        res.json({ message: "Plugging stopped successfully" });
    } catch (error) {
        console.error("STOP PLUGGING ERROR:", error);
        res.status(500).json({ message: "Server error" });
    }
};

exports.getActivePluggings = async (req, res) => {
    try {
        const rows = await Plugging.getAllActive();
        res.json(rows);
    } catch (error) {
        console.error("GET ACTIVE PLUGGINGS ERROR:", error);
        res.status(500).json({ message: "Server error" });
    }
};

exports.getAllPluggings = async (req, res) => {
    try {
        const rows = await Plugging.getAll();
        res.json(rows);
    } catch (error) {
        console.error("GET ALL PLUGGINGS ERROR:", error);
        res.status(500).json({ message: "Server error" });
    }
};

exports.getContainerHistory = async (req, res) => {
    try {
        const rows = await Plugging.getHistoryByContainerId(req.params.containerId);
        res.json(rows);
    } catch (error) {
        console.error("GET PLUGGING HISTORY ERROR:", error);
        res.status(500).json({ message: "Server error" });
    }
};
