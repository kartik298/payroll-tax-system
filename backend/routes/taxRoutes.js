const express = require('express');
const router = express.Router();
const { calculateTaxPreview } = require('../controllers/taxController');

router.post('/calculate', calculateTaxPreview);

module.exports = router;
