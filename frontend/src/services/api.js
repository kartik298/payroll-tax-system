import axios from 'axios';

const api = axios.create({ baseURL: 'http://localhost:8000/api' });

export const employeeAPI = {
  getAll: () => api.get('/employees'),
  getById: (id) => api.get(`/employees/${id}`),
  create: (data) => api.post('/employees', data),
  update: (id, data) => api.put(`/employees/${id}`, data),
  delete: (id) => api.delete(`/employees/${id}`),
  switchRegime: (id, data) => api.post(`/employees/${id}/switch-regime`, data),
  generatePayslip: (id, data) => api.post(`/employees/${id}/payslip`, data),
  getPayslips: (id) => api.get(`/employees/${id}/payslips`),
};

export const taxAPI = {
  calculate: (data) => api.post('/tax/calculate', data),
};

export const employerAPI = {
  get: () => api.get('/employer'),
  save: (data) => api.post('/employer', data),
};

export const rulesAPI = {
  getAll: () => api.get('/rules'),
  update: (key, data) => api.put(`/rules/${key}`, data),
  reset: (key) => api.post(`/rules/${key}/reset`),
};
