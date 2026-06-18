const mongoose = require('mongoose');

const payrollSchema = new mongoose.Schema({
  employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
  month: { type: Number, required: true, min: 1, max: 12 },
  year: { type: Number, required: true },
  financialYear: { type: String, required: true },

  grossSalary: { type: Number, required: true },
  standardDeduction: { type: Number, default: 0 },
  totalDeductions: { type: Number, default: 0 },
  taxableIncome: { type: Number, required: true },

  annualTax: { type: Number, default: 0 },
  surcharge: { type: Number, default: 0 },
  healthEducationCess: { type: Number, default: 0 },
  totalAnnualTax: { type: Number, default: 0 },
  monthlyTds: { type: Number, default: 0 },

  taxSlabBreakdown: [{ slab: String, taxableAmount: Number, rate: Number, tax: Number }],
  netSalary: { type: Number, required: true },
}, { timestamps: true });

module.exports = mongoose.model('Payroll', payrollSchema);
