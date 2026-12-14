const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const initDb = require('./config/initDb');

const authRoutes = require('./routes/auth');
const containerRoutes = require("./routes/containers");
const customerRoutes = require("./routes/customer");
const yardSettingsRoutes = require("./routes/yardSettingsRoutes");
const invoiceRoutes = require("./routes/invoices");
const pluggingRoutes = require("./routes/pluggings");
const dashboardRoutes = require("./routes/dashboard");
const reportsRoutes = require("./routes/reports");
const adminRoutes = require("./routes/admin");
const warehouseRoutes = require("./routes/warehouse");

dotenv.config();
initDb();

const app = express();

const allowedOrigins = [
  "https://cyms.svg.lk",
  "https://aptraders.svg.lk",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  process.env.CORS_ORIGIN,
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error("Not allowed by CORS"));
    }
  },
  credentials: true
}));

app.use(express.json({ limit: '5mb' }));

app.use('/api/auth', authRoutes);
app.use("/api/containers", containerRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/yard-settings", yardSettingsRoutes);
app.use("/api/invoices", invoiceRoutes);
app.use("/api/pluggings", pluggingRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/reports", reportsRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/warehouse", warehouseRoutes);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`API Server running on port ${PORT}`);
});

module.exports = app;
