const mongoose = require('mongoose');

const employeeSchema = new mongoose.Schema({
  name:         { type: String, required: true, trim: true },
  employeeId:   { type: String, required: true, unique: true, trim: true },
  designation:  { type: String, required: true },
  department:   { type: String, required: true },
  country:      { type: String, enum: ['IN', 'PH'], default: 'IN' },

  // ── India fields ─────────────────────────────────────────────────────────
  pan:            { type: String, trim: true, uppercase: true },
  financialYear:  { type: String, default: '2024-25' },
  taxRegime:      { type: String, enum: ['new', 'old'], default: 'new' },

  // India monthly salary components
  hra:                { type: Number, default: 0 },
  specialAllowance:   { type: Number, default: 0 },
  lta:                { type: Number, default: 0 },

  // India old-regime annual deductions
  section80C:         { type: Number, default: 0 },
  section80D:         { type: Number, default: 0 },
  section80G:         { type: Number, default: 0 },
  nps80CCD:           { type: Number, default: 0 },
  homeLoanInterest:   { type: Number, default: 0 },
  hraExemption:       { type: Number, default: 0 },

  // India mid-year regime switch history
  regimeSwitchHistory: [{
    fromRegime:    { type: String, enum: ['new', 'old'] },
    toRegime:      { type: String, enum: ['new', 'old'] },
    effectiveMonth: { type: Number, min: 1, max: 12 },
    effectiveYear:  { type: Number },
    fyMonthIndex:   { type: Number, min: 1, max: 12 },
    financialYear:  { type: String },
    note:           { type: String },
    switchedAt:     { type: Date, default: Date.now },
  }],

  // ── Philippines fields ────────────────────────────────────────────────────
  tin:                { type: String, trim: true },   // BIR TIN
  sssNumber:          { type: String, trim: true },
  philHealthNumber:   { type: String, trim: true },
  pagIbigNumber:      { type: String, trim: true },
  taxYear:            { type: String, default: '2024' },

  // PH monthly de minimis allowances
  riceAllowance:      { type: Number, default: 0 },   // up to 2,000/mo exempt
  clothingAllowance:  { type: Number, default: 0 },   // annual, up to 6,000 exempt

  // ── Shared salary fields (both countries) ────────────────────────────────
  basicSalary:        { type: Number, required: true },
  transportAllowance: { type: Number, default: 0 },
  medicalAllowance:   { type: Number, default: 0 },
  otherAllowances:    { type: Number, default: 0 },
}, { timestamps: true });

module.exports = mongoose.model('Employee', employeeSchema);
