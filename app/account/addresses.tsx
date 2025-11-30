import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { getAddresses, deleteAddress, Address } from '@/lib/api';

export default function AddressesScreen() {
  const router = useRouter();
  const { token } = useAuth();
  const [addresses, setAddresses] = useState<Address[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;

    let isMounted = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await getAddresses(token);
        if (!isMounted) return;
        if (!res.error && Array.isArray(res.data)) {
          setAddresses(res.data);
        } else if (res.message) {
          setError(res.message);
        } else {
          setAddresses([]);
        }
      } catch {
        if (isMounted) setError('Failed to load addresses');
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    load();
    return () => {
      isMounted = false;
    };
  }, [token]);

  if (!token) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={styles.errorText}>Please sign in to view your addresses.</Text>
      </View>
    );
  }

  if (loading && !addresses) {
    // Skeleton state for addresses list while loading
    return (
      <View style={styles.container}>
        <View style={styles.headerRow}>
          <Text style={styles.title}>Shipping Addresses</Text>
          <View style={styles.skeletonAddButton} />
        </View>

        <FlatList
          data={[1, 2, 3]}
          keyExtractor={(item) => String(item)}
          contentContainerStyle={styles.listContent}
          renderItem={() => (
            <View style={styles.skeletonAddressCard}>
              <View style={styles.addressHeaderRow}>
                <View style={styles.skeletonLineMedium} />
                <View style={styles.skeletonLineShort} />
              </View>
              <View style={styles.skeletonLineFull} />
              <View style={styles.skeletonLineFull} />
              <View style={styles.actionsRow}>
                <View style={styles.skeletonAction} />
                <View style={styles.skeletonAction} />
              </View>
            </View>
          )}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Shipping Addresses</Text>
        <Pressable style={styles.addButton} onPress={() => router.push('/account/new-address')}>
          <Text style={styles.addButtonText}>Add new</Text>
        </Pressable>
      </View>

      {error && <Text style={styles.errorText}>{error}</Text>}

      {addresses && addresses.length === 0 && !error && (
        <Text style={styles.emptyText}>You have no saved addresses yet.</Text>
      )}

      {addresses && addresses.length > 0 && (
        <FlatList
          data={addresses}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <View style={styles.addressCard}>
              <View style={styles.addressHeaderRow}>
                {item.name ? <Text style={styles.addressName}>{item.name}</Text> : null}
                {item.phone ? <Text style={styles.addressPhone}>{item.phone}</Text> : null}
              </View>

              {item.address ? <Text style={styles.addressLine}>{item.address}</Text> : null}
              <Text style={styles.addressLine}>
                {[item.city, item.state, item.zip_code].filter(Boolean).join(', ')}
              </Text>
              {item.country ? <Text style={styles.addressLine}>{item.country}</Text> : null}

              <View style={styles.actionsRow}>
                <Pressable
                  style={styles.actionButton}
                  onPress={() =>
                    router.push({
                      pathname: '/account/edit-address',
                      params: {
                        id: String(item.id),
                        name: item.name ?? '',
                        email: '',
                        phone: item.phone ?? '',
                        country: item.country ?? '',
                        state: item.state ?? '',
                        city: item.city ?? '',
                        address: item.address ?? '',
                        zip_code: item.zip_code ?? '',
                      },
                    })
                  }
                >
                  <Text style={styles.actionButtonText}>Edit</Text>
                </Pressable>
                <Pressable
                  style={styles.deleteButton}
                  onPress={async () => {
                    if (!token) return;
                    const res = await deleteAddress(token, item.id);
                    if (!res.error) {
                      setAddresses((prev) => (prev ? prev.filter((a) => a.id !== item.id) : prev));
                    }
                  }}
                >
                  <Text style={styles.deleteButtonText}>Delete</Text>
                </Pressable>
              </View>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#050505',
    paddingHorizontal: 16,
    paddingTop: 24,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 16,
  },
  skeletonAddressCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1a1a1a',
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 12,
    backgroundColor: '#0b0b0b',
  },
  skeletonAddButton: {
    width: 84,
    height: 30,
    borderRadius: 999,
    backgroundColor: '#151515',
  },
  skeletonLineMedium: {
    width: '50%',
    height: 14,
    borderRadius: 6,
    backgroundColor: '#191919',
  },
  skeletonLineShort: {
    width: 80,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#191919',
  },
  skeletonLineFull: {
    width: '80%',
    height: 12,
    borderRadius: 6,
    backgroundColor: '#191919',
    marginTop: 6,
  },
  skeletonAction: {
    width: 70,
    height: 26,
    borderRadius: 999,
    backgroundColor: '#191919',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  errorText: {
    color: '#ff6b81',
    fontSize: 14,
    marginBottom: 12,
  },
  emptyText: {
    color: '#aaaaaa',
    fontSize: 14,
  },
  listContent: {
    paddingBottom: 24,
  },
  addressCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1a1a1a',
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 12,
    backgroundColor: '#0b0b0b',
  },
  addressHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  addressName: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 4,
  },
  addressLine: {
    color: '#dddddd',
    fontSize: 13,
  },
  addressPhone: {
    color: '#aaaaaa',
    fontSize: 13,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 10,
    gap: 10,
  },
  actionButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#333333',
  },
  actionButtonText: {
    color: '#ffffff',
    fontSize: 13,
  },
  deleteButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#ff1f3d',
  },
  deleteButtonText: {
    color: '#ff1f3d',
    fontSize: 13,
    fontWeight: '600',
  },
  addButton: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#ff1f3d',
  },
  addButtonText: {
    color: '#ff1f3d',
    fontSize: 13,
    fontWeight: '600',
  },
});
