import { createContext, useContext, useEffect, useState } from 'react';
import { employerAPI } from '../services/api';

const EmployerContext = createContext({ country: 'IN', profile: null });

export function EmployerProvider({ children }) {
  const [profile, setProfile] = useState(null);
  const [country, setCountry] = useState('IN');

  useEffect(() => {
    employerAPI.get()
      .then(r => {
        if (r.data.data) {
          setProfile(r.data.data);
          setCountry(r.data.data.country || 'IN');
        }
      })
      .catch(() => {});
  }, []);

  const refresh = () =>
    employerAPI.get().then(r => {
      if (r.data.data) { setProfile(r.data.data); setCountry(r.data.data.country || 'IN'); }
    });

  return (
    <EmployerContext.Provider value={{ country, profile, refresh }}>
      {children}
    </EmployerContext.Provider>
  );
}

export const useEmployer = () => useContext(EmployerContext);
