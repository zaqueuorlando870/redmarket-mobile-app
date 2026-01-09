import React, { useState, useEffect } from 'react';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as SecureStore from 'expo-secure-store';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { CartProvider } from '@/context/CartContext';
import { refreshAuthToken } from '@/lib/auth';

export const unstable_settings = {
  initialRouteName: 'splash',
};

function RootLayoutContent() {
  const insets = useSafeAreaInsets();
  const { token, loading } = useAuth();
  const router = useRouter();
  const [initialized, setInitialized] = useState(false);
  const [initialRoute, setInitialRoute] = useState<string | null>(null);

  useEffect(() => {
    // Only run this effect once when the component mounts
    if (initialRoute !== null) return;

    const checkAuth = async () => {
      try {
        console.log('🔍 Checking authentication status...');
        
        // Check if we have stored credentials for token refresh
        const [email, password] = await Promise.all([
          SecureStore.getItemAsync('user_email'),
          SecureStore.getItemAsync('user_password')
        ]);
        
        if (token) {
          console.log('✅ User has a valid token, proceeding to tabs');
          setInitialRoute('/(tabs)');
        } else if (email && password) {
          console.log('🔄 Found stored credentials, attempting token refresh...');
          try {
            const newToken = await refreshAuthToken();
            if (newToken) {
              console.log('✅ Token refreshed successfully');
              setInitialRoute('/(tabs)');
              return;
            }
          } catch (refreshError) {
            console.warn('⚠️ Token refresh failed, redirecting to login');
          }
        }
        
        // If we get here, either:
        // 1. No token and no credentials, or
        // 2. Token refresh failed
        console.log('🔐 No valid session found, redirecting to login');
        setInitialRoute('/auth/login');
        
      } catch (error) {
        console.error('❌ Error during auth check:', error);
        setInitialRoute('/auth/login');
      } finally {
        setInitialized(true);
      }
    };

    checkAuth();
  }, [loading, token, initialRoute]);

  // Redirect based on auth state
  useEffect(() => {
    if (initialRoute && initialized) {
      console.log(`🔄 Auth state changed - isAuthenticated: ${!!token}, navigating to: ${initialRoute}`);
      // Use type assertion to handle the route string
      (router as any).replace(initialRoute);
    }
  }, [initialRoute, initialized, router, token]);

  // Show loading indicator only during initial auth check
  if (loading || !initialized) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#050505' }}>
        <ActivityIndicator size="large" color="#ffffff" />
        <StatusBar style="light" />
      </View>
    );
  }

  return (
    <View
      style={{
        flex: 1,
        paddingTop: insets.top,
        backgroundColor: '#050505',
      }}
    >
      <Stack
        screenOptions={{
          headerShown: false,
          gestureEnabled: true,
          fullScreenGestureEnabled: true,
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="auth" />
        <Stack.Screen name="+not-found" />
      </Stack>
    </View>
  );
}

export default function RootLayout() {
  useFrameworkReady();

  return (
    <AuthProvider>
      <CartProvider>
        <RootLayoutContent />
        <StatusBar style="light" />
      </CartProvider>
    </AuthProvider>
  );
}
