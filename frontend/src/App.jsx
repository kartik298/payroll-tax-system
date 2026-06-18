import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { EmployerProvider } from './context/EmployerContext';
import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard';
import EmployeeList from './pages/EmployeeList';
import EmployeeForm from './pages/EmployeeForm';
import EmployeeDetail from './pages/EmployeeDetail';
import TaxCalculator from './pages/TaxCalculator';
import RulesConfig from './pages/RulesConfig';
import EmployerSettings from './pages/EmployerSettings';
import './index.css';

export default function App() {
  return (
    <BrowserRouter>
      <EmployerProvider>
        <Toaster position="top-right" />
        <div className="app">
          <Navbar />
          <main className="main-content">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/employees" element={<EmployeeList />} />
              <Route path="/employees/new" element={<EmployeeForm />} />
              <Route path="/employees/:id" element={<EmployeeDetail />} />
              <Route path="/employees/:id/edit" element={<EmployeeForm />} />
              <Route path="/tax-calculator" element={<TaxCalculator />} />
              <Route path="/payslips" element={<EmployeeList />} />
              <Route path="/rules" element={<RulesConfig />} />
              <Route path="/settings" element={<EmployerSettings />} />
            </Routes>
          </main>
        </div>
      </EmployerProvider>
    </BrowserRouter>
  );
}
