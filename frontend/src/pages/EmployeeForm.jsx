import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { employeeAPI } from '../services/api';
import { useEmployer } from '../context/EmployerContext';
import { DEPARTMENTS, FINANCIAL_YEARS } from '../utils/format';

// Single unified form — all fields present for both countries, avoids union-type ambiguity
const defaultForm = {
  // Shared identity
  name: '', employeeId: '', designation: '', department: 'Engineering', country: 'IN',
  basicSalary: '', transportAllowance: '', medicalAllowance: '', otherAllowances: '',
  // India
  pan: '', financialYear: '2024-25', taxRegime: 'new',
  hra: '', specialAllowance: '', lta: '',
  section80C: '', section80D: '', section80G: '', nps80CCD: '',
  homeLoanInterest: '', hraExemption: '',
  // Philippines
  tin: '', sssNumber: '', philHealthNumber: '', pagIbigNumber: '',
  taxYear: '2024', riceAllowance: '', clothingAllowance: '',
};

function Field({ label, name, value, onChange, type = 'text', required, placeholder, options }) {
  return (
    <div className="form-group">
      <label className="form-label">{label}{required && <span className="required">*</span>}</label>
      {options ? (
        <select className="form-input" name={name} value={value} onChange={onChange}>
          {options.map(o => <option key={o.value || o} value={o.value || o}>{o.label || o}</option>)}
        </select>
      ) : (
        <input className="form-input" type={type} name={name} value={value}
          onChange={onChange} required={required} placeholder={placeholder} />
      )}
    </div>
  );
}

