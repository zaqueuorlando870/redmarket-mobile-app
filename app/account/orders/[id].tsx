import { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { View, Text, StyleSheet, ActivityIndicator, ScrollView, Pressable } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { useAuth } from '@/context/AuthContext';
import { getOrderById, OrderDetail } from '@/lib/api';

export default function OrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { token } = useAuth();

  const orderId = Array.isArray(id) ? id[0] : id;

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setError('Please login to view this order.');
      setLoading(false);
      return;
    }

    if (!orderId) {
      setError('Order not found.');
      setLoading(false);
      return;
    }

    let isMounted = true;

    const load = async () => {
      try {
        const res = await getOrderById(orderId, token);
        if (!isMounted) return;
        if (res.error || !res.data) {
          setError(res.message || 'Order not found');
        } else {
          setOrder(res.data);
        }
      } catch {
        if (isMounted) setError('Failed to load order');
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    load();
    return () => {
      isMounted = false;
    };
  }, [orderId, token]);

  if (loading) {
    // Skeleton state for order detail while loading
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View style={styles.skeletonTitle} />
          <View style={styles.badgeRow}>
            <View style={styles.skeletonStatus} />
            <View style={styles.skeletonChip} />
          </View>
          <View style={styles.skeletonMeta} />
        </View>

        <View style={styles.cardSection}>
          <View style={styles.skeletonLineRow}>
            <View style={styles.skeletonLineLabel} />
            <View style={styles.skeletonLineValue} />
          </View>
          <View style={styles.skeletonLineRow}>
            <View style={styles.skeletonLineLabel} />
            <View style={styles.skeletonLineValue} />
          </View>
          <View style={styles.skeletonLineRow}>
            <View style={styles.skeletonLineLabel} />
            <View style={styles.skeletonLineValue} />
          </View>
        </View>

        <View style={styles.cardSection}>
          <View style={styles.skeletonLineRow}>
            <View style={styles.skeletonLineLabelWide} />
          </View>
          <View style={styles.skeletonLineRow}>
            <View style={styles.skeletonLineLabel} />
            <View style={styles.skeletonLineValueShort} />
          </View>
        </View>

        <View style={styles.cardSection}>
          <View style={styles.skeletonLineRow}>
            <View style={styles.skeletonLineLabelWide} />
          </View>
          <View style={styles.skeletonLineRow}>
            <View style={styles.skeletonLineLabel} />
            <View style={styles.skeletonLineValueShort} />
          </View>
        </View>

        <View style={styles.cardSection}>
          <View style={styles.skeletonLineRow}>
            <View style={styles.skeletonLineLabelWide} />
          </View>
          {[1, 2, 3].map((i) => (
            <View key={i} style={styles.itemRow}>
              <View style={styles.itemInfo}>
                <View style={styles.skeletonItemName} />
                <View style={styles.skeletonItemMeta} />
              </View>
              <View style={styles.itemRight}>
                <View style={styles.skeletonItemTotal} />
                <View style={styles.skeletonReorderButton} />
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    );
  }

  if (error || !order) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={styles.errorText}>{error || 'Order not found'}</Text>
      </View>
    );
  }

  const statusLower = order.status.label.toLowerCase();
  const paymentStatusLower = order.payment_status.label.toLowerCase();

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>
          {order.code || `Order ${order.id}`}
        </Text>
        <View style={styles.badgeRow}>
          <Text
            style={[
              styles.status,
              (statusLower.includes('complete') || statusLower.includes('deliver')) &&
                styles.statusSuccess,
              (statusLower.includes('pending') || statusLower.includes('process')) &&
                styles.statusWarning,
              (statusLower.includes('cancel') || statusLower.includes('fail')) &&
                styles.statusDanger,
            ]}
          >
            {order.status.label}
          </Text>
          {order.payment_status && (
            <Text
              style={[
                styles.chip,
                (paymentStatusLower.includes('complete') || paymentStatusLower.includes('paid')) &&
                  styles.chipSuccess,
                paymentStatusLower.includes('pending') && styles.chipWarning,
                (paymentStatusLower.includes('cancel') || paymentStatusLower.includes('fail')) &&
                  styles.chipDanger,
              ]}
            >
              {order.payment_status.label}
            </Text>
          )}
        </View>
        {order.created_at && <Text style={styles.meta}>{order.created_at}</Text>}
      </View>

      <View style={styles.cardSection}>
        <Text style={styles.sectionTitle}>Summary</Text>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Total</Text>
          <Text style={styles.summaryValue}>
            {order.amount_formatted || order.amount || '-'}
          </Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Tax</Text>
          <Text style={styles.summaryValue}>
            {order.tax_amount_formatted || order.tax_amount || '-'}
          </Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Shipping</Text>
          <Text style={styles.summaryValue}>
            {order.shipping_amount_formatted || order.shipping_amount || '-'}
          </Text>
        </View>
      </View>

      {order.is_invoice_available && (
        <View style={styles.cardSection}>
          <Text style={styles.sectionTitle}>Invoice</Text>
          <View style={styles.invoiceButtonsRow}>
            <Pressable
              style={styles.invoiceButton}
              onPress={() => WebBrowser.openBrowserAsync(order.invoice_links.print)}
            >
              <Text style={styles.invoiceButtonText}>View / Print</Text>
            </Pressable>
            <Pressable
              style={[styles.invoiceButton, styles.invoiceSecondaryButton]}
              onPress={() => WebBrowser.openBrowserAsync(order.invoice_links.download)}
            >
              <Text style={styles.invoiceSecondaryButtonText}>Download</Text>
            </Pressable>
          </View>
        </View>
      )}

      <View style={styles.cardSection}>
        <Text style={styles.sectionTitle}>Shipping</Text>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Method</Text>
          <Text style={styles.summaryValueSmall}>{order.shipping_method.label}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Status</Text>
          <Text style={styles.summaryValueSmall}>{order.shipping_status.label}</Text>
        </View>
      </View>

      <View style={styles.cardSection}>
        <Text style={styles.sectionTitle}>Customer</Text>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Name</Text>
          <Text style={styles.summaryValueSmall}>{order.customer.name}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Email</Text>
          <Text style={styles.summaryValueSmall}>{order.customer.email}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Phone</Text>
          <Text style={styles.summaryValueSmall}>{order.customer.phone}</Text>
        </View>
      </View>

      <View style={styles.cardSection}>
        <Text style={styles.sectionTitle}>Delivered to</Text>
        <View style={styles.addressBlock}>
          {order.shipping_info.name && (
            <Text style={styles.addressLine}>{order.shipping_info.name}</Text>
          )}
          {order.shipping_info.address && (
            <Text style={styles.addressLine}>{order.shipping_info.address}</Text>
          )}
          <Text style={styles.addressLine}>
            {[order.shipping_info.city, order.shipping_info.zip_code]
              .filter(Boolean)
              .join(' ')}
          </Text>
          <Text style={styles.addressLine}>{order.shipping_info.country}</Text>
          {order.shipping_info.phone && (
            <Text style={styles.addressLine}>{order.shipping_info.phone}</Text>
          )}
        </View>
      </View>

      <View style={styles.cardSection}>
        <Text style={styles.sectionTitle}>Payment</Text>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Method</Text>
          <Text style={styles.summaryValueSmall}>{order.payment_method.label}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Status</Text>
          <Text style={styles.summaryValueSmall}>{order.payment_status.label}</Text>
        </View>
      </View>

      {/* If the API exposes line items later, they can be rendered here */}

      <View style={styles.cardSection}>
        <Text style={styles.sectionTitle}>Items</Text>
        {order.products?.map((item) => (
          <View key={item.id} style={styles.itemRow}>
            <View style={styles.itemInfo}>
              <Text style={styles.itemName}>{item.product_name}</Text>
              <Text style={styles.itemMeta}>Qty {item.quantity}</Text>
            </View>
            <View style={styles.itemRight}>
              <Text style={styles.itemTotal}>{item.total_formatted}</Text>
              {item.product_slug ? (
                <Pressable
                  style={styles.reorderButton}
                  onPress={() => router.push(`/product/${item.product_slug}`)}
                >
                  <Text style={styles.reorderButtonText}>Reorder</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#050505',
  },
  addressBlock: {
    marginTop: 4,
  },
  addressLine: {
    color: '#dddddd',
    fontSize: 14,
    marginBottom: 2,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  itemInfo: {
    flexShrink: 1,
    paddingRight: 8,
  },
  itemRight: {
    alignItems: 'flex-end',
  },
  itemName: {
    color: '#ffffff',
    fontSize: 15,
    marginBottom: 2,
  },
  itemMeta: {
    color: '#aaaaaa',
    fontSize: 13,
  },
  itemTotal: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 15,
  },
  reorderButton: {
    marginTop: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#ff1f3d',
  },
  reorderButtonText: {
    color: '#ff1f3d',
    fontSize: 12,
    fontWeight: '600',
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    paddingBottom: 24,
    paddingHorizontal: 16,
  },
  header: {
    paddingTop: 24,
    paddingBottom: 16,
  },
  title: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 4,
  },
  skeletonTitle: {
    width: '70%',
    height: 22,
    borderRadius: 8,
    backgroundColor: '#191919',
    marginBottom: 8,
  },
  skeletonStatus: {
    width: 90,
    height: 20,
    borderRadius: 999,
    backgroundColor: '#191919',
    marginRight: 8,
  },
  skeletonChip: {
    width: 80,
    height: 20,
    borderRadius: 999,
    backgroundColor: '#191919',
  },
  skeletonMeta: {
    width: '40%',
    height: 12,
    borderRadius: 6,
    backgroundColor: '#191919',
    marginTop: 4,
  },
  status: {
    color: '#ff6b81',
    fontSize: 14,
    marginRight: 8,
  },
  statusSuccess: {
    color: '#2ecc71',
  },
  statusWarning: {
    color: '#f1c40f',
  },
  statusDanger: {
    color: '#e74c3c',
  },
  meta: {
    color: '#aaaaaa',
    fontSize: 12,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  chip: {
    color: '#ffffff',
    fontSize: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#333333',
  },
  chipSuccess: {
    borderColor: 'rgba(46, 204, 113, 0.9)',
    backgroundColor: 'rgba(46, 204, 113, 0.15)',
  },
  chipWarning: {
    borderColor: 'rgba(241, 196, 15, 0.9)',
    backgroundColor: 'rgba(241, 196, 15, 0.15)',
  },
  chipDanger: {
    borderColor: 'rgba(231, 76, 60, 0.9)',
    backgroundColor: 'rgba(231, 76, 60, 0.15)',
  },
  section: {
    marginTop: 16,
    paddingVertical: 12,
  },
  cardSection: {
    marginTop: 16,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: '#0b0b0b',
    borderWidth: 1,
    borderColor: '#1a1a1a',
  },
  sectionTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  skeletonLineRow: {
    paddingVertical: 4,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  skeletonLineLabel: {
    width: '30%',
    height: 12,
    borderRadius: 6,
    backgroundColor: '#191919',
  },
  skeletonLineLabelWide: {
    width: '45%',
    height: 12,
    borderRadius: 6,
    backgroundColor: '#191919',
  },
  skeletonLineValue: {
    width: '35%',
    height: 14,
    borderRadius: 6,
    backgroundColor: '#191919',
  },
  skeletonLineValueShort: {
    width: '25%',
    height: 12,
    borderRadius: 6,
    backgroundColor: '#191919',
  },
  skeletonItemName: {
    width: '70%',
    height: 14,
    borderRadius: 6,
    backgroundColor: '#191919',
    marginBottom: 4,
  },
  skeletonItemMeta: {
    width: 80,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#191919',
  },
  skeletonItemTotal: {
    width: 70,
    height: 14,
    borderRadius: 6,
    backgroundColor: '#191919',
    marginBottom: 4,
  },
  skeletonReorderButton: {
    width: 80,
    height: 24,
    borderRadius: 999,
    backgroundColor: '#191919',
  },
  summaryRow: {
    paddingVertical: 6,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryLabel: {
    color: '#aaaaaa',
    fontSize: 14,
    marginBottom: 4,
  },
  summaryValue: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 18,
  },
  summaryValueSmall: {
    color: '#ffffff',
    fontSize: 14,
    maxWidth: '70%',
    textAlign: 'right',
  },
  invoiceButtonsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  invoiceButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#ff1f3d',
    alignItems: 'center',
  },
  invoiceButtonText: {
    color: '#ff1f3d',
    fontSize: 13,
    fontWeight: '600',
  },
  invoiceSecondaryButton: {
    borderColor: '#333333',
    backgroundColor: '#151515',
  },
  invoiceSecondaryButtonText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '600',
  },
  errorText: {
    color: '#ff6b81',
    fontSize: 16,
  },
});
