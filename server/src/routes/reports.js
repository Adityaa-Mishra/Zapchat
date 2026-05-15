const express = require('express');
const { createReport, getReports } = require('../controllers/reportController');
const { createReportSchema } = require('../validators/reportValidators');
const { validate } = require('../middleware/validateMiddleware');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect);
router.post('/', validate(createReportSchema), createReport);
router.get('/', getReports);

module.exports = router;
