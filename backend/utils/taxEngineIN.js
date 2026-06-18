// Indian Income Tax Engine — FY 2024-25
// Supports: configurable rules, mid-year regime switch

const NEW_REGIME_SLABS = [
  { min: 0,       max: 300000,   rate: 0  },
  { min: 300001,  max: 700000,   rate: 5  },
  { min: 700001,  max: 1000000,  rate: 10 },
  { min: 1000001, max: 1200000,  rate: 15 },
  { min: 1200001, max: 1500000,  rate: 20 },
  { min: 1500001, max: Infinity, rate: 30 },
];

const OLD_REGIME_SLABS = [
  { min: 0,       max: 250000,   rate: 0  },
  { min: 250001,  max: 500000,   rate: 5  },
  { min: 500001,  max: 1000000,  rate: 20 },
  { min: 1000001, max: Infinity, rate: 30 },
];

// Convert DB rules array → plain object for easy lookup
function rulesMap(rules = []) {
  const map = {};
  for (const r of rules) map[r.key] = r;
  return map;
}

function ruleValue(map, key, fallback) {
  const r = map[key];
  if (!r || !r.enabled) return r?.type === 'toggle' ? 0 : fallback;
  return r.value;
}

function applySlabs(income, slabs) {
  const breakdown = [];
  let tax = 0;
  for (const slab of slabs) {
    if (income <= slab.min - 1) break;
    const taxable = Math.min(income, slab.max) - (slab.min - 1);
    const t = (taxable * slab.rate) / 100;
    if (taxable > 0) {
      breakdown.push({
        slab: slab.max === Infinity
          ? `Above ₹${(slab.min / 100000).toFixed(1)}L`
          : `₹${(slab.min / 100000).toFixed(1)}L – ₹${(slab.max / 100000).toFixed(1)}L`,
        taxableAmount: taxable,
        rate: slab.rate,
        tax: t,
      });
      tax += t;
    }
  }
  return { tax, breakdown };
}

function getSurcharge(income, tax, enabled) {
  if (!enabled) return 0;
  if (income <= 5000000)  return 0;
  if (income <= 10000000) return tax * 0.10;
  if (income <= 20000000) return tax * 0.15;
  if (income <= 50000000) return tax * 0.25;
  return tax * 0.37;
}

// calendar month → FY month index (April=1 … March=12)
function calToFyMonth(calMonth) {
  return calMonth >= 4 ? calMonth - 3 : calMonth + 9;
}

function computeForRegime(emp, regime, rules) {
  const rm = rulesMap(rules);
  const stdDed = regime === 'new'
    ? ruleValue(rm, 'STANDARD_DEDUCTION_NEW', 75000)
    : ruleValue(rm, 'STANDARD_DEDUCTION_OLD', 50000);

  const annualGross =
    (emp.basicSalary + emp.hra + emp.specialAllowance + emp.transportAllowance +
     emp.medicalAllowance + emp.lta + emp.otherAllowances) * 12;

  let taxable = annualGross - stdDed;
  const deductionsList = [{ label: 'Standard Deduction', amount: stdDed }];

  if (regime === 'old') {
    const d80C      = Math.min(emp.section80C  || 0, ruleValue(rm, 'MAX_80C',        150000));
    const d80D      = Math.min(emp.section80D  || 0, ruleValue(rm, 'MAX_80D',         25000));
    const dNPS      = Math.min(emp.nps80CCD    || 0, ruleValue(rm, 'MAX_NPS_80CCD',   50000));
    const dHomeLoan = Math.min(emp.homeLoanInterest || 0, ruleValue(rm, 'HOME_LOAN_INTEREST_CAP', 200000));
    const hraOk     = ruleValue(rm, 'HRA_EXEMPTION_ALLOWED', 1);
    const dHRA      = hraOk ? (emp.hraExemption || 0) : 0;
    const d80G      = emp.section80G || 0;

    const items = [
      ['Section 80C', d80C], ['Section 80D', d80D], ['NPS (80CCD)', dNPS],
      ['Home Loan Interest', dHomeLoan], ['HRA Exemption', dHRA], ['Section 80G', d80G],
    ];
    for (const [label, amt] of items) {
      if (amt > 0) { taxable -= amt; deductionsList.push({ label, amount: amt }); }
    }
  }

  taxable = Math.max(0, taxable);
  const slabs = regime === 'new' ? NEW_REGIME_SLABS : OLD_REGIME_SLABS;
  const { tax: baseTax, breakdown } = applySlabs(taxable, slabs);
  const surchargeEnabled = ruleValue(rm, 'SURCHARGE_ENABLED', 1);
  const surcharge = getSurcharge(taxable, baseTax, surchargeEnabled);
  const cess = (baseTax + surcharge) * 0.04;
  const totalAnnualTax = baseTax + surcharge + cess;

  return {
    grossSalary: annualGross,
    monthlyGross: annualGross / 12,
    standardDeduction: stdDed,
    totalDeductions: annualGross - taxable,
    deductionsList,
    taxableIncome: taxable,
    annualTax: baseTax,
    surcharge,
    healthEducationCess: cess,
    totalAnnualTax,
    taxSlabBreakdown: breakdown,
  };
}

