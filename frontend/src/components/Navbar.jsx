import { Link, useLocation } from 'react-router-dom';
import { Users, Calculator, FileText, BarChart2, Building2, Shield } from 'lucide-react';
import { useEmployer } from '../context/EmployerContext';

const links = [
  { to: '/', label: 'Dashboard', icon: BarChart2 },
  { to: '/employees', label: 'Employees', icon: Users },
  { to: '/tax-calculator', label: 'Tax Calculator', icon: Calculator },
  { to: '/payslips', label: 'Payslips', icon: FileText },
  { to: '/rules', label: 'Rules', icon: Shield },
  { to: '/settings', label: 'Settings', icon: Building2 },
];

export default function Navbar() {
  const { pathname } = useLocation();
  const { country, profile } = useEmployer();

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <span className="brand-icon">{country === 'PH' ? '₱' : '₹'}</span>
        <span className="brand-name">PayrollTax</span>
        <span className="country-chip">{country === 'PH' ? '🇵🇭 Philippines' : '🇮🇳 India'}</span>
      </div>
      <div className="navbar-links">
        {links.map(({ to, label, icon: Icon }) => (
          <Link key={to} to={to} className={`nav-link ${pathname === to ? 'active' : ''}`}>
            <Icon size={18} />
            <span>{label}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
