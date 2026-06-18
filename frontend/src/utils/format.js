export const formatCurrency = (amount) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount || 0);

export const formatNumber = (n) =>
  new Intl.NumberFormat('en-IN').format(Math.round(n || 0));

export const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export const FINANCIAL_YEARS = ['2024-25', '2025-26', '2026-27'];

export const DEPARTMENTS = [
  'Engineering', 'Finance', 'HR', 'Marketing', 'Operations', 'Sales', 'Legal', 'Admin'
];
