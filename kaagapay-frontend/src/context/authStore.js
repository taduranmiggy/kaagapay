import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { authService } from '../services';

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,
      permissions: null,
      accessibilitySettings: null,

      login: async (credentials) => {
        set({ isLoading: true, error: null });
        try {
          const response = await authService.login(credentials);
          const { user, token, permissions, accessibility_settings } = response.data;
          set({
            user,
            token,
            permissions,
            accessibilitySettings: accessibility_settings,
            isAuthenticated: true,
            isLoading: false,
          });
          localStorage.setItem('token', token);
          return response.data;
        } catch (error) {
          const errorMessage = error.response?.data?.message || 'Login failed';
          set({
            error: errorMessage,
            isLoading: false,
          });
          throw error;
        }
      },

      register: async (userData) => {
        set({ isLoading: true, error: null });
        try {
          const response = await authService.register(userData);
          set({ isLoading: false });
          return response.data;
        } catch (error) {
          set({
            error: error.response?.data?.message || 'Registration failed',
            isLoading: false,
          });
          throw error;
        }
      },

      logout: async () => {
        try {
          await authService.logout();
        } catch (error) {
          console.error('Logout error:', error);
        } finally {
          set({
            user: null,
            token: null,
            isAuthenticated: false,
            permissions: null,
            accessibilitySettings: null,
          });
          localStorage.removeItem('token');
        }
      },

      logoutAll: async () => {
        try {
          await authService.logoutAll();
        } catch (error) {
          console.error('Logout all error:', error);
        } finally {
          set({
            user: null,
            token: null,
            isAuthenticated: false,
            permissions: null,
            accessibilitySettings: null,
          });
          localStorage.removeItem('token');
        }
      },

      changePassword: async (data) => {
        set({ isLoading: true, error: null });
        try {
          const response = await authService.changePassword(data);
          set({ isLoading: false });
          return response.data;
        } catch (error) {
          set({
            error: error.response?.data?.message || 'Password change failed',
            isLoading: false,
          });
          throw error;
        }
      },

      updateAccessibilitySettings: async (settings) => {
        try {
          const response = await authService.updateAccessibilitySettings(settings);
          set({ accessibilitySettings: response.data.accessibility_settings });
          return response.data;
        } catch (error) {
          console.error('Update accessibility error:', error);
          throw error;
        }
      },

      refreshUser: async () => {
        try {
          const response = await authService.getCurrentUser();
          const { user, permissions, accessibility_settings } = response.data;
          set({
            user,
            permissions,
            accessibilitySettings: accessibility_settings,
          });
          return response.data;
        } catch (error) {
          // If refresh fails, clear auth state
          if (error.response?.status === 401) {
            get().logout();
          }
          throw error;
        }
      },

      setUser: (user) => set({ user, isAuthenticated: !!user }),
      setError: (error) => set({ error }),
      clearError: () => set({ error: null }),

      // Permission helpers
      canManageUsers: () => get().permissions?.can_manage_users ?? false,
      canManageAdmins: () => get().permissions?.can_manage_admins ?? false,
      isStaffOrAbove: () => get().permissions?.is_staff_or_above ?? false,
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
        permissions: state.permissions,
        accessibilitySettings: state.accessibilitySettings,
      }),
    }
  )
);
