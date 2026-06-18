const Employee = require('../models/Employee');
const Payroll = require('../models/Payroll');
const TaxRule = require('../models/TaxRule');
const EmployerProfile = require('../models/EmployerProfile');
const { calculateTax } = require('../utils/taxEngine');

async function getEmployerCountry() {
  const profile = await EmployerProfile.findOne().lean();
  return profile?.country || 'IN';
}

function calToFyMonth(m) { return m >= 4 ? m - 3 : m + 9; }

const createEmployee = async (req, res) => {
  try {
    const employee = await Employee.create(req.body);
    res.status(201).json({ success: true, data: employee });
  } catch (error) {
    if (error.code === 11000)
      return res.status(400).json({ success: false, message: 'Employee ID already exists' });
    res.status(400).json({ success: false, message: error.message });
  }
};

const getAllEmployees = async (req, res) => {
  try {
    const employees = await Employee.find().sort({ createdAt: -1 });
    res.json({ success: true, data: employees });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getEmployee = async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id);
    if (!employee) return res.status(404).json({ success: false, message: 'Employee not found' });
    res.json({ success: true, data: employee });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const updateEmployee = async (req, res) => {
  try {
    const employee = await Employee.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!employee) return res.status(404).json({ success: false, message: 'Employee not found' });
    res.json({ success: true, data: employee });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const deleteEmployee = async (req, res) => {
  try {
    const employee = await Employee.findByIdAndDelete(req.params.id);
    if (!employee) return res.status(404).json({ success: false, message: 'Employee not found' });
    await Payroll.deleteMany({ employeeId: req.params.id });
    res.json({ success: true, message: 'Employee deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// POST /employees/:id/switch-regime
const switchRegime = async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id);
    if (!employee) return res.status(404).json({ success: false, message: 'Employee not found' });

    const { toRegime, effectiveMonth, effectiveYear, note } = req.body;

    if (toRegime === employee.taxRegime)
      return res.status(400).json({ success: false, message: 'Employee is already on this regime' });

    const fyMonthIndex = calToFyMonth(effectiveMonth);

    // Prevent duplicate switch in same FY at same month
    const duplicate = employee.regimeSwitchHistory.find(
      s => s.financialYear === employee.financialYear && s.fyMonthIndex === fyMonthIndex
    );
    if (duplicate)
      return res.status(400).json({ success: false, message: 'A regime switch already exists for this month in the FY' });

    employee.regimeSwitchHistory.push({
      fromRegime:    employee.taxRegime,
      toRegime,
      effectiveMonth,
      effectiveYear,
      fyMonthIndex,
      financialYear: employee.financialYear,
      note: note || '',
    });
    employee.taxRegime = toRegime;
    await employee.save();

    res.json({ success: true, data: employee, message: `Regime switched to ${toRegime} from ${effectiveMonth}/${effectiveYear}` });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const generatePayslip = async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id);
    if (!employee) return res.status(404).json({ success: false, message: 'Employee not found' });

    const { month, year } = req.body;

    // Load employer country + active rules (filtered by country)
    const country = employee.country || await getEmployerCountry();
    const rules = await TaxRule.find({ enabled: true, $or: [{ country }, { country: 'ALL' }] });

    // Sum TDS already deducted this year (before this month)
    const fyStart = country === 'PH'
      ? parseInt((employee.taxYear || '2024'))
      : (employee.financialYear?.startsWith('20') ? parseInt(employee.financialYear.split('-')[0]) : 2024);
    const fyStartMonth = country === 'PH' ? 1 : 4; // PH: Jan, IN: Apr
    const prevPayslips = await Payroll.find({
      employeeId: employee._id,
      year: fyStart,
      month: { $gte: fyStartMonth, $lt: month },
    });
    const alreadyDeducted = prevPayslips.reduce((s, p) => s + (p.monthlyTds || 0), 0);

    const taxData = calculateTax(employee.toObject(), rules, { currentMonth: month, currentYear: year, alreadyDeducted, country });

    const payroll = await Payroll.findOneAndUpdate(
      { employeeId: employee._id, month, year },
      {
        employeeId: employee._id,
        month,
        year,
        financialYear: employee.financialYear,
        grossSalary: taxData.grossSalary,
        standardDeduction: taxData.standardDeduction,
        totalDeductions: taxData.totalDeductions,
        taxableIncome: taxData.taxableIncome,
        annualTax: taxData.annualTax,
        surcharge: taxData.surcharge,
        healthEducationCess: taxData.healthEducationCess,
        totalAnnualTax: taxData.totalAnnualTax,
        monthlyTds: taxData.monthlyTds,
        taxSlabBreakdown: taxData.taxSlabBreakdown,
        netSalary: taxData.netSalary,
      },
      { upsert: true, returnDocument: 'after' }
    );

    res.json({ success: true, data: { employee, payroll, taxBreakdown: taxData } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getPayslipHistory = async (req, res) => {
  try {
    const records = await Payroll.find({ employeeId: req.params.id })
      .populate('employeeId')
      .sort({ year: -1, month: -1 });
    res.json({ success: true, data: records });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  createEmployee, getAllEmployees, getEmployee, updateEmployee,
  deleteEmployee, switchRegime, generatePayslip, getPayslipHistory,
};
