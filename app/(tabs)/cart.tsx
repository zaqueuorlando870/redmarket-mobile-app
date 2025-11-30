import { View, Text, StyleSheet, FlatList, Pressable } from 'react-native';
import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import {
  getCheckoutUrl,
  refreshCart,
  calculateTaxes,
  TaxTotals,
} from '@/lib/api';
import { useCart } from '@/context/CartContext';

export default function CartScreen() {
  const router = useRouter();
  const { items, updateQuantity, removeItem } = useCart();
  const [taxTotals, setTaxTotals] = useState<TaxTotals | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [calculatingTax, setCalculatingTax] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const getCurrencySymbol = () => {
    const fromItem = items[0]?.price_formatted;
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
    try {
      const url = await getCheckoutUrl();
      router.push({ pathname: '/checkout', params: { url } });
    } catch {
      // Silent failure for now; could add toast/error display later
    }
  };

  const handleChangeQuantity = async (itemId: number, delta: number) => {
    const current = items.find((x) => x.id === itemId);
    if (!current) return;

    const nextQty = current.quantity + delta;
    if (nextQty < 1) return;

    updateQuantity(current.id, nextQty);
  };

  const handleRemoveItem = async (itemId: number) => {
    const current = items.find((x) => x.id === itemId);
    if (!current) return;

    removeItem(current.id);
  };

  const handleRefreshCart = async () => {
    if (refreshing || items.length === 0) return;

    setRefreshing(true);
    try {
      const products = items.map((item) => ({
        product_id: item.id,
        quantity: item.quantity,
      }));

      await refreshCart(products);
      // For now, we trust local CartContext state; you can extend this
      // later to reconcile with backend response if needed.
    } finally {
      setRefreshing(false);
    }
  };

  const handleCalculateTaxes = async () => {
    if (calculatingTax || items.length === 0) return;

    setCalculatingTax(true);
    try {
      const products = items.map((item) => ({
        id: Number(item.id),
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
    if (items.length > 0 && !taxTotals && !calculatingTax) {
      void handleCalculateTaxes();
    }
  }, [items.length, taxTotals, calculatingTax]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Cart</Text>
        <Text style={styles.subtitle}>{items.length} items</Text>
      </View>

      {items.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>Your cart is empty</Text>
          <Text style={styles.emptySubtitle}>
            Browse products and add them to your cart to see them here.
          </Text>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <View style={styles.itemRow}>
              <View style={styles.itemInfo}>
                <Text style={styles.itemTitle} numberOfLines={2}>
                  {item.title}
                </Text>
                <Text style={styles.itemUnitPrice}>{formatAmount(item.price)} each</Text>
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
