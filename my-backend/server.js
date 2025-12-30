const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

const authRoutes = require('./routes/auth');
const containerRoutes = require("./routes/containers");
const customerRoutes = require("./routes/customer");
const yardSettingsRoutes = require("./routes/yardSettingsRoutes");
const invoiceRoutes = require("./routes/invoices");
const pluggingRoutes = require("./routes/pluggings");
const dashboardRoutes = require("./routes/dashboard");
const reportsRoutes = require("./routes/reports");

dotenv.config();

const app = express();

app.use(cors({
  origin: "https://cyms.svg.lk",
  credentials: true
}));

app.use(express.json());

app.use('/api/auth', authRoutes);
app.use("/api/containers", containerRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/yard-settings", yardSettingsRoutes);
app.use("/api/invoices", invoiceRoutes);
app.use("/api/pluggings", pluggingRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/reports", reportsRoutes);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`API Server running on port ${PORT}`);
});
