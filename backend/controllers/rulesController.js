const TaxRule = require('../models/TaxRule');

const getRules = async (req, res) => {
  try {
    const rules = await TaxRule.find().sort({ regime: 1, key: 1 });
    res.json({ success: true, data: rules });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const updateRule = async (req, res) => {
  try {
    const rule = await TaxRule.findOneAndUpdate(
      { key: req.params.key },
      { value: req.body.value, enabled: req.body.enabled },
      { returnDocument: 'after', runValidators: true }
    );
    if (!rule) return res.status(404).json({ success: false, message: 'Rule not found' });
    res.json({ success: true, data: rule });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

const resetRule = async (req, res) => {
  try {
    // Re-seed defaults for this key
    await TaxRule.seed();
    const rule = await TaxRule.findOne({ key: req.params.key });
    res.json({ success: true, data: rule });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getRules, updateRule, resetRule };
