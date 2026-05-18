import { useEffect, useState } from 'react';

export interface CurrentOperator {
  email: string;
  role: string;
}

const defaultOperator: CurrentOperator = {
  email: 'operator@sentinelos.local',
  role: 'operator',
};

export function getStoredOperator(): CurrentOperator {
  return {
    email: localStorage.getItem('sentinelos_operator') ?? defaultOperator.email,
    role: localStorage.getItem('sentinelos_role') ?? defaultOperator.role,
  };
}

export function useCurrentOperator() {
  const [operator, setOperator] = useState<CurrentOperator>(() => getStoredOperator());

  useEffect(() => {
    const syncOperator = () => setOperator(getStoredOperator());
    window.addEventListener('storage', syncOperator);
    window.addEventListener('sentinelos:operator-updated', syncOperator);

    return () => {
      window.removeEventListener('storage', syncOperator);
      window.removeEventListener('sentinelos:operator-updated', syncOperator);
    };
  }, []);

  return operator;
}
