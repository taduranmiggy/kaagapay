import { createContext, useContext, useState, useEffect, useRef } from 'react';
import { useAuthStore } from './authStore';
import { authService } from '../services';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const { user, isAuthenticated, setUser, token } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const initializedRef = useRef(false);

  useEffect(() => {
    // Prevent running multiple times
    if (initializedRef.current) return;
    initializedRef.current = true;

    const initializeAuth = async () => {
      const storedToken = localStorage.getItem('token');
      if (storedToken && !user) {
        try {
          const response = await authService.getCurrentUser();
          setUser(response.data.user);
        } catch (error) {
          console.error('Failed to load user:', error);
          localStorage.removeItem('token');
          localStorage.removeItem('auth-storage');
        }
      }
      setLoading(false);
    };

    initializeAuth();
  }, []); // Run once on mount

  return (
    <AuthContext.Provider value={{ user, isAuthenticated, loading, token }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
