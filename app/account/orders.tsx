import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { getOrders, getOrderById, Order, OrderDetail } from '@/lib/api';

export default function OrdersScreen() {
  const router = useRouter();
  const { token } = useAuth();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orderDetails, setOrderDetails] = useState<Record<number, OrderDetail | null>>({});

  const formatDate = (value?: string | null) => {
    if (!value) return '';
    const d = new Date(value);
    if (isNaN(d.getTime())) return value;
    const datePart = d.toLocaleDateString(undefined, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const timePart = d.toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit',
    });
    return `${datePart} • ${timePart}`;
  };

  const loadOrderDetails = async (items: Order[], authToken: string) => {
    try {
      setDetailsLoading(true);
      const results = await Promise.all(
        items.map(async (order) => {
          try {
            const res = await getOrderById(order.id, authToken);
            if (!res.error && res.data) {
              return { id: order.id, detail: res.data };
            }
          } catch {
            // ignore individual failures
          }
          return { id: order.id, detail: null };
        }),
      );

      setOrderDetails((prev) => {
        const next = { ...prev };
        for (const r of results) {
          next[r.id] = r.detail;
        }
        return next;
      });
    } catch {
      // ignore batch failure
    } finally {
      setDetailsLoading(false);
    }
  };

  useEffect(() => {
    if (!token) {
      setError('Please login to view your orders.');
      setLoading(false);
      return;
    }

    let isMounted = true;

    const load = async () => {
      try {
        const res = await getOrders(token);
        if (!isMounted) return;
        if (res.error || !Array.isArray(res.data)) {
          setError(res.message || 'Failed to load orders');
          setOrders([]);
        } else {
          setOrders(res.data);
          // Load extra details for each order in the background
          loadOrderDetails(res.data, token);
        }
      } catch {
        if (isMounted) {
          setError('Failed to load orders');
          setOrders([]);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    load();
    return () => {
      isMounted = false;
    };
  }, [token]);

  if (loading || detailsLoading) {
    // Skeleton state: show placeholder order cards instead of a spinner
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>My Orders</Text>
        </View>

        <FlatList
          data={[1, 2, 3, 4]}
          keyExtractor={(item) => String(item)}
          contentContainerStyle={styles.listContent}
          renderItem={() => (
            <View style={styles.skeletonRow}>
              <View style={styles.skeletonTopRow}>
                <View style={styles.skeletonBlockLarge} />
                <View style={styles.skeletonBlockSmall} />
              </View>
              <View style={styles.skeletonBottomRow}>
                <View style={styles.skeletonBlockMedium} />
                <View style={styles.skeletonChipRow}>
                  <View style={styles.skeletonChip} />
                  <View style={styles.skeletonChip} />
                </View>
              </View>
            </View>
          )}
        />
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  if (!orders || orders.length === 0) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={styles.emptyText}>You have no orders yet.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>My Orders</Text>
      </View>

      <FlatList
        data={orders}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => {
          const detail = orderDetails[item.id];
          const statusLabel = item.status
            ? typeof item.status === 'string'
              ? item.status
              : (item.status as any).label || (item.status as any).value || ''
            : '';

          const firstProductName = detail?.products?.[0]?.product_name;
          const shippingStatus = detail?.shipping_status?.label;
          const paymentMethod = detail?.payment_method?.label;

          const statusLower = statusLabel.toLowerCase();
          const shippingLower = (shippingStatus || '').toLowerCase();
          const paymentLower = (paymentMethod || '').toLowerCase();

          return (
            <Pressable
              style={styles.orderRow}
              onPress={() => router.push(`/account/orders/${item.id}`)}
            >
              <View style={styles.orderInfo}>
                <View style={styles.orderTopRow}>
                  <Text style={styles.orderRef}>
                    {item.reference ? `Order #${item.reference}` : `Order ${item.id}`}
                  </Text>
                  {item.total_formatted ? (
                    <Text style={styles.orderTotal}>{item.total_formatted}</Text>
                  ) : null}
                </View>

                <View style={styles.orderBottomRow}>
                  <View style={styles.orderBottomLeft}>
                    {item.created_at ? (
                      <Text style={styles.orderMeta}>{formatDate(item.created_at)}</Text>
                    ) : null}
                    {firstProductName ? (
                      <Text style={styles.orderProduct}>{firstProductName}</Text>
                    ) : null}
                  </View>

                  <View style={styles.orderChipsRow}>
                    {statusLabel ? (
                      <View
                        style={[
                          styles.statusChip,
                          (statusLower.includes('complete') || statusLower.includes('deliver')) &&
                            styles.chipSuccess,
                          (statusLower.includes('pending') || statusLower.includes('process')) &&
                            styles.chipWarning,
                          (statusLower.includes('cancel') || statusLower.includes('fail')) &&
                            styles.chipDanger,
                        ]}
                      >
                        <Text style={styles.statusChipText}>{statusLabel}</Text>
                      </View>
                    ) : null}
                    {shippingStatus ? (
                      <View
                        style={[
                          styles.secondaryChip,
                          (shippingLower.includes('deliver') || shippingLower.includes('complete')) &&
                            styles.chipSuccess,
                          (shippingLower.includes('pending') || shippingLower.includes('ship')) &&
                            styles.chipWarning,
                          (shippingLower.includes('cancel') || shippingLower.includes('fail')) &&
                            styles.chipDanger,
                        ]}
                      >
                        <Text style={styles.secondaryChipText}>{shippingStatus}</Text>
                      </View>
                    ) : null}
                    {paymentMethod ? (
                      <View
                        style={[
                          styles.secondaryChip,
                          (paymentLower.includes('complete') || paymentLower.includes('paid')) &&
                            styles.chipSuccess,
                          paymentLower.includes('pending') && styles.chipWarning,
                          (paymentLower.includes('fail') || paymentLower.includes('cancel')) &&
                            styles.chipDanger,
                        ]}
                      >
                        <Text style={styles.secondaryChipText}>{paymentMethod}</Text>
                      </View>
                    ) : null}
                  </View>
                </View>
              </View>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#050505',
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 12,
  },
  title: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '700',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  skeletonRow: {
    paddingVertical: 14,
    paddingHorizontal: 14,
    marginBottom: 10,
    borderRadius: 14,
    backgroundColor: '#0b0b0b',
    borderWidth: 1,
    borderColor: '#151515',
  },
  skeletonTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  skeletonBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  skeletonBlockLarge: {
    width: '55%',
    height: 16,
    borderRadius: 6,
    backgroundColor: '#191919',
  },
  skeletonBlockSmall: {
    width: 60,
    height: 16,
    borderRadius: 6,
    backgroundColor: '#191919',
  },
  skeletonBlockMedium: {
    width: 140,
    height: 14,
    borderRadius: 6,
    backgroundColor: '#191919',
  },
  skeletonChipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  skeletonChip: {
    width: 70,
    height: 18,
    borderRadius: 999,
    backgroundColor: '#191919',
  },
  orderRow: {
    paddingVertical: 14,
    paddingHorizontal: 14,
    marginBottom: 10,
    borderRadius: 14,
    backgroundColor: '#0b0b0b',
    borderWidth: 1,
    borderColor: '#151515',
  },
  orderInfo: {
    flex: 1,
  },
  orderTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  orderBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  orderRef: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  orderMeta: {
    color: '#aaaaaa',
    fontSize: 12,
  },
  orderBottomLeft: {
    flexShrink: 1,
    paddingRight: 8,
  },
  orderProduct: {
    color: '#dddddd',
    fontSize: 12,
    marginTop: 2,
  },
  orderStatus: {
    color: '#ff6b81',
    fontSize: 12,
  },
  orderTotal: {
    color: '#ff1f3d',
    fontWeight: '700',
    fontSize: 15,
  },
  orderChipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusChip: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#333333',
    backgroundColor: '#151515',
  },
  statusChipText: {
    color: '#ff6b81',
    fontSize: 11,
  },
  secondaryChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#333333',
    backgroundColor: '#101010',
  },
  secondaryChipText: {
    color: '#cccccc',
    fontSize: 11,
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
  errorText: {
    color: '#ff6b81',
    fontSize: 16,
  },
  emptyText: {
    color: '#aaaaaa',
    fontSize: 14,
  },
});
