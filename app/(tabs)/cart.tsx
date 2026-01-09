import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  Image, 
  Linking, 
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  Alert
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useCart, CartItem } from '@/context/CartContext';
import { checkoutCart, calculateTaxes } from '@/lib/api';
import * as SecureStore from 'expo-secure-store';

// Helper function to format price
const formatPrice = (price: number | string) => {
  if (price === null || price === undefined) return 'R0.00';
  if (typeof price === 'string') {
    // If it's already a string, ensure it has the R prefix
    return price.startsWith('R') ? price : `R${price}`;
  }
  // For numbers, format with 2 decimal places and R prefix
  return `R${price.toFixed(2)}`;
};

// Extend CartItem but allow price to be string or number and make price_formatted optional
interface CartScreenItem extends Omit<CartItem, 'price' | 'price_formatted'> {
  price: number | string;
  price_formatted?: string;
  subtotal: number;
  subtotal_formatted?: string;
}

interface TaxTotals {
  total: number;
  total_formatted: string;
  tax_amount: number;
  tax_amount_formatted: string;
}

export default function CartScreen() {
  const router = useRouter();
  const {
    items: cartItems = [],
    cartId,
    isLoading,
    error,
    authToken,
    setAuthToken,
    updateQuantity,
    removeItem,
    fetchCart
  } = useCart();
  
  const [toast, setToast] = useState<string | null>(null);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [calculatingTax, setCalculatingTax] = useState(false);
  const [taxTotals, setTaxTotals] = useState<TaxTotals | null>(null);

  // Calculate subtotal and totals
  const { subtotal, total } = useMemo(() => {
    if (!cartItems || cartItems.length === 0) {
      return { subtotal: 0, total: 0 };
    }
    
    const subtotalValue = cartItems.reduce((sum: number, item: CartItem) => {
      let price = 0;
      if (item.price !== null && item.price !== undefined) {
        if (typeof item.price === 'string') {
          // Handle string price (with or without currency symbol)
          const numericValue = String(item.price).replace(/[^0-9.-]+/g, '');
          price = parseFloat(numericValue) || 0;
        } else if (typeof item.price === 'number') {
          price = item.price;
        }
      }
      return sum + (price * (item.quantity || 1));
    }, 0);
    
    // For now, total is the same as subtotal
    // Add tax and shipping calculation here if needed
    return {
      subtotal: subtotalValue,
      total: subtotalValue
    };
  }, [cartItems]);

  // Load cart when component mounts or cartId changes
  useEffect(() => {
    const loadCart = async () => {
      if (cartId) {
        try {
          await fetchCart();
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to load cart';
          setToast(errorMessage);
        }
      }
    };

    loadCart();
  }, [cartId]);

  // Handle pull-to-refresh
  const onRefresh = async () => {
    if (!cartId) return;
    
    setRefreshing(true);
    try {
      await fetchCart();
      setToast('Cart refreshed');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to refresh cart';
      setToast(errorMessage);
    } finally {
      setRefreshing(false);
    }
  };

  // Using subtotal from useMemo above
  const getCurrencySymbol = () => {
    const fromItem = cartItems[0]?.price_formatted;
    const formatted = fromItem || taxTotals?.total_formatted || taxTotals?.tax_amount_formatted;
    if (formatted) {
      const match = formatted.match(/^[^0-9-]+/);
      if (match && match[0].trim().length > 0) {
        return match[0];
      }
    }
    return '$';
  };

  const formatAmount = (value: number) => {
    const symbol = getCurrencySymbol();
    return `${symbol}${value.toFixed(2)}`;
  };

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((current) => (current === message ? null : current));
    }, 2000);
  };

  const handleCheckout = async () => {
    console.log('🔍 [Checkout] Auth token state:', authToken ? 'Available' : 'Not available');
    
    if (!cartId) {
      console.warn('❌ [Checkout] No cart ID found');
      setToast('No items in cart');
      return;
    }

    setIsCheckingOut(true);
    try {
      // Get the latest auth token
      const currentToken = authToken || (await SecureStore.getItemAsync('auth_token'));
      if (!currentToken) {
        setToast('Please log in to continue with checkout');
        // If not authenticated, navigate to login
        router.replace('/auth/login');
        return;
      }

      const result = await checkoutCart(cartId, currentToken);
      
      if (result.redirect_url) {
        console.log('Redirecting to:', result.redirect_url);
        // Open the redirect URL in the browser
        await Linking.openURL(result.redirect_url);
      } else if (result.html) {
        console.log('Displaying checkout form in WebView');
        // Navigate to the WebView screen with the HTML content
        router.push({
          pathname: '/checkout-webview',
          params: { 
            html: result.html,
            title: 'Checkout',
            baseUrl: 'https://redmarket-on.com'
          }
        });
      } else {
        console.log('Checkout successful, but no redirect or HTML received');
        setToast('Checkout initiated. Please check your email for further instructions.');
      }
    } catch (error) {
      console.error('Checkout error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to process checkout';
      setToast(errorMessage);
    } finally {
      setIsCheckingOut(false);
    }
  };

  const handleChangeQuantity = async (itemId: number, delta: number) => {
    const current = cartItems.find((item: CartItem) => item.id === itemId);
    if (!current) return;

    const nextQty = current.quantity + delta;
    if (nextQty < 1) return;

    try {
      await updateQuantity(itemId, nextQty);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to update quantity';
      setToast(errorMessage);
    }
  };

  const handleRemoveItem = async (itemId: number) => {
    const current = cartItems.find((item: CartItem) => item.id === itemId);
    if (!current) return;

    try {
      await removeItem(current.id);
      setToast('Item removed from cart');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to remove item';
      setToast(errorMessage);
    }
  };

  const handleRefreshCart = async () => {
    if (refreshing || cartItems.length === 0) return;

    setRefreshing(true);
    try {
      // Since we're using the context's fetchCart, we don't need to map items
      await fetchCart();
      setToast('Cart refreshed');
      // later to reconcile with backend response if needed.
    } finally {
      setRefreshing(false);
    }
  };

  const handleCalculateTaxes = async () => {
    if (calculatingTax || cartItems.length === 0) return;

    setCalculatingTax(true);
    try {
      const products = cartItems.map((item: CartItem) => ({
        id: item.productId,  // Use productId instead of id to match the API expectation
        quantity: item.quantity,
      }));

      const res = await calculateTaxes({
        products,
        country: 'US',
        state: 'CA',
        city: 'Los Angeles',
        zip_code: '90001',
      });

      if (!res.error && res.data) {
        setTaxTotals(res.data.totals);
      }
    } finally {
      setCalculatingTax(false);
    }
  };

  useEffect(() => {
    if (cartItems.length > 0 && !taxTotals && !calculatingTax) {
      void handleCalculateTaxes();
    }
  }, [cartItems.length, taxTotals, calculatingTax]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Cart</Text>
        <Text style={styles.subtitle}>{cartItems.length} items</Text>
      </View>

      {cartItems.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>Your cart is empty</Text>
          <Text style={styles.emptySubtitle}>
            Browse products and add them to your cart to see them here.
          </Text>
        </View>
      ) : (
        <FlatList
          data={cartItems}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <View style={styles.itemRow}>
              <View style={styles.itemInfo}>
                <Text style={styles.itemTitle} numberOfLines={2}>
                  {item.name}
                </Text>
                <Text style={styles.itemUnitPrice}>{formatPrice(item.price)} each</Text>
                <View style={styles.qtyRow}>
                  <Pressable
                    style={styles.qtyButton}
                    onPress={() => handleChangeQuantity(item.id, -1)}
                  >
                    <Text style={styles.qtyButtonText}>-</Text>
                  </Pressable>
                  <Text style={styles.itemQuantity}>{item.quantity}</Text>
                  <Pressable
                    style={styles.qtyButton}
                    onPress={() => handleChangeQuantity(item.id, 1)}
                  >
                    <Text style={styles.qtyButtonText}>+</Text>
                  </Pressable>
                </View>
                <Pressable onPress={() => handleRemoveItem(item.id)}>
                  <Text style={styles.removeText}>Remove</Text>
                </Pressable>
              </View>
              <View style={styles.itemTotalWrapper}>
                <Text style={styles.itemTotalLabel}>Total</Text>
                <Text style={styles.itemPrice}>
                  {formatAmount(item.price * item.quantity)}
                </Text>
              </View>
            </View>
          )}
        />
      )}

      <View style={styles.footer}>
        <View style={styles.totalBlock}>
          <Text style={styles.totalLabel}>Subtotal</Text>
          <Text style={styles.totalValue}>{formatAmount(subtotal)}</Text>
        </View>
        {taxTotals && (
          <View style={styles.taxBlock}>
            <Text style={styles.totalLabel}>Tax</Text>
            <Text style={styles.totalValue}>{taxTotals.tax_amount_formatted}</Text>
          </View>
        )}
        {taxTotals && (
          <View style={styles.taxBlock}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>{taxTotals.total_formatted}</Text>
          </View>
        )}
        <View style={styles.actionsRow}>
          <Pressable
            style={styles.secondaryButton}
            onPress={handleRefreshCart}
            disabled={refreshing}
          >
            <Text style={styles.secondaryButtonText}>
              {refreshing ? 'Refreshing…' : 'Refresh Cart'}
            </Text>
          </Pressable>
        </View>
        <Pressable style={styles.checkoutButton} onPress={handleCheckout}>
          <Text style={styles.checkoutText}>Proceed to Checkout</Text>
        </Pressable>
      </View>

      {toast && (
        <View style={styles.toast}>
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#050505',
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#111',
  },
  title: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '700',
  },
  subtitle: {
    color: '#aaaaaa',
    fontSize: 13,
    marginTop: 4,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 140,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 12,
    marginBottom: 10,
    borderRadius: 12,
    backgroundColor: '#0b0b0b',
    borderWidth: 1,
    borderColor: '#151515',
  },
  itemInfo: {
    flex: 1,
    marginRight: 12,
  },
  itemTitle: {
    color: '#ffffff',
    fontSize: 14,
    marginBottom: 2,
    fontWeight: '600',
  },
  itemUnitPrice: {
    color: '#aaaaaa',
    fontSize: 12,
    marginBottom: 4,
  },
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  qtyButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#444',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  removeText: {
    color: '#ff6b81',
    fontSize: 12,
    marginTop: 4,
  },
  itemPrice: {
    color: '#ff1f3d',
    fontWeight: '700',
    fontSize: 16,
  },
  itemQuantity: {
    color: '#ffffff',
    fontSize: 13,
    minWidth: 24,
    textAlign: 'center',
  },
  itemTotalWrapper: {
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginLeft: 12,
  },
  itemTotalLabel: {
    color: '#888888',
    fontSize: 11,
    marginBottom: 2,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  emptyTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 6,
  },
  emptySubtitle: {
    color: '#aaaaaa',
    fontSize: 13,
    textAlign: 'center',
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#1a1a1a',
    backgroundColor: '#050505',
  },
  totalBlock: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  totalLabel: {
    color: '#aaaaaa',
    fontSize: 14,
  },
  totalValue: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 16,
  },
  taxBlock: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 8,
  },
  secondaryButton: {
    flex: 1,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#444',
    paddingVertical: 10,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '600',
  },
  checkoutButton: {
    borderRadius: 999,
    backgroundColor: '#ff1f3d',
    paddingVertical: 12,
    alignItems: 'center',
  },
  checkoutText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 15,
  },
  toast: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 90,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: '#222',
    borderWidth: 1,
    borderColor: '#ff1f3d',
    alignItems: 'center',
  },
  toastText: {
    color: '#ffffff',
    fontSize: 12,
  },
});
