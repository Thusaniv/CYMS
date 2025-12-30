const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');

// GET /api/reports - returns summary, containers and invoices
router.get('/', reportController.getReport);

module.exports = router;
