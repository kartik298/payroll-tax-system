// Philippines Payroll Tax Engine
// Laws: TRAIN Law (RA 10963) BIR tax, SSS RA 11199, PhilHealth RA 11223, Pag-IBIG RA 9679
// Rates as of 2024

// ─── BIR TRAIN Law — Annual Income Tax Slabs ──────────────────────────────
// Base tax + rate on excess over the lower bound
const BIR_SLABS = [
  { min: 0,        max: 250000,   rate: 0,  base: 0       },
  { min: 250001,   max: 400000,   rate: 15, base: 0        },
  { min: 400001,   max: 800000,   rate: 20, base: 22500    },
  { min: 800001,   max: 2000000,  rate: 25, base: 102500   },
  { min: 2000001,  max: 8000000,  rate: 30, base: 402500   },
  { min: 8000001,  max: Infinity, rate: 35, base: 2202500  },
];

function ruleVal(map, key, fallback) {
  const r = map[key];
  if (!r || !r.enabled) return r?.type === 'toggle' ? 0 : fallback;
  return r.value;
}

function rulesMap(rules = []) {
  const m = {};
  for (const r of rules) m[r.key] = r;
  return m;
}

function applyBIRSlabs(annualTaxable) {
  if (annualTaxable <= 0) return { tax: 0, breakdown: [] };
  const breakdown = [];
  let tax = 0;

  for (const slab of BIR_SLABS) {
    if (annualTaxable <= slab.min) break;
    const excess = annualTaxable - slab.min;
    const t = slab.base + (excess * slab.rate) / 100;
    breakdown.push({
      slab: slab.max === Infinity
        ? `Above ₱${(slab.min / 1000).toFixed(0)}K`
        : `₱${(slab.min / 1000).toFixed(0)}K – ₱${(slab.max / 1000).toFixed(0)}K`,
      taxableAmount: Math.min(annualTaxable - slab.min, slab.max - slab.min),
      rate: slab.rate,
      tax: t,
    });
    tax = t; // TRAIN slabs are cumulative — take the LAST matched slab's total
  }
  return { tax, breakdown };
}

/**
 * Compute SSS, PhilHealth, Pag-IBIG contributions (monthly amounts).
 */
function computeMandatoryContributions(monthlyBasic, rm) {
  // ── SSS ──────────────────────────────────────────────────────────────────
  const sssEmployeeRate = ruleVal(rm, 'PH_SSS_EMPLOYEE_RATE', 4.5) / 100;
  const sssEmployerRate = ruleVal(rm, 'PH_SSS_EMPLOYER_RATE', 9.5) / 100;
  const sssMSCMax       = ruleVal(rm, 'PH_SSS_MSC_MAX', 30000);
  const sssMSCMin       = ruleVal(rm, 'PH_SSS_MSC_MIN', 4000);
  const msc             = Math.min(Math.max(monthlyBasic, sssMSCMin), sssMSCMax);
  const sssEmployee     = msc * sssEmployeeRate;
  const sssEmployer     = msc * sssEmployerRate;

  // ── PhilHealth ───────────────────────────────────────────────────────────
  const phRate    = ruleVal(rm, 'PH_PHILHEALTH_RATE', 5) / 100;
  const phMaxMSC  = ruleVal(rm, 'PH_PHILHEALTH_MAX_SALARY', 100000);
  const phBase    = Math.min(monthlyBasic, phMaxMSC);
  const phTotal   = phBase * phRate;
  const phEmployee = phTotal / 2;
  const phEmployer = phTotal / 2;

  // ── Pag-IBIG (HDMF) ──────────────────────────────────────────────────────
  const pagibigRate    = ruleVal(rm, 'PH_PAGIBIG_EMPLOYEE_RATE', 2) / 100;
  const pagibigCapSalary = ruleVal(rm, 'PH_PAGIBIG_SALARY_CAP', 5000);
  const pagibigBase    = Math.min(monthlyBasic, pagibigCapSalary);
  const pagibigRateActual = monthlyBasic <= 1500 ? 0.01 : pagibigRate;
  const pagibigEmployee = pagibigBase * pagibigRateActual;  // max 100 PHP
  const pagibigEmployer = pagibigBase * 0.02;

  return {
    sssEmployee, sssEmployer,
    phEmployee, phEmployer,
    pagibigEmployee, pagibigEmployer,
  };
}

/**
 * Main Philippines tax calculation.
 * @param {object} emp     Employee document
 * @param {Array}  rules   TaxRule documents from DB
 * @param {object} opts    { currentMonth, currentYear, alreadyDeducted }
 */
