import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode, useCallback } from 'react';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getCartById, CartResponse, CartItemResponse, getMe, updateProfile } from '@/lib/api';
import Constants from 'expo-constants';
import { useAuth } from './AuthContext';

const API_KEY = Constants.expoConfig?.extra?.apiKey;
const BASE_URL = Constants.expoConfig?.extra?.apiBaseUrl; 

export interface CartItem {
  id: number;
  productId: number;
  name: string;
  price: number;
  price_formatted: string;
  quantity: number;
  image?: string;
  subtotal?: number;
  subtotal_formatted?: string;
}

interface CheckoutResult {
  error?: string;
  redirectUrl?: string;
  data?: any;
}

interface CartContextValue {
  cartId: string | null;
  customerId: number | null;
  items: CartItem[];
  totalQuantity: number;
  authToken: string | null;
  setAuthToken: (token: string | null) => void;
  addItem: (item: CartItem) => void;
  removeItem: (id: number) => void;
  updateQuantity: (id: number, quantity: number) => void;
  clear: () => void;
  fetchCart: (userId?: number, force?: boolean) => Promise<void>;
  handleCheckout: () => Promise<CheckoutResult>;
  setCartId: (id: string | null) => void;
  setCustomerId: (id: number | null) => void;
  isLoading: boolean;
  error: string | null;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
 const { token: authToken, user: authUser, setUserId } = useAuth();
  const userId = authUser?.id || null;
  const [items, setItems] = useState<CartItem[]>([]);
  const [cartId, setCartId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [initialized, setInitialized] = useState(false);

  // Memoized values
  const totalQuantity = useMemo(() => 
    items.reduce((sum, item) => sum + item.quantity, 0), 
    [items]
  );

  // Initialize cart from storage
  useEffect(() => {
    const initialize = async () => {
      try {
        console.log('🔍 [Cart] Starting initialization...');
        
        // Use the token from AuthContext
        console.log('🔑 [Cart] Using auth token from context:', authToken ? 'Available' : 'Not available');
        
        // Load cart ID from storage
        const storedCartId = await AsyncStorage.getItem('cart_id');
        console.log('🛒 [Cart] Stored cart ID:', storedCartId || 'Not found');
        
        if (storedCartId) {
          setCartId(storedCartId);
        }
        
        // Use userId from AuthContext if available
        if (userId) {
          console.log(`✅ [Cart] Using user ID from AuthContext:`, userId);
        }
        
        // Debug: Log all keys in SecureStore
        console.log('🔍 [SecureStore] Available keys:');
        try {
          // Note: SecureStore doesn't have a direct way to list all keys
          // So we'll check the keys we expect to find
          const keysToCheck = ['auth_token', 'id', 'user_id', 'token'];
          
          for (const key of keysToCheck) {
            try {
              const value = await SecureStore.getItemAsync(key);
              console.log(`   ${key}:`, value ? `${value.substring(0, 10)}...` : 'Not found');
              
              // If this is the user ID we're looking for, use it
              if ((key === 'id' || key === 'user_id') && value) {
                console.log(`✅ [Auth] Found user ID in ${key}:`, value);
                setUserId(parseInt(value, 10));
              }
            } catch (err) {
              console.error(`❌ [SecureStore] Error reading ${key}:`, err);
            }
          }
        } catch (err) {
          console.error('❌ [SecureStore] Error checking keys:', err);
        }
        
        setInitialized(true);
      } catch (err) {
        console.error('❌ [Cart] Error initializing cart:', err);
        setError('Failed to initialize cart');
      }
    };
    
    initialize();
  }, []);

  // Fetch cart when cartId or authToken changes
  useEffect(() => {
    if (initialized) {
      console.log('🔍 [Cart] Initialized with authToken:', authToken ? 'Available' : 'Not available');
      
      if (!authToken) {
        console.log('🔐 [Cart] No auth token available, cannot fetch cart');
        return;
      }
      
      // First ensure we have the latest user data
      const updateAndFetchCart = async () => {
        try {
          if (authToken) {
          console.log('🔍 [Auth] Fetching user profile...');
          // 1. First get the current user profile
          // The token is now handled internally by authenticatedRequest
          const profileResponse = await getMe();
          
          if (profileResponse.error || !profileResponse.data) {
            console.error('❌ [Auth] Failed to fetch user profile:', profileResponse.message);
            throw new Error(profileResponse.message || 'Failed to fetch user profile');
          }
          
          console.log('👤 [Auth] Profile response:', {
            hasId: !!profileResponse.data?.id,
            id: profileResponse.data?.id,
            name: profileResponse.data?.name
          });
          
          // 2. Update local state with the latest user ID
          let userId = profileResponse.data?.id;
          if (userId) {
            console.log('👤 [Auth] Updating user ID from profile:', userId);
            setUserId(userId);
            
            // 3. Update profile with required fields
            const updatePayload = {
              name: profileResponse.data?.name || 'New User',
              // Include first_name and last_name if available
              ...(profileResponse.data?.first_name && { first_name: profileResponse.data.first_name }),
              ...(profileResponse.data?.last_name && { last_name: profileResponse.data.last_name })
            };
            
            console.log('📤 [Profile] Updating profile with:', updatePayload);
            const updateResponse = await updateProfile(authToken, updatePayload);
            
            if (updateResponse.error) {
              console.warn('⚠️ [Auth] Profile update warning:', updateResponse.message);
            } else if (updateResponse.data?.id) {
              // Use the ID from the update response if available
              const updatedUserId = updateResponse.data.id;
              console.log('🆔 [Auth] Using updated user ID from profile update:', updatedUserId);
              setUserId(updatedUserId);
              userId = updatedUserId; // Update the local userId variable
            }
            
            // 4. Now fetch the cart with the most up-to-date user ID
            await fetchCart(userId);
          }
          } else {
            // If no user ID, just fetch cart normally
            await fetchCart();
          }
        } catch (error) {
          console.error('❌ [Auth] Error in profile update and cart fetch:', error);
          // Fallback to normal cart fetch if there's an error
          await fetchCart();
        }
      };
      
      updateAndFetchCart();
    }
  }, [cartId, authToken, initialized]);

  // Add item to cart
  const addItem = (item: CartItem) => {
    setItems(prev => {
      const existing = prev.find(x => x.id === item.id);
      if (existing) {
        return prev.map(x => 
          x.id === item.id 
            ? { ...x, quantity: x.quantity + item.quantity }
            : x
        );
      }
      return [...prev, item];
    });
  };

  // Remove item from cart
  const removeItem = (id: number) => {
    setItems(prev => prev.filter(x => x.id !== id));
  };

  // Update item quantity
  const updateQuantity = (id: number, quantity: number) => {
    if (quantity <= 0) {
      removeItem(id);
      return;
    }
    setItems(prev => 
      prev.map(x => (x.id === id ? { ...x, quantity } : x))
    );
  };

  // Clear cart
  const clear = () => {
    setItems([]);
    AsyncStorage.removeItem('cart_id').catch(console.error);
    setCartId(null);
  };

  // Fetch cart from API
  const fetchCart = useCallback(async (userId?: number, force = false) => {
    if (!authToken) {
      console.log('🔒 [Cart] No auth token available, cannot fetch cart');
      return;
    }
    
    if (!cartId && !userId) {
      console.log('🛒 [Cart] No cart ID or user ID available');
      return;
    }
    
    // Skip if already loading
    if (isLoading && !force) {
      console.log('⏳ [Cart] Fetch already in progress, skipping...');
      return;
    }
    
    setIsLoading(true);
    setError(null);
    
    try {
      console.log('🔄 [Cart] Fetching cart...', { cartId, userId });
      
      // getCartById returns CartResponse directly
      const cartData = await getCartById(cartId || '', authToken || '', userId || undefined);
      
      // Check if we got a valid response with cart items
      if (!cartData || !cartData.cart_items) {
        console.error('❌ [Cart] Invalid cart data received:', cartData);
        setError('Invalid cart data received');
        setItems([]);
        return;
      }
      
      // Convert cart items to our local CartItem format
      const cartItems = Object.values(cartData.cart_items).map((item: CartItemResponse) => ({
        id: item.id,
        productId: item.id,
        name: item.name || 'Unknown Item',
        price: item.price,
        price_formatted: item.price_formatted || 'R0.00',
        quantity: item.quantity,
        image: item.image_url || '',
        subtotal: item.subtotal,
        subtotal_formatted: item.subtotal_formatted || 'R0.00'
      }));
      
      console.log(`✅ [Cart] Loaded ${cartItems.length} items`);
      setItems(cartItems);
      
      // Update cart ID if it changed
      if (cartData.id && cartData.id !== cartId) {
        console.log('🔄 [Cart] Updating cart ID:', cartData.id);
        await AsyncStorage.setItem('cart_id', cartData.id);
        setCartId(cartData.id);
      }
    } catch (err) {
      console.error('❌ [Cart] Error fetching cart:', err);
      setError('Failed to load cart');
      setItems([]);
    } finally {
      setIsLoading(false);
    }
  }, [authToken, cartId, isLoading]);

  // Update cart ID in storage when it changes
  useEffect(() => {
    const updateStorage = async () => {
      if (cartId) {
        console.log('💾 [Cart] Saving cart ID to storage:', cartId);
        await AsyncStorage.setItem('cart_id', cartId);
      } else {
        console.log('🗑️ [Cart] Removing cart ID from storage');
        await AsyncStorage.removeItem('cart_id');
      }
    };
    
    updateStorage();
  }, [cartId]);

  // Handle checkout
  const handleCheckout = async (): Promise<CheckoutResult> => {
    if (!cartId || !authToken) {
      const error = 'Cart ID or auth token is missing';
      console.error('❌ [Checkout]', error);
      return { error };
    }

    setIsLoading(true);
    setError(null);

    try {
      console.log('🚀 [Checkout] Starting checkout for cart:', cartId);
      
      const response = await fetch(`${BASE_URL}/ecommerce/checkout/process`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`,
          'X-API-KEY': API_KEY,
        },
        body: JSON.stringify({
          cart_id: cartId,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Checkout failed');
      }

      // Clear cart after successful checkout
      setItems([]);
      setCartId(null);
      await AsyncStorage.removeItem('cart_id');

      return data;
    } catch (error) {
      console.error('❌ [Checkout] Error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Checkout failed';
      setError(errorMessage);
      return { error: errorMessage };
    } finally {
      setIsLoading(false);
    }
  };

  const value = useMemo(() => ({
    cartId,
    customerId: userId,
    items,
    totalQuantity,
    authToken,
    setAuthToken: () => {},
    addItem,
    removeItem,
    updateQuantity,
    clear,
    fetchCart,
    handleCheckout,
    setCartId,
    setUserId: () => {},
    isLoading,
    error,
  }), [
    cartId,
    userId,
    items,
    totalQuantity,
    authToken,
    isLoading,
    error,
    addItem,
    removeItem,
    updateQuantity,
    clear,
    fetchCart,
    handleCheckout
  ]);

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