/**
 * Main entry point.
 * @param {object} emp         Employee document (plain object)
 * @param {Array}  rules       Array of TaxRule documents from DB
 * @param {object} opts        { currentMonth, currentYear, alreadyDeducted }
 *                             currentMonth/Year = payslip period (calendar)
 *                             alreadyDeducted   = total TDS collected so far this FY
 */
function calculateTax(emp, rules = [], opts = {}) {
  const { currentMonth, currentYear, alreadyDeducted = 0 } = opts;

  // Check for a mid-year switch in this FY
  const switchRecord = (emp.regimeSwitchHistory || [])
    .filter(s => s.financialYear === emp.financialYear)
    .sort((a, b) => a.fyMonthIndex - b.fyMonthIndex)
    .pop(); // take the latest switch in this FY

  let result;

  if (!switchRecord) {
    // ── No switch: straight calculation ──────────────────────────────────
    const base = computeForRegime(emp, emp.taxRegime, rules);
    const monthlyTds = base.totalAnnualTax / 12;
    result = {
      ...base,
      monthlyTds,
      netSalary: base.monthlyGross - monthlyTds,
      isMidYearSwitch: false,
    };
  } else {
    // ── Mid-year switch ───────────────────────────────────────────────────
    // fyMonthIndex: 1=April … 12=March
    // Months 1..(switchAt-1)  → fromRegime
    // Months switchAt..12     → toRegime  (current regime)
    const switchAt = switchRecord.fyMonthIndex;
    const monthsBefore = switchAt - 1;
    const monthsAfter  = 12 - monthsBefore;

    const before = computeForRegime(emp, switchRecord.fromRegime, rules);
    const after  = computeForRegime(emp, switchRecord.toRegime,   rules);

    const taxBefore = (before.totalAnnualTax / 12) * monthsBefore;
    const taxAfter  = (after.totalAnnualTax  / 12) * monthsAfter;
    const totalAnnualTax = taxBefore + taxAfter;

    // For remaining months from currentMonth onwards, spread un-collected TDS
    let monthlyTds;
    if (currentMonth && currentYear) {
      const currentFyMonth = calToFyMonth(currentMonth);
      const remainingMonths = Math.max(1, 13 - currentFyMonth);
      monthlyTds = Math.max(0, (totalAnnualTax - alreadyDeducted) / remainingMonths);
    } else {
      monthlyTds = totalAnnualTax / 12;
    }

    const activeBase = computeForRegime(emp, emp.taxRegime, rules);

    result = {
      ...activeBase,
      totalAnnualTax,
      annualTax: after.annualTax, // for display, show current-regime tax
      surcharge: after.surcharge,
      healthEducationCess: after.healthEducationCess,
      monthlyTds,
      netSalary: activeBase.monthlyGross - monthlyTds,
      isMidYearSwitch: true,
      switchDetails: {
        fromRegime:    switchRecord.fromRegime,
        toRegime:      switchRecord.toRegime,
        switchAtFyMonth: switchAt,
        monthsBefore,
        monthsAfter,
        taxBeforeSwitch: taxBefore,
        taxAfterSwitch:  taxAfter,
      },
    };
  }

  return result;
}

module.exports = { calculateTax, computeForRegime };
