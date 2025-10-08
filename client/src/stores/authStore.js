import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import axios from 'axios';
import { jwtDecode } from 'jwt-decode';

const API_URL = '/api/auth';

const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      setTokens: (accessToken, refreshToken) => {
        set({ accessToken, refreshToken });
        if (accessToken) {
          axios.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
        }
      },

      setUser: (user) => {
        set({ user, isAuthenticated: !!user });
      },

      register: async (username, email, password) => {
        try {
          set({ isLoading: true, error: null });
          const response = await axios.post(`${API_URL}/register`, {
            username,
            email,
            password,
          });

          const { user, accessToken, refreshToken } = response.data;
          get().setTokens(accessToken, refreshToken);
          set({ user, isAuthenticated: true, isLoading: false });
          return { success: true };
        } catch (error) {
          const errorMsg = error.response?.data?.error || 'Registration failed';
          set({ error: errorMsg, isLoading: false });
          return { success: false, error: errorMsg };
        }
      },

      login: async (email, password) => {
        try {
          set({ isLoading: true, error: null });
          const response = await axios.post(`${API_URL}/login`, {
            email,
            password,
          });

          const { user, accessToken, refreshToken } = response.data;
          get().setTokens(accessToken, refreshToken);
          set({ user, isAuthenticated: true, isLoading: false });
          return { success: true };
        } catch (error) {
          const errorMsg = error.response?.data?.error || 'Login failed';
          set({ error: errorMsg, isLoading: false });
          return { success: false, error: errorMsg };
        }
      },

      logout: async () => {
        try {
          await axios.post(`${API_URL}/logout`);
        } catch (error) {
          console.error('Logout error:', error);
        } finally {
          delete axios.defaults.headers.common['Authorization'];
          set({
            user: null,
            accessToken: null,
            refreshToken: null,
            isAuthenticated: false,
          });
        }
      },

      refreshAccessToken: async () => {
        try {
          const { refreshToken } = get();
          if (!refreshToken) return false;

          const response = await axios.post(`${API_URL}/refresh`, {
            refreshToken,
          });

          const { accessToken: newAccessToken, refreshToken: newRefreshToken } =
            response.data;
          get().setTokens(newAccessToken, newRefreshToken);
          return true;
        } catch (error) {
          console.error('Token refresh failed:', error);
          get().logout();
          return false;
        }
      },

      checkAuth: async () => {
        const { accessToken, refreshToken } = get();
        
        if (!accessToken || !refreshToken) {
          set({ isAuthenticated: false });
          return;
        }

        try {
          // Check if token is expired
          const decoded = jwtDecode(accessToken);
          const isExpired = decoded.exp * 1000 < Date.now();

          if (isExpired) {
            const refreshed = await get().refreshAccessToken();
            if (!refreshed) return;
          }

          // Fetch current user
          axios.defaults.headers.common['Authorization'] = `Bearer ${get().accessToken}`;
          const response = await axios.get(`${API_URL}/me`);
          set({ user: response.data.user, isAuthenticated: true });
        } catch (error) {
          console.error('Auth check failed:', error);
          get().logout();
        }
      },

      updatePreferences: async (preferences) => {
        try {
          const response = await axios.put(`${API_URL}/preferences`, preferences);
          set((state) => ({
            user: {
              ...state.user,
              preferences: response.data.preferences,
            },
          }));
          return { success: true };
        } catch (error) {
          console.error('Update preferences failed:', error);
          return { success: false, error: error.response?.data?.error };
        }
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        user: state.user,
      }),
    }
  )
);

export { useAuthStore };
