const express = require('express');
const router = express.Router();
const {
  createEmployee, getAllEmployees, getEmployee,
  updateEmployee, deleteEmployee, switchRegime, generatePayslip, getPayslipHistory
} = require('../controllers/employeeController');

router.get('/', getAllEmployees);
router.post('/', createEmployee);
router.get('/:id', getEmployee);
router.put('/:id', updateEmployee);
router.delete('/:id', deleteEmployee);
router.post('/:id/switch-regime', switchRegime);
router.post('/:id/payslip', generatePayslip);
router.get('/:id/payslips', getPayslipHistory);

module.exports = router;
