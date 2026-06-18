import { useState } from 'react';
import { taxAPI } from '../services/api';
import { formatCurrency } from '../utils/format';
import toast from 'react-hot-toast';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const defaultForm = {
  taxRegime: 'new',
  basicSalary: '', hra: '', specialAllowance: '', transportAllowance: '',
  medicalAllowance: '', lta: '', otherAllowances: '',
  section80C: '', section80D: '', section80G: '', nps80CCD: '',
  homeLoanInterest: '', hraExemption: '',
};

const PIE_COLORS = ['#2563eb', '#16a34a', '#dc2626', '#9333ea'];

export default function TaxCalculator() {
  const [form, setForm] = useState(defaultForm);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  const calculate = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const r = await taxAPI.calculate(form);
      setResult(r.data.data);
    } catch {
      toast.error('Calculation failed');
    } finally {
      setLoading(false);
    }
  };

  const pieData = result ? [
    { name: 'Net Salary (Annual)', value: Math.round(result.netSalary * 12) },
    { name: 'Total Tax + Cess', value: Math.round(result.totalAnnualTax) },
  ] : [];

  return (
    <div className="page">
      <div className="page-header">
        <h1>Tax Calculator</h1>
        <p>FY 2024-25 — Old & New Regime</p>
      </div>

      <div className="calculator-layout">
        <form onSubmit={calculate} className="form-card">
          <div className="form-section">
            <h3 className="section-title">Tax Regime</h3>
            <div className="regime-toggle">
              {['new', 'old'].map(r => (
                <label key={r} className={`regime-option ${form.taxRegime === r ? 'active' : ''}`}>
                  <input type="radio" name="taxRegime" value={r} checked={form.taxRegime === r} onChange={handleChange} />
                  <span>{r === 'new' ? 'New Regime' : 'Old Regime'}</span>
                  <small>{r === 'new' ? 'Standard deduction ₹75,000' : 'Standard deduction ₹50,000 + other deductions'}</small>
                </label>
              ))}
            </div>
          </div>

          <div className="form-section">
            <h3 className="section-title">Monthly Income (₹)</h3>
            <div className="form-grid">
              {[
                ['Basic Salary', 'basicSalary'],['HRA', 'hra'],['Special Allowance', 'specialAllowance'],
                ['Transport Allowance', 'transportAllowance'],['Medical Allowance', 'medicalAllowance'],
                ['LTA', 'lta'],['Other Allowances', 'otherAllowances'],
              ].map(([label, name]) => (
                <div key={name} className="form-group">
                  <label className="form-label">{label}</label>
                  <input className="form-input" type="number" name={name} value={form[name]} onChange={handleChange} placeholder="0" />
                </div>
              ))}
            </div>
          </div>

          {form.taxRegime === 'old' && (
            <div className="form-section">
              <h3 className="section-title">Annual Deductions (₹)</h3>
              <div className="form-grid">
                {[
                  ['80C (max ₹1.5L)', 'section80C'],['80D (medical)', 'section80D'],
                  ['80G (donations)', 'section80G'],['NPS 80CCD', 'nps80CCD'],
                  ['Home Loan Interest', 'homeLoanInterest'],['HRA Exemption', 'hraExemption'],
                ].map(([label, name]) => (
                  <div key={name} className="form-group">
                    <label className="form-label">{label}</label>
                    <input className="form-input" type="number" name={name} value={form[name]} onChange={handleChange} placeholder="0" />
                  </div>
                ))}
              </div>
            </div>
          )}

          <button type="submit" className="btn btn-primary w-full" disabled={loading}>
            {loading ? 'Calculating…' : 'Calculate Tax'}
          </button>
        </form>

        {result && (
          <div className="results-panel">
            <div className="result-summary">
              <div className="result-row highlight">
                <span>Monthly Gross</span><strong>{formatCurrency(result.monthlyGross)}</strong>
              </div>
              <div className="result-row">
                <span>Annual Gross</span><span>{formatCurrency(result.grossSalary)}</span>
              </div>
              <div className="result-row deduction">
                <span>Total Deductions</span><span>- {formatCurrency(result.totalDeductions)}</span>
              </div>
              <div className="result-row highlight">
                <span>Taxable Income</span><strong>{formatCurrency(result.taxableIncome)}</strong>
              </div>

              <div className="divider" />

              <div className="result-row">
                <span>Income Tax</span><span>{formatCurrency(result.annualTax)}</span>
              </div>
              {result.surcharge > 0 && (
                <div className="result-row">
                  <span>Surcharge</span><span>{formatCurrency(result.surcharge)}</span>
                </div>
              )}
              <div className="result-row">
                <span>Health & Education Cess (4%)</span><span>{formatCurrency(result.healthEducationCess)}</span>
              </div>
              <div className="result-row highlight tax">
                <span>Total Annual Tax</span><strong>{formatCurrency(result.totalAnnualTax)}</strong>
              </div>
              <div className="result-row highlight tax">
                <span>Monthly TDS</span><strong>{formatCurrency(result.monthlyTds)}</strong>
              </div>

              <div className="divider" />

              <div className="result-row highlight net">
                <span>Monthly Net Salary</span><strong>{formatCurrency(result.netSalary)}</strong>
              </div>
            </div>

            {result.taxSlabBreakdown?.length > 0 && (
              <div className="slab-breakdown">
                <h3>Tax Slab Breakdown</h3>
                <table className="table">
                  <thead><tr><th>Slab</th><th>Amount</th><th>Rate</th><th>Tax</th></tr></thead>
                  <tbody>
                    {result.taxSlabBreakdown.map((s, i) => (
                      <tr key={i}>
                        <td>{s.slab}</td>
                        <td>{formatCurrency(s.taxableAmount)}</td>
                        <td>{s.rate}%</td>
                        <td>{formatCurrency(s.tax)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="chart-container">
              <h3>Income Split</h3>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, percent }) => `${(percent * 100).toFixed(1)}%`}>
                    {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i]} />)}
                  </Pie>
                  <Tooltip formatter={(v) => formatCurrency(v)} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
