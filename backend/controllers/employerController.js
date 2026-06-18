const EmployerProfile = require('../models/EmployerProfile');

const getProfile = async (req, res) => {
  try {
    const profile = await EmployerProfile.findOne();
    res.json({ success: true, data: profile || null });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const upsertProfile = async (req, res) => {
  try {
    const existing = await EmployerProfile.findOne();
    let profile;
    if (existing) {
      profile = await EmployerProfile.findByIdAndUpdate(existing._id, req.body, { returnDocument: 'after', runValidators: true });
    } else {
      profile = await EmployerProfile.create(req.body);
    }
    res.json({ success: true, data: profile });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

module.exports = { getProfile, upsertProfile };
