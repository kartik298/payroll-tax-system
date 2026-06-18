const { calculateTax: calculateTaxIN } = require('./taxEngineIN');
const { calculateTaxPH }               = require('./taxEnginePH');

/**
 * Route to the correct tax engine based on employer country.
 * @param {object} emp     Employee plain object
 * @param {Array}  rules   Active TaxRule documents
 * @param {object} opts    { currentMonth, currentYear, alreadyDeducted, country }
 */
function calculateTax(emp, rules = [], opts = {}) {
  const country = opts.country || 'IN';
  if (country === 'PH') return calculateTaxPH(emp, rules, opts);
  return calculateTaxIN(emp, rules, opts);
}

module.exports = { calculateTax };