function calculateTaxPH(emp, rules = [], opts = {}) {
  const rm = rulesMap(rules);
  const { alreadyDeducted = 0, currentMonth, currentYear } = opts;

  // Monthly gross = basic + all allowances
  const monthlyBasic = emp.basicSalary || 0;
  const monthlyAllowances =
    (emp.riceAllowance || 0) +
    (emp.clothingAllowance || 0) / 12 +
    (emp.transportAllowance || 0) +
    (emp.medicalAllowance || 0) +
    (emp.otherAllowances || 0);
  const monthlyGross = monthlyBasic + monthlyAllowances;

  // ── Mandatory contributions (monthly) ────────────────────────────────────
  const contrib = computeMandatoryContributions(monthlyBasic, rm);

  // ── Non-taxable de minimis (annual caps) ─────────────────────────────────
  const riceExemptAnnual     = ruleVal(rm, 'PH_RICE_ALLOWANCE_EXEMPT',   24000); // 2000/mo
  const uniformExemptAnnual  = ruleVal(rm, 'PH_UNIFORM_ALLOWANCE_EXEMPT', 6000);
  const thirteenthMonthCap   = ruleVal(rm, 'PH_13TH_MONTH_EXEMPT_CAP',  90000);

  const actualRiceAnnual     = Math.min((emp.riceAllowance || 0) * 12, riceExemptAnnual);
  const actualUniformAnnual  = Math.min(emp.clothingAllowance || 0, uniformExemptAnnual);
  const thirteenthMonth      = monthlyBasic; // 13th month pay = 1 month basic
  const thirteenthExempt     = Math.min(thirteenthMonth, thirteenthMonthCap);

  // ── Annual taxable income ─────────────────────────────────────────────────
  const annualGross = monthlyGross * 12;
  const annualMandatoryContrib =
    (contrib.sssEmployee + contrib.phEmployee + contrib.pagibigEmployee) * 12;

  const totalNonTaxable = actualRiceAnnual + actualUniformAnnual + thirteenthExempt + annualMandatoryContrib;
  const taxableIncome   = Math.max(0, annualGross - totalNonTaxable);

  const deductionsList = [
    { label: 'SSS (employee)',      amount: contrib.sssEmployee  * 12 },
    { label: 'PhilHealth (employee)', amount: contrib.phEmployee * 12 },
    { label: 'Pag-IBIG (employee)', amount: contrib.pagibigEmployee * 12 },
  ];
  if (actualRiceAnnual  > 0) deductionsList.push({ label: 'Rice Allowance (exempt)',    amount: actualRiceAnnual });
  if (actualUniformAnnual > 0) deductionsList.push({ label: 'Clothing Allowance (exempt)', amount: actualUniformAnnual });
  if (thirteenthExempt  > 0) deductionsList.push({ label: '13th Month Pay (exempt)',   amount: thirteenthExempt });

  // ── BIR Income Tax ────────────────────────────────────────────────────────
  const { tax: annualBIRTax, breakdown } = applyBIRSlabs(taxableIncome);

  // ── Monthly TDS (withholding tax) — re-project if partial year ───────────
  let monthlyTds = annualBIRTax / 12;
  if (currentMonth && currentYear) {
    // fyMonth for PH is January-based (Jan=1)
    const remainingMonths = Math.max(1, 13 - currentMonth);
    monthlyTds = Math.max(0, (annualBIRTax - alreadyDeducted) / remainingMonths);
  }

  const totalMonthlyDeductions =
    contrib.sssEmployee + contrib.phEmployee + contrib.pagibigEmployee + monthlyTds;

  return {
    country: 'PH',
    grossSalary: annualGross,
    monthlyGross,
    totalDeductions: totalNonTaxable,
    deductionsList,
    taxableIncome,
    annualTax: annualBIRTax,
    totalAnnualTax: annualBIRTax,
    surcharge: 0,
    healthEducationCess: 0,
    monthlyTds,
    taxSlabBreakdown: breakdown,
    netSalary: monthlyGross - totalMonthlyDeductions,
    standardDeduction: 0,
    isMidYearSwitch: false,

    // PH-specific extras
    contributions: {
      sssEmployee:     contrib.sssEmployee,
      sssEmployer:     contrib.sssEmployer,
      phEmployee:      contrib.phEmployee,
      phEmployer:      contrib.phEmployer,
      pagibigEmployee: contrib.pagibigEmployee,
      pagibigEmployer: contrib.pagibigEmployer,
    },
    thirteenthMonthPay: thirteenthMonth,
    thirteenthExempt,
  };
}

module.exports = { calculateTaxPH };
