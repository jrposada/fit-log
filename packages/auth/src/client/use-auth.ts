import { useContext } from 'react';

import type { AuthContextValue } from './auth-context.ts';
import AuthContext from './auth-context.ts';

function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}

export { useAuth };
