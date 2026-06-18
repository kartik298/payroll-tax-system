import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { Building2 } from 'lucide-react';
import { employerAPI } from '../services/api';
import { useEmployer } from '../context/EmployerContext';
import { FINANCIAL_YEARS } from '../utils/format';

const IN_STATES = [
  'Andhra Pradesh','Telangana','Karnataka','Tamil Nadu','Kerala','Maharashtra',
  'Gujarat','Rajasthan','Delhi','Uttar Pradesh','West Bengal','Punjab',
  'Haryana','Madhya Pradesh','Bihar','Odisha','Assam','Jharkhand','Other'
];

const defaultForm = {
  companyName: '', country: 'IN',
  // India
  companyPAN: '', companyTAN: '', state: 'Maharashtra',
  defaultRegime: 'new', financialYear: '2024-25',
  // Philippines
  companyTIN: '', companySSS: '', companyPhilHealth: '', companyPagIBIG: '',
  taxYear: '2024',
  address: '',
};

export default function EmployerSettings() {
  const { refresh } = useEmployer();
  const [form, setForm] = useState(defaultForm);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    employerAPI.get().then(r => {
      if (r.data.data) setForm({ ...defaultForm, ...r.data.data });
    }).catch(() => {});
  }, []);

  const handleChange = (e) => setForm(p => ({ ...p, [e.target.name]: e.target.value }));
  const isPH = form.country === 'PH';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await employerAPI.save(form);
      await refresh();
      toast.success('Settings saved');
    } catch {
      toast.error('Failed to save');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Building2 size={28} color="#2563eb" />
          <div><h1>Employer Settings</h1><p>Company profile and payroll defaults</p></div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="form-card" style={{ maxWidth: 720 }}>

        {/* Country selector — drives which fields show */}
        <div className="form-section">
          <h3 className="section-title">Country / Jurisdiction</h3>
          <div className="regime-toggle">
            {[['IN', '🇮🇳 India', 'Indian Income Tax (TDS) — FY based'], ['PH', '🇵🇭 Philippines', 'BIR TRAIN Law + SSS + PhilHealth + Pag-IBIG']].map(([val, label, sub]) => (
              <label key={val} className={`regime-option ${form.country === val ? 'active' : ''}`}>
                <input type="radio" name="country" value={val} checked={form.country === val} onChange={handleChange} />
                <span>{label}</span>
                <small>{sub}</small>
              </label>
            ))}
          </div>
          <div className="info-box" style={{ marginTop: '0.75rem' }}>
            Changing country updates the tax engine, rules, and employee form fields for all employees.
          </div>
        </div>

        <div className="form-section">
          <h3 className="section-title">Company Information</h3>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Company Name <span className="required">*</span></label>
              <input className="form-input" name="companyName" value={form.companyName} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label className="form-label">Registered Address</label>
              <input className="form-input" name="address" value={form.address} onChange={handleChange} />
            </div>

            {/* India fields */}
            {!isPH && <>
              <div className="form-group">
                <label className="form-label">Company PAN</label>
                <input className="form-input" name="companyPAN" value={form.companyPAN} onChange={handleChange} placeholder="AAAAA1234A" />
              </div>
              <div className="form-group">
                <label className="form-label">TAN</label>
                <input className="form-input" name="companyTAN" value={form.companyTAN} onChange={handleChange} placeholder="AAAA12345A" />
              </div>
              <div className="form-group">
                <label className="form-label">State</label>
                <select className="form-input" name="state" value={form.state} onChange={handleChange}>
                  {IN_STATES.map(s => <option key={s}>{s}</option>)}
                </select>
              </div>
            </>}

            {/* Philippines fields */}
            {isPH && <>
              <div className="form-group">
                <label className="form-label">BIR TIN</label>
                <input className="form-input" name="companyTIN" value={form.companyTIN} onChange={handleChange} placeholder="000-000-000-000" />
              </div>
              <div className="form-group">
                <label className="form-label">SSS Employer ID</label>
                <input className="form-input" name="companySSS" value={form.companySSS} onChange={handleChange} />
              </div>
              <div className="form-group">
                <label className="form-label">PhilHealth Employer No.</label>
                <input className="form-input" name="companyPhilHealth" value={form.companyPhilHealth} onChange={handleChange} />
              </div>
              <div className="form-group">
                <label className="form-label">Pag-IBIG (HDMF) Employer ID</label>
                <input className="form-input" name="companyPagIBIG" value={form.companyPagIBIG} onChange={handleChange} />
              </div>
            </>}
          </div>
        </div>

        <div className="form-section">
          <h3 className="section-title">Payroll Defaults</h3>
          <div className="form-grid" style={{ maxWidth: 500 }}>
            {!isPH && <>
              <div className="form-group">
                <label className="form-label">Default Regime for New Hires</label>
                <select className="form-input" name="defaultRegime" value={form.defaultRegime} onChange={handleChange}>
                  <option value="new">New Regime (FY 2024-25)</option>
                  <option value="old">Old Regime</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Financial Year</label>
                <select className="form-input" name="financialYear" value={form.financialYear} onChange={handleChange}>
                  {FINANCIAL_YEARS.map(y => <option key={y}>{y}</option>)}
                </select>
              </div>
            </>}
            {isPH && (
              <div className="form-group">
                <label className="form-label">Tax Year</label>
                <select className="form-input" name="taxYear" value={form.taxYear} onChange={handleChange}>
                  {['2023','2024','2025'].map(y => <option key={y}>{y}</option>)}
                </select>
              </div>
            )}
          </div>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Saving…' : 'Save Settings'}
          </button>
        </div>
      </form>
    </div>
  );
}
