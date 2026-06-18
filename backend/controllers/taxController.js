const TaxRule = require('../models/TaxRule');
const EmployerProfile = require('../models/EmployerProfile');
const { calculateTax } = require('../utils/taxEngine');

const calculateTaxPreview = async (req, res) => {
  try {
    const profile = await EmployerProfile.findOne().lean();
    const country = req.body.country || profile?.country || 'IN';
    const rules = await TaxRule.find({ enabled: true, $or: [{ country }, { country: 'ALL' }] });
    const result = calculateTax(req.body, rules, { country });
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

module.exports = { calculateTaxPreview };
