const mongoose = require('mongoose');

const employerProfileSchema = new mongoose.Schema({
  companyName:    { type: String, required: true },
  country:        { type: String, enum: ['IN', 'PH'], default: 'IN' },

  // India fields
  companyPAN:     { type: String, uppercase: true, trim: true },
  companyTAN:     { type: String, uppercase: true, trim: true },
  state:          { type: String },
  defaultRegime:  { type: String, enum: ['new', 'old'], default: 'new' },
  financialYear:  { type: String, default: '2024-25' },

  // Philippines fields
  companyTIN:     { type: String, trim: true },   // BIR Tax Identification Number
  companySSS:     { type: String, trim: true },   // SSS Employer ID
  companyPhilHealth: { type: String, trim: true },
  companyPagIBIG: { type: String, trim: true },
  taxYear:        { type: String, default: '2024' },

  address:        { type: String },
}, { timestamps: true });

module.exports = mongoose.model('EmployerProfile', employerProfileSchema);
