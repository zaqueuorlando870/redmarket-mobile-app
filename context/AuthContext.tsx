import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import * as SecureStore from 'expo-secure-store';
import * as api from '@/lib/api';
import { saveAuthToken, clearAuthToken, isTokenValid, getAuthToken, refreshAuthToken } from '@/lib/auth';

interface UserProfile {
  id: number;
  name?: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  avatar?: string;
  created_at?: string;
  updated_at?: string;
}

interface AuthContextValue {
  token: string | null;
  userId: number | null;
  user: UserProfile | null;
  loading: boolean;
  register: (payload: api.RegisterPayload) => Promise<api.ApiResponse<null>>;
  login: (payload: api.LoginPayload) => Promise<api.ApiResponse<{ token: string; user: { id: number } }>>;
  logout: () => Promise<void>;
  setUserId: (id: number | null) => void;
  loadUserProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(null);
  const [userId, setUserId] = useState<number | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    
    const loadToken = async () => {
      try {
        // Check if we have a valid token
        const isValid = await isTokenValid();
        if (isMounted && isValid) {
          const { token: storedToken } = await getAuthToken();
          if (storedToken) {
            setToken(storedToken);
            // Try to load user ID from storage
            const userIdStr = await SecureStore.getItemAsync('user_id');
            if (userIdStr) {
              setUserId(parseInt(userIdStr, 10));
            }
          }
        } else if (isMounted) {
          // Token is invalid or expired, clear it
          await clearAuthToken();
          setToken(null);
          setUserId(null);
          // Clear any stored user ID
          await SecureStore.deleteItemAsync('user_id').catch(console.warn);
        }
      } catch (error) {
        console.error('Error loading token:', error);
        if (isMounted) {
          setToken(null);
          setUserId(null);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadToken();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleRegister: AuthContextValue['register'] = async (payload) => {
    setLoading(true);
    try {
      const res = await api.register(payload);
      return res;
    } finally {
      setLoading(false);
    }
  };

  const login = useCallback(async (payload: api.LoginPayload) => {
    setLoading(true);
    try {
      console.log('🔐 Attempting login with email:', payload.email);
      const response = await api.login(payload);
      
      if (!response.error && response.data?.token) {
        console.log('✅ Login successful, saving credentials...');
        
        try {
          // Save token, timestamp, and credentials in a single transaction
          await saveAuthToken(response.data.token, {
            email: payload.email,
            password: payload.password
          });
          
          setToken(response.data.token);
          
          if (response.data.user?.id) {
            const userId = response.data.user.id;
            console.log('👤 Setting user ID:', userId);
            setUserId(userId);
            await SecureStore.setItemAsync('user_id', userId.toString());
            
            // Load user profile after successful login
            await loadUserProfile();
          }
          
          console.log('🔑 Auth data saved successfully');
        } catch (saveError) {
          console.error('❌ Failed to save auth data:', saveError);
          return {
            error: true,
            message: 'Login successful but failed to save session. Please try again.',
            data: null
          };
        }
      } else {
        // If we get here, the API returned an error
        const errorMessage = response.message || 'Invalid email or password';
        console.error('❌ Login failed:', errorMessage);
        
        // Clear any partial auth data
        await clearAuthToken();
        
        return {
          error: true,
          message: errorMessage,
          data: null
        };
      }
      
      return response;
      
    } catch (error) {
      console.error('❌ Login error:', error);
      return {
        error: true,
        message: error instanceof Error ? error.message : 'Login failed',
        data: null
      };
    } finally {
      setLoading(false);
    }
  }, [setLoading, setToken, setUserId, loadUserProfile]);

  const logout = useCallback(async () => {
    console.log('👋 Logging out...');
    try {
      if (token) {
        try {
          await api.logout(token);
        } catch (error) {
          console.warn('⚠️ Error during API logout (proceeding anyway):', error);
        }
      }
      
      // Clear all auth-related data
      await clearAuthToken();
      setToken(null);
      setUserId(null);
      setUser(null);
      
      // Clear any stored user data
      await SecureStore.deleteItemAsync('user_id');
      
      console.log('✅ Logout successful');
    } catch (error) {
      console.error('❌ Error during logout:', error);
      throw error;
    }
  }, [token]);

  const loadUserProfile = useCallback(async () => {
    if (!token) return;
    
    try {
      console.log('👤 Loading user profile...');
      const response = await api.getMe();
      
      if (!response.error && response.data) {
        console.log('✅ User profile loaded:', response.data);
        setUser(response.data);
        
        // Ensure user ID is set
        if (response.data.id) {
          setUserId(response.data.id);
          await SecureStore.setItemAsync('user_id', response.data.id.toString());
        }
      } else {
        console.error('❌ Failed to load user profile:', response.message);
      }
    } catch (error) {
      console.error('❌ Error loading user profile:', error);
    }
  }, [token]);

  // Load user ID from storage on mount
  useEffect(() => {
    const loadUserId = async () => {
      try {
        const storedUserId = await SecureStore.getItemAsync('user_id');
        if (storedUserId) {
          setUserId(parseInt(storedUserId, 10));
        }
      } catch {
        // ignore storage errors
      }
    };
    loadUserId();
  }, []);

  const value = {
    token,
    userId,
    user,
    loading,
    register: handleRegister,
    login,
    logout,
    setUserId,
    loadUserProfile,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
