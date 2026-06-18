import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { RotateCcw, Save } from 'lucide-react';
import { rulesAPI } from '../services/api';
import { formatCurrency } from '../utils/format';

const REGIME_LABELS = { new: 'New', old: 'Old', both: 'Both' };
const REGIME_COLORS = { new: 'badge-blue', old: 'badge-orange', both: 'badge-green' };

export default function RulesConfig() {
  const [rules, setRules] = useState([]);
  const [editing, setEditing] = useState({});
  const [saving, setSaving] = useState({});

  useEffect(() => {
    rulesAPI.getAll().then(r => setRules(r.data.data || [])).catch(() => toast.error('Failed to load rules'));
  }, []);

  const handleValueChange = (key, val) =>
    setEditing(p => ({ ...p, [key]: { ...p[key], value: val } }));

  const handleToggle = async (rule) => {
    setSaving(p => ({ ...p, [rule.key]: true }));
    try {
      const r = await rulesAPI.update(rule.key, { value: rule.value, enabled: !rule.enabled });
      setRules(prev => prev.map(x => x.key === rule.key ? r.data.data : x));
      toast.success(`${rule.label} ${!rule.enabled ? 'enabled' : 'disabled'}`);
    } catch {
      toast.error('Update failed');
    } finally {
      setSaving(p => ({ ...p, [rule.key]: false }));
    }
  };

  const handleSaveValue = async (rule) => {
    const val = editing[rule.key]?.value;
    if (val === undefined) return;
    setSaving(p => ({ ...p, [rule.key]: true }));
    try {
      const r = await rulesAPI.update(rule.key, { value: Number(val), enabled: rule.enabled });
      setRules(prev => prev.map(x => x.key === rule.key ? r.data.data : x));
      setEditing(p => { const n = { ...p }; delete n[rule.key]; return n; });
      toast.success('Limit updated');
    } catch {
      toast.error('Update failed');
    } finally {
      setSaving(p => ({ ...p, [rule.key]: false }));
    }
  };

  const handleReset = async (rule) => {
    setSaving(p => ({ ...p, [rule.key]: true }));
    try {
      const r = await rulesAPI.reset(rule.key);
      setRules(prev => prev.map(x => x.key === rule.key ? r.data.data : x));
      setEditing(p => { const n = { ...p }; delete n[rule.key]; return n; });
      toast.success('Reset to default');
    } catch {
      toast.error('Reset failed');
    } finally {
      setSaving(p => ({ ...p, [rule.key]: false }));
    }
  };

  const grouped = {
    both: rules.filter(r => r.regime === 'both'),
    new:  rules.filter(r => r.regime === 'new'),
    old:  rules.filter(r => r.regime === 'old'),
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Tax Rules</h1>
          <p>Configure deduction limits and toggles applied during TDS calculation</p>
        </div>
      </div>

      {[['General (Both Regimes)', 'both'], ['New Regime Rules', 'new'], ['Old Regime Deductions', 'old']].map(([title, key]) => (
        <div key={key} className="card">
          <h2 className="card-title">{title}</h2>
          <table className="table">
            <thead>
              <tr>
                <th>Rule</th>
                <th>Description</th>
                <th>Regime</th>
                <th>Value / Limit</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {grouped[key].map(rule => {
                const editVal = editing[rule.key]?.value;
                const isDirty = editVal !== undefined && Number(editVal) !== rule.value;
                return (
                  <tr key={rule.key} style={{ opacity: rule.enabled ? 1 : 0.5 }}>
                    <td><strong>{rule.label}</strong><br /><code style={{ fontSize: '0.7rem', color: '#94a3b8' }}>{rule.key}</code></td>
                    <td style={{ maxWidth: 220, fontSize: '0.8rem', color: '#64748b' }}>{rule.description}</td>
                    <td><span className={`badge ${REGIME_COLORS[rule.regime] || 'badge-blue'}`}>{REGIME_LABELS[rule.regime]}</span></td>
                    <td>
                      {rule.type === 'toggle' ? (
                        <span style={{ color: '#64748b', fontSize: '0.8rem' }}>On/Off toggle</span>
                      ) : (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <input
                            className="form-input"
                            type="number"
                            style={{ width: 110, padding: '4px 8px', fontSize: '0.85rem' }}
                            value={editVal !== undefined ? editVal : rule.value}
                            onChange={e => handleValueChange(rule.key, e.target.value)}
                            disabled={!rule.enabled}
                          />
                          {isDirty && (
                            <button className="icon-btn" title="Save" onClick={() => handleSaveValue(rule)} disabled={saving[rule.key]}>
                              <Save size={14} />
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                    <td>
                      <label className="toggle-switch">
                        <input
                          type="checkbox"
                          checked={rule.enabled}
                          onChange={() => handleToggle(rule)}
                          disabled={saving[rule.key]}
                        />
                        <span className="toggle-slider" />
                      </label>
                    </td>
                    <td>
                      <button
                        className="icon-btn"
                        title="Reset to default"
                        onClick={() => handleReset(rule)}
                        disabled={saving[rule.key]}
                      >
                        <RotateCcw size={14} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}
