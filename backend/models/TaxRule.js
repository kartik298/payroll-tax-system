const mongoose = require('mongoose');

const DEFAULT_RULES = [
  // ── India ────────────────────────────────────────────────────────────────
  { key: 'STANDARD_DEDUCTION_NEW',  label: 'Standard Deduction (New Regime)',  value: 75000,  type: 'amount',  regime: 'new',  country: 'IN', enabled: true,  description: 'Flat deduction under new regime (FY 2024-25)' },
  { key: 'STANDARD_DEDUCTION_OLD',  label: 'Standard Deduction (Old Regime)',  value: 50000,  type: 'amount',  regime: 'old',  country: 'IN', enabled: true,  description: 'Flat deduction under old regime' },
  { key: 'MAX_80C',                 label: 'Max 80C Deduction',                value: 150000, type: 'amount',  regime: 'old',  country: 'IN', enabled: true,  description: 'PF, ELSS, LIC, PPF etc.' },
  { key: 'MAX_80D',                 label: 'Max 80D Deduction',                value: 25000,  type: 'amount',  regime: 'old',  country: 'IN', enabled: true,  description: 'Health insurance premium' },
  { key: 'MAX_NPS_80CCD',           label: 'Max NPS 80CCD(1B)',                value: 50000,  type: 'amount',  regime: 'old',  country: 'IN', enabled: true,  description: 'Additional NPS contribution' },
  { key: 'HOME_LOAN_INTEREST_CAP',  label: 'Home Loan Interest Cap (Sec 24)', value: 200000, type: 'amount',  regime: 'old',  country: 'IN', enabled: true,  description: 'Self-occupied property interest deduction cap' },
  { key: 'HRA_EXEMPTION_ALLOWED',   label: 'HRA Exemption',                   value: 1,      type: 'toggle',  regime: 'old',  country: 'IN', enabled: true,  description: 'Allow HRA exemption claim' },
  { key: 'SURCHARGE_ENABLED',       label: 'Surcharge on High Income',        value: 1,      type: 'toggle',  regime: 'both', country: 'IN', enabled: true,  description: 'Apply surcharge for income > ₹50L' },

  // ── Philippines ───────────────────────────────────────────────────────────
  { key: 'PH_SSS_EMPLOYEE_RATE',          label: 'SSS Employee Rate (%)',           value: 4.5,   type: 'amount',  regime: 'both', country: 'PH', enabled: true,  description: 'Employee share of SSS contribution (RA 11199, 2023)' },
  { key: 'PH_SSS_EMPLOYER_RATE',          label: 'SSS Employer Rate (%)',           value: 9.5,   type: 'amount',  regime: 'both', country: 'PH', enabled: true,  description: 'Employer share of SSS contribution' },
  { key: 'PH_SSS_MSC_MIN',               label: 'SSS Min Monthly Salary Credit',   value: 4000,  type: 'amount',  regime: 'both', country: 'PH', enabled: true,  description: 'Minimum monthly salary credit for SSS' },
  { key: 'PH_SSS_MSC_MAX',               label: 'SSS Max Monthly Salary Credit',   value: 30000, type: 'amount',  regime: 'both', country: 'PH', enabled: true,  description: 'Maximum monthly salary credit for SSS (2023)' },
  { key: 'PH_PHILHEALTH_RATE',            label: 'PhilHealth Total Premium Rate (%)', value: 5,   type: 'amount',  regime: 'both', country: 'PH', enabled: true,  description: 'Total rate split 50/50 between employee & employer (2024)' },
  { key: 'PH_PHILHEALTH_MAX_SALARY',      label: 'PhilHealth Max Salary Basis',    value: 100000,type: 'amount',  regime: 'both', country: 'PH', enabled: true,  description: 'Monthly salary cap for PhilHealth premium computation' },
  { key: 'PH_PAGIBIG_EMPLOYEE_RATE',      label: 'Pag-IBIG Employee Rate (%)',     value: 2,     type: 'amount',  regime: 'both', country: 'PH', enabled: true,  description: 'Employee Pag-IBIG contribution rate (2% if salary > ₱1,500)' },
  { key: 'PH_PAGIBIG_SALARY_CAP',         label: 'Pag-IBIG Salary Cap',            value: 5000,  type: 'amount',  regime: 'both', country: 'PH', enabled: true,  description: 'Mandatory salary basis cap for Pag-IBIG (max ₱100/month)' },
  { key: 'PH_RICE_ALLOWANCE_EXEMPT',      label: 'Rice Allowance Exempt (Annual)', value: 24000, type: 'amount',  regime: 'both', country: 'PH', enabled: true,  description: 'De minimis: rice subsidy exempt up to ₱2,000/month' },
  { key: 'PH_UNIFORM_ALLOWANCE_EXEMPT',   label: 'Clothing/Uniform Exempt (Annual)',value: 6000, type: 'amount',  regime: 'both', country: 'PH', enabled: true,  description: 'De minimis: uniform/clothing allowance exempt ₱6,000/year' },
  { key: 'PH_13TH_MONTH_EXEMPT_CAP',      label: '13th Month Pay Exempt Cap',      value: 90000, type: 'amount',  regime: 'both', country: 'PH', enabled: true,  description: '13th month + other benefits exempt up to ₱90,000' },
];

const taxRuleSchema = new mongoose.Schema({
  key:         { type: String, required: true, unique: true },
  label:       { type: String, required: true },
  value:       { type: Number, required: true },
  type:        { type: String, enum: ['amount', 'toggle'], default: 'amount' },
  regime:      { type: String, enum: ['new', 'old', 'both'], default: 'both' },
  country:     { type: String, enum: ['IN', 'PH', 'ALL'], default: 'IN' },
  enabled:     { type: Boolean, default: true },
  description: { type: String },
}, { timestamps: true });

taxRuleSchema.statics.seed = async function () {
  for (const rule of DEFAULT_RULES) {
    await this.findOneAndUpdate({ key: rule.key }, rule, { upsert: true, returnDocument: 'after' });
  }
};

module.exports = mongoose.model('TaxRule', taxRuleSchema);
