const express = require('express');
const router = express.Router();
const { getRules, updateRule, resetRule } = require('../controllers/rulesController');

router.get('/', getRules);
router.put('/:key', updateRule);
router.post('/:key/reset', resetRule);

module.exports = router;
