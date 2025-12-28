const YardSettings = require("../models/YardSettings");

exports.getSettings = async (req, res) => {
    try {
        const settings = await YardSettings.get();
        res.json(settings);
    } catch (error) {
        console.error("GET SETTINGS ERROR:", error);
        res.status(500).json({ message: "Server error" });
    }
};

exports.saveSettings = async (req, res) => {
    try {
        const data = { ...req.body };

        // If a file was uploaded, add its filename to the data
        if (req.file) {
            data.logo = req.file.filename;
        }

        await YardSettings.save(data);
        res.json({ message: "Settings saved successfully", logo: data.logo });
    } catch (error) {
        console.error("SAVE SETTINGS ERROR:", error);
        res.status(500).json({ message: "Server error" });
    }
};