export default function EmployeeForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { country: employerCountry, profile } = useEmployer();
  const isEdit = Boolean(id);
  const [form, setForm] = useState({ ...defaultForm, country: employerCountry });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isEdit) {
      employeeAPI.getById(id).then(r => {
        const emp = r.data.data;
        setForm({ ...defaultForm, ...Object.fromEntries(Object.entries(emp).map(([k, v]) => [k, v ?? ''])) });
      }).catch(() => toast.error('Failed to load employee'));
    } else {
      if (employerCountry === 'PH') {
        setForm({ ...defaultForm, country: 'PH', taxYear: profile?.taxYear || '2024' });
      } else {
        setForm({ ...defaultForm, country: 'IN', taxRegime: profile?.defaultRegime || 'new', financialYear: profile?.financialYear || '2024-25' });
      }
    }
  }, [id, employerCountry, profile]);

  const isPH = (form.country || employerCountry) === 'PH';
  const handleChange = (e) => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = { ...form, country: isPH ? 'PH' : 'IN' };
      if (isEdit) {
        await employeeAPI.update(id, payload);
        toast.success('Employee updated');
      } else {
        await employeeAPI.create(payload);
        toast.success('Employee added');
      }
      navigate('/employees');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1>{isEdit ? 'Edit Employee' : 'Add New Employee'}</h1>
        <span className="country-chip">{isPH ? '🇵🇭 Philippines' : '🇮🇳 India'}</span>
      </div>

      <form onSubmit={handleSubmit} className="form-card">
        {/* ── Personal info (shared) ── */}
        <div className="form-section">
          <h3 className="section-title">Personal Information</h3>
          <div className="form-grid">
            <Field label="Full Name" name="name" value={form.name} onChange={handleChange} required />
            <Field label="Employee ID" name="employeeId" value={form.employeeId} onChange={handleChange} required />
            <Field label="Designation" name="designation" value={form.designation} onChange={handleChange} required />
            <Field label="Department" name="department" value={form.department} onChange={handleChange}
              options={DEPARTMENTS.map(d => ({ value: d, label: d }))} />

            {/* India IDs */}
            {!isPH && <>
              <Field label="PAN" name="pan" value={form.pan || ''} onChange={handleChange} placeholder="ABCDE1234F" />
              <Field label="Financial Year" name="financialYear" value={form.financialYear || '2024-25'} onChange={handleChange}
                options={FINANCIAL_YEARS.map(y => ({ value: y, label: y }))} />
            </>}

            {/* Philippines IDs */}
            {isPH && <>
              <Field label="BIR TIN" name="tin" value={form.tin || ''} onChange={handleChange} placeholder="000-000-000-000" />
              <Field label="SSS Number" name="sssNumber" value={form.sssNumber || ''} onChange={handleChange} />
              <Field label="PhilHealth Number" name="philHealthNumber" value={form.philHealthNumber || ''} onChange={handleChange} />
              <Field label="Pag-IBIG Number" name="pagIbigNumber" value={form.pagIbigNumber || ''} onChange={handleChange} />
              <Field label="Tax Year" name="taxYear" value={form.taxYear || '2024'} onChange={handleChange}
                options={['2023','2024','2025'].map(y => ({ value: y, label: y }))} />
            </>}
          </div>
        </div>

        {/* ── India: Tax Regime ── */}
        {!isPH && (
          <div className="form-section">
            <h3 className="section-title">Tax Regime</h3>
            <div className="regime-toggle">
              {['new', 'old'].map(r => (
                <label key={r} className={`regime-option ${form.taxRegime === r ? 'active' : ''}`}>
                  <input type="radio" name="taxRegime" value={r} checked={form.taxRegime === r} onChange={handleChange} />
                  <span>{r === 'new' ? 'New Regime (FY 2024-25)' : 'Old Regime'}</span>
                  <small>{r === 'new' ? 'Lower rates, fewer deductions' : 'Higher rates, more deductions'}</small>
                </label>
              ))}
            </div>
          </div>
        )}

        {/* ── Salary components ── */}
        <div className="form-section">
          <h3 className="section-title">Monthly Salary Components ({isPH ? '₱' : '₹'})</h3>
          <div className="form-grid">
            <Field label="Basic Salary" name="basicSalary" value={form.basicSalary} onChange={handleChange} type="number" required placeholder="0" />

            {/* India */}
            {!isPH && <>
              <Field label="HRA" name="hra" value={form.hra || ''} onChange={handleChange} type="number" placeholder="0" />
              <Field label="Special Allowance" name="specialAllowance" value={form.specialAllowance || ''} onChange={handleChange} type="number" placeholder="0" />
              <Field label="Transport Allowance" name="transportAllowance" value={form.transportAllowance || ''} onChange={handleChange} type="number" placeholder="0" />
              <Field label="Medical Allowance" name="medicalAllowance" value={form.medicalAllowance || ''} onChange={handleChange} type="number" placeholder="0" />
              <Field label="LTA" name="lta" value={form.lta || ''} onChange={handleChange} type="number" placeholder="0" />
              <Field label="Other Allowances" name="otherAllowances" value={form.otherAllowances || ''} onChange={handleChange} type="number" placeholder="0" />
            </>}

            {/* Philippines */}
            {isPH && <>
              <Field label="Rice Allowance /mo (exempt up to ₱2,000)" name="riceAllowance" value={form.riceAllowance || ''} onChange={handleChange} type="number" placeholder="2000" />
              <Field label="Clothing/Uniform Allowance /yr (exempt up to ₱6,000)" name="clothingAllowance" value={form.clothingAllowance || ''} onChange={handleChange} type="number" placeholder="6000" />
              <Field label="Transport Allowance /mo" name="transportAllowance" value={form.transportAllowance || ''} onChange={handleChange} type="number" placeholder="0" />
              <Field label="Medical Allowance /mo" name="medicalAllowance" value={form.medicalAllowance || ''} onChange={handleChange} type="number" placeholder="0" />
              <Field label="Other Allowances /mo" name="otherAllowances" value={form.otherAllowances || ''} onChange={handleChange} type="number" placeholder="0" />
            </>}
          </div>

          {isPH && (
            <div className="info-box" style={{ marginTop: '0.75rem' }}>
              SSS, PhilHealth, and Pag-IBIG contributions are auto-computed from the basic salary using the active rules.
              13th month pay is automatically included as 1× basic salary.
            </div>
          )}
        </div>

        {/* ── India: Old regime deductions ── */}
        {!isPH && form.taxRegime === 'old' && (
          <div className="form-section">
            <h3 className="section-title">Annual Deductions — Old Regime ({isPH ? '₱' : '₹'})</h3>
            <div className="form-grid">
              <Field label="Section 80C (max ₹1.5L)" name="section80C" value={form.section80C || ''} onChange={handleChange} type="number" placeholder="0" />
              <Field label="Section 80D (medical insurance)" name="section80D" value={form.section80D || ''} onChange={handleChange} type="number" placeholder="0" />
              <Field label="Section 80G (donations)" name="section80G" value={form.section80G || ''} onChange={handleChange} type="number" placeholder="0" />
              <Field label="NPS 80CCD(1B) (max ₹50k)" name="nps80CCD" value={form.nps80CCD || ''} onChange={handleChange} type="number" placeholder="0" />
              <Field label="Home Loan Interest (Sec 24)" name="homeLoanInterest" value={form.homeLoanInterest || ''} onChange={handleChange} type="number" placeholder="0" />
              <Field label="HRA Exemption" name="hraExemption" value={form.hraExemption || ''} onChange={handleChange} type="number" placeholder="0" />
            </div>
          </div>
        )}

        <div className="form-actions">
          <button type="button" className="btn btn-outline" onClick={() => navigate('/employees')}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Saving…' : isEdit ? 'Update Employee' : 'Add Employee'}
          </button>
        </div>
      </form>
    </div>
  );
}
