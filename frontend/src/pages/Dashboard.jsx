import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Users, Calculator, TrendingUp, FileText } from 'lucide-react';
import { employeeAPI } from '../services/api';
import { formatCurrency } from '../utils/format';
import StatCard from '../components/StatCard';

export default function Dashboard() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    employeeAPI.getAll()
      .then(r => setEmployees(r.data.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const totalGross = employees.reduce((s, e) =>
    s + (e.basicSalary + e.hra + e.specialAllowance + e.transportAllowance +
         e.medicalAllowance + e.lta + e.otherAllowances) * 12, 0);

  return (
    <div className="page">
      <div className="page-header">
        <h1>Payroll Dashboard</h1>
        <p>FY 2024-25 — Indian Income Tax (TDS) System</p>
      </div>

      <div className="stats-grid">
        <StatCard
          label="Total Employees"
          value={loading ? '—' : employees.length}
          sub="Active headcount"
          color="#2563eb"
          icon={<Users size={22} />}
        />
        <StatCard
          label="Annual Payroll"
          value={loading ? '—' : formatCurrency(totalGross)}
          sub="Gross CTC across all employees"
          color="#16a34a"
          icon={<TrendingUp size={22} />}
        />
        <StatCard
          label="New Regime"
          value={loading ? '—' : employees.filter(e => e.taxRegime === 'new').length}
          sub="Employees on new tax regime"
          color="#9333ea"
          icon={<Calculator size={22} />}
        />
        <StatCard
          label="Old Regime"
          value={loading ? '—' : employees.filter(e => e.taxRegime === 'old').length}
          sub="Employees on old tax regime"
          color="#ea580c"
          icon={<FileText size={22} />}
        />
      </div>

      <div className="dashboard-actions">
        <Link to="/employees/new" className="btn btn-primary">+ Add Employee</Link>
        <Link to="/tax-calculator" className="btn btn-outline">Tax Calculator</Link>
        <Link to="/payslips" className="btn btn-outline">Generate Payslips</Link>
      </div>

      {!loading && employees.length > 0 && (
        <div className="card mt-6">
          <h2 className="card-title">Recent Employees</h2>
          <table className="table">
            <thead>
              <tr>
                <th>Employee ID</th>
                <th>Name</th>
                <th>Department</th>
                <th>Monthly Gross</th>
                <th>Regime</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {employees.slice(0, 5).map(emp => (
                <tr key={emp._id}>
                  <td><code>{emp.employeeId}</code></td>
                  <td><strong>{emp.name}</strong><br /><small>{emp.designation}</small></td>
                  <td>{emp.department}</td>
                  <td>{formatCurrency((emp.basicSalary + emp.hra + emp.specialAllowance + emp.transportAllowance + emp.medicalAllowance + emp.lta + emp.otherAllowances))}</td>
                  <td><span className={`badge ${emp.taxRegime === 'new' ? 'badge-blue' : 'badge-orange'}`}>{emp.taxRegime.toUpperCase()}</span></td>
                  <td><Link to={`/employees/${emp._id}`} className="link">View</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!loading && employees.length === 0 && (
        <div className="empty-state">
          <Users size={48} color="#94a3b8" />
          <h3>No employees yet</h3>
          <p>Add your first employee to get started</p>
          <Link to="/employees/new" className="btn btn-primary">Add Employee</Link>
        </div>
      )}
    </div>
  );
}
