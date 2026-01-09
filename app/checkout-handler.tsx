import React, { useState } from 'react';
import { Alert, Linking } from 'react-native';
import { router } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { checkoutCart } from '@/lib/api';

export const useCheckout = () => {
  const [isCheckingOut, setIsCheckingOut] = useState(false);

  const handleCheckout = async (cartId: string | null, authToken: string | null) => {
    if (!cartId) {
      console.warn('❌ [Checkout] No cart ID found');
      Alert.alert('Error', 'No cart found');
      return;
    }

    let token = authToken;
    if (!token) {
      const storedToken = await SecureStore.getItemAsync('auth_token');
      if (!storedToken) {
        Alert.alert('Authentication Required', 'Please log in to proceed with checkout');
        return;
      }
      token = storedToken;
    }

    setIsCheckingOut(true);
    try {
      console.log('🚀 [Checkout] Starting checkout process...');
      console.log('🛒 [Checkout] Cart ID:', cartId);
      
      const result = await checkoutCart(cartId, token);
      console.log('✅ [Checkout] Checkout result:', result);
      
      if (result.html) {
        console.log('📄 [Checkout] Displaying checkout form in WebView');
        router.push({
          pathname: '/checkout-webview',
          params: { 
            html: result.html,
            title: 'Checkout',
            baseUrl: 'https://redmarket-on.com'
          }
        });
      } else {
        console.warn('⚠️ [Checkout] No redirect URL or HTML content in response');
        Alert.alert('Success', 'Checkout initiated. Please check your email for further instructions.');
      }
    } catch (error) {
      console.error('❌ [Checkout] Error during checkout:', error);
      const errorMessage = error instanceof Error ? error.message : 'An error occurred during checkout';
      Alert.alert('Checkout Error', errorMessage);
    } finally {
      setIsCheckingOut(false);
    }
  };

  return {
    isCheckingOut,
    handleCheckout,
  };
};

export default useCheckout;
