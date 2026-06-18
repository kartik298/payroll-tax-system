import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, Trash2, FileText, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { employeeAPI } from '../services/api';
import { formatCurrency } from '../utils/format';

export default function EmployeeList() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const load = () => {
    employeeAPI.getAll()
      .then(r => setEmployees(r.data.data || []))
      .catch(() => toast.error('Failed to load employees'))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const remove = async (id, name) => {
    if (!window.confirm(`Delete ${name}?`)) return;
    try {
      await employeeAPI.delete(id);
      toast.success('Deleted');
      load();
    } catch {
      toast.error('Delete failed');
    }
  };

  const filtered = employees.filter(e =>
    `${e.name} ${e.employeeId} ${e.department}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="page">
      <div className="page-header">
        <h1>Employees</h1>
        <Link to="/employees/new" className="btn btn-primary"><Plus size={16} /> Add Employee</Link>
      </div>

      <div className="search-bar">
        <input
          className="form-input"
          placeholder="Search by name, ID, or department…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {loading ? <div className="loading">Loading…</div> : (
        filtered.length === 0 ? (
          <div className="empty-state">
            <p>No employees found.</p>
            <Link to="/employees/new" className="btn btn-primary">Add First Employee</Link>
          </div>
        ) : (
          <div className="card">
            <table className="table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Department</th>
                  <th>Monthly Gross</th>
                  <th>Regime</th>
                  <th>FY</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(emp => {
                  const gross = emp.basicSalary + emp.hra + emp.specialAllowance +
                    emp.transportAllowance + emp.medicalAllowance + emp.lta + emp.otherAllowances;
                  return (
                    <tr key={emp._id}>
                      <td>
                        <Link to={`/employees/${emp._id}`} className="link"><strong>{emp.name}</strong></Link>
                        <br /><small>{emp.employeeId} · {emp.designation}</small>
                      </td>
                      <td>{emp.department}</td>
                      <td>{formatCurrency(gross)}</td>
                      <td><span className={`badge ${emp.taxRegime === 'new' ? 'badge-blue' : 'badge-orange'}`}>{emp.taxRegime.toUpperCase()}</span></td>
                      <td>{emp.financialYear}</td>
                      <td className="actions">
                        <Link to={`/employees/${emp._id}`} className="icon-btn" title="View payslip"><FileText size={16} /></Link>
                        <Link to={`/employees/${emp._id}/edit`} className="icon-btn" title="Edit"><Pencil size={16} /></Link>
                        <button className="icon-btn danger" onClick={() => remove(emp._id, emp.name)} title="Delete"><Trash2 size={16} /></button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      )}
    </div>
  );
}
