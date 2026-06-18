import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeftRight } from 'lucide-react';
import { employeeAPI } from '../services/api';
import { formatCurrency, MONTHS } from '../utils/format';

function SwitchRegimeModal({ employee, onClose, onDone }) {
  const [toRegime, setToRegime] = useState(employee.taxRegime === 'new' ? 'old' : 'new');
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setLoading(true);
    try {
      const r = await employeeAPI.switchRegime(employee._id, {
        toRegime,
        effectiveMonth: month,
        effectiveYear: year,
        note,
      });
      toast.success(r.data.message);
      onDone(r.data.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Switch failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h2 className="modal-title">Mid-Year Regime Switch</h2>
        <p className="modal-sub">
          Current regime: <strong>{employee.taxRegime.toUpperCase()}</strong>
        </p>

        <div className="form-section" style={{ marginTop: '1rem' }}>
          <div className="regime-toggle">
            {['new', 'old'].filter(r => r !== employee.taxRegime).map(r => (
              <label key={r} className={`regime-option ${toRegime === r ? 'active' : ''}`}>
                <input type="radio" value={r} checked={toRegime === r} onChange={() => setToRegime(r)} />
                <span>Switch to {r === 'new' ? 'New Regime' : 'Old Regime'}</span>
                <small>{r === 'new' ? 'Std deduction ₹75k, lower rates' : 'Std deduction ₹50k + 80C/D/NPS deductions'}</small>
              </label>
            ))}
          </div>
        </div>

        <div className="form-grid" style={{ marginTop: '1rem' }}>
          <div className="form-group">
            <label className="form-label">Effective From Month</label>
            <select className="form-input" value={month} onChange={e => setMonth(+e.target.value)}>
              {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Year</label>
            <select className="form-input" value={year} onChange={e => setYear(+e.target.value)}>
              {[2024, 2025, 2026].map(y => <option key={y}>{y}</option>)}
            </select>
          </div>
        </div>

        <div className="form-group" style={{ marginTop: '1rem' }}>
          <label className="form-label">Reason / Note (optional)</label>
          <input className="form-input" value={note} onChange={e => setNote(e.target.value)} placeholder="e.g. Employee opted for home loan deduction" />
        </div>

        <div className="info-box" style={{ marginTop: '1rem' }}>
          <strong>How TDS adjusts:</strong> Months before switch use the old regime tax share.
          Months from the switch onwards spread the remaining tax for the year proportionally.
        </div>

        <div className="form-actions" style={{ marginTop: '1.5rem' }}>
          <button className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={submit} disabled={loading}>
            {loading ? 'Switching…' : 'Confirm Switch'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function EmployeeDetail() {
  const { id } = useParams();
  const [employee, setEmployee] = useState(null);
  const [payslips, setPayslips] = useState([]);
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());
  const [payslip, setPayslip] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [showSwitch, setShowSwitch] = useState(false);

  const load = () => {
    employeeAPI.getById(id).then(r => setEmployee(r.data.data));
    employeeAPI.getPayslips(id).then(r => setPayslips(r.data.data || []));
  };

  useEffect(load, [id]);

  const generate = async () => {
    setGenerating(true);
    try {
      const r = await employeeAPI.generatePayslip(id, { month, year });
      setPayslip(r.data.data);
      toast.success('Payslip generated');
    } catch {
      toast.error('Failed to generate payslip');
    } finally {
      setGenerating(false);
    }
  };

  if (!employee) return <div className="loading">Loading…</div>;

  const gross = employee.basicSalary + employee.hra + employee.specialAllowance +
    employee.transportAllowance + employee.medicalAllowance + employee.lta + employee.otherAllowances;

  const switchHistory = (employee.regimeSwitchHistory || [])
    .filter(s => s.financialYear === employee.financialYear)
    .sort((a, b) => a.fyMonthIndex - b.fyMonthIndex);

  return (
    <div className="page">
      {showSwitch && (
        <SwitchRegimeModal
          employee={employee}
          onClose={() => setShowSwitch(false)}
          onDone={updated => { setEmployee(updated); setShowSwitch(false); }}
        />
      )}

      <div className="page-header">
        <div>
          <h1>{employee.name}</h1>
          <p>{employee.designation} · {employee.department} · <code>{employee.employeeId}</code></p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn btn-outline" onClick={() => setShowSwitch(true)}>
            <ArrowLeftRight size={15} /> Switch Regime
          </button>
          <Link to={`/employees/${id}/edit`} className="btn btn-outline">Edit</Link>
        </div>
      </div>

      {/* Regime badge + switch history */}
      <div className="card" style={{ padding: '1rem 1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <span className={`badge ${employee.taxRegime === 'new' ? 'badge-blue' : 'badge-orange'}`} style={{ fontSize: '0.8rem', padding: '4px 12px' }}>
            {employee.taxRegime.toUpperCase()} REGIME
          </span>
          <span style={{ color: '#64748b', fontSize: '0.85rem' }}>FY {employee.financialYear}</span>
          {switchHistory.length > 0 && (
            <span style={{ color: '#9333ea', fontSize: '0.8rem', fontWeight: 600 }}>
              Mid-year switch active — TDS auto-adjusted
            </span>
          )}
        </div>
        {switchHistory.length > 0 && (
          <div style={{ marginTop: '0.75rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {switchHistory.map((s, i) => (
              <div key={i} className="switch-tag">
                {s.fromRegime.toUpperCase()} → {s.toRegime.toUpperCase()} effective {MONTHS[s.effectiveMonth - 1]} {s.effectiveYear}
                {s.note && <span style={{ color: '#94a3b8' }}> · {s.note}</span>}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="detail-grid">
        <div className="card">
          <h2 className="card-title">Salary Components</h2>
          <div className="salary-rows">
            {[
              ['Basic Salary', employee.basicSalary],
              ['HRA', employee.hra],
              ['Special Allowance', employee.specialAllowance],
              ['Transport Allowance', employee.transportAllowance],
              ['Medical Allowance', employee.medicalAllowance],
              ['LTA', employee.lta],
              ['Other Allowances', employee.otherAllowances],
            ].filter(([, v]) => v > 0).map(([label, val]) => (
              <div key={label} className="salary-row">
                <span>{label}</span><span>{formatCurrency(val)}/mo</span>
              </div>
            ))}
            <div className="salary-row total">
              <strong>Total Gross</strong><strong>{formatCurrency(gross)}/mo</strong>
            </div>
          </div>
        </div>

        <div className="card">
          <h2 className="card-title">Generate Payslip</h2>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Month</label>
              <select className="form-input" value={month} onChange={e => setMonth(+e.target.value)}>
                {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Year</label>
              <select className="form-input" value={year} onChange={e => setYear(+e.target.value)}>
                {[2024, 2025, 2026].map(y => <option key={y}>{y}</option>)}
              </select>
            </div>
          </div>
          <button className="btn btn-primary w-full mt-4" onClick={generate} disabled={generating}>
            {generating ? 'Generating…' : 'Generate Payslip'}
          </button>
        </div>
      </div>

      {payslip && (
        <div className="card payslip" id="payslip-print">
          <div className="payslip-header">
            <div>
              <h2>PAYSLIP</h2>
              <p>{MONTHS[payslip.payroll.month - 1]} {payslip.payroll.year} · FY {payslip.payroll.financialYear}</p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
              <span className={`badge ${employee.taxRegime === 'new' ? 'badge-blue' : 'badge-orange'}`}>
                {employee.taxRegime.toUpperCase()} REGIME
              </span>
              {payslip.taxBreakdown.isMidYearSwitch && (
                <span className="badge" style={{ background: '#f3e8ff', color: '#7e22ce' }}>MID-YEAR SWITCH</span>
              )}
            </div>
          </div>

          {payslip.taxBreakdown.isMidYearSwitch && (
            <div className="info-box">
              <strong>Mid-year switch applied.</strong> {payslip.taxBreakdown.switchDetails.monthsBefore} months at {payslip.taxBreakdown.switchDetails.fromRegime} regime,{' '}
              {payslip.taxBreakdown.switchDetails.monthsAfter} months at {payslip.taxBreakdown.switchDetails.toRegime} regime.
              TDS this month reflects re-projected annual liability.
            </div>
          )}

          <div className="payslip-body">
            <div>
              <h4>Earnings</h4>
              {[
                ['Basic Salary', employee.basicSalary],
                ['HRA', employee.hra],
                ['Special Allowance', employee.specialAllowance],
                ['Transport Allowance', employee.transportAllowance],
                ['Medical Allowance', employee.medicalAllowance],
                ['LTA', employee.lta],
                ['Other Allowances', employee.otherAllowances],
              ].filter(([, v]) => v > 0).map(([l, v]) => (
                <div key={l} className="ps-row"><span>{l}</span><span>{formatCurrency(v)}</span></div>
              ))}
              <div className="ps-row total"><strong>Gross</strong><strong>{formatCurrency(payslip.taxBreakdown.monthlyGross)}</strong></div>
            </div>

            <div>
              <h4>Deductions</h4>
              {payslip.taxBreakdown.deductionsList?.map(d => (
                <div key={d.label} className="ps-row">
                  <span>{d.label}</span><span>- {formatCurrency(d.amount / 12)}/mo</span>
                </div>
              ))}
              <div className="ps-row"><span>TDS (Monthly)</span><span>- {formatCurrency(payslip.taxBreakdown.monthlyTds)}</span></div>
              <div className="ps-row total">
                <strong>Net Salary</strong>
                <strong className="net">{formatCurrency(payslip.taxBreakdown.netSalary)}</strong>
              </div>
            </div>
          </div>

          <div className="payslip-footer">
            <div><small>Annual Tax</small><strong>{formatCurrency(payslip.taxBreakdown.totalAnnualTax)}</strong></div>
            <div><small>Taxable Income</small><strong>{formatCurrency(payslip.taxBreakdown.taxableIncome)}</strong></div>
            <div><small>PAN</small><strong>{employee.pan || 'N/A'}</strong></div>
          </div>

          <button className="btn btn-outline mt-4" onClick={() => window.print()}>Print Payslip</button>
        </div>
      )}

      {payslips.length > 0 && (
        <div className="card mt-4">
          <h2 className="card-title">Payslip History</h2>
          <table className="table">
            <thead><tr><th>Period</th><th>Gross</th><th>TDS</th><th>Net</th></tr></thead>
            <tbody>
              {payslips.map(p => (
                <tr key={p._id}>
                  <td>{MONTHS[p.month - 1]} {p.year}</td>
                  <td>{formatCurrency(p.grossSalary / 12)}</td>
                  <td>{formatCurrency(p.monthlyTds)}</td>
                  <td>{formatCurrency(p.netSalary)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
