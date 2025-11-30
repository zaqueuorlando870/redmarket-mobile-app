import { useEffect, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, FlatList, RefreshControl } from 'react-native';
import { useAuth } from '@/context/AuthContext';
import { getBrandBySlug, getProductsByBrand, Brand, Product } from '@/lib/api';
import { ProductCard } from '@/components/ProductCard';

export default function BrandDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const brandSlug = Array.isArray(slug) ? slug[0] : slug;
	const { token } = useAuth();

  const [brand, setBrand] = useState<Brand | null>(null);
  const [products, setProducts] = useState<Product[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const load = async () => {
    try {
      const brandRes = await getBrandBySlug(brandSlug!);
      if (brandRes.error || !brandRes.data) {
        setError(brandRes.message || 'Brand not found');
        setLoading(false);
        return;
      }

      setBrand(brandRes.data);

      const productsRes = await getProductsByBrand(brandRes.data.id, 1, token || undefined);
      if (!productsRes.error && Array.isArray(productsRes.data)) {
        setProducts(productsRes.data);
      } else {
        setProducts([]);
      }
    } catch {
      setError('Failed to load brand');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!brandSlug) {
      setError('Brand not found');
      setLoading(false);
      return;
    }

    load();
  }, [brandSlug]);

  const handleRefresh = async () => {
    if (refreshing || !brandSlug) return;
    setRefreshing(true);
    setError(null);
    try {
      await load();
    } finally {
      setRefreshing(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator color="#ff1f3d" />
      </View>
    );
  }

  if (error || !brand) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={styles.errorText}>{error || 'Brand not found'}</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor="#ff1f3d" />
      }
    >
      <View style={styles.header}>
        <Text style={styles.title}>{brand.name}</Text>
        {brand.description ? (
          <Text style={styles.description} numberOfLines={3}>
            {brand.description}
          </Text>
        ) : null}
      </View>

      <Text style={styles.sectionTitle}>Products</Text>

      {products && products.length > 0 && (
        <FlatList
          data={products}
          keyExtractor={(item) => String(item.id)}
          numColumns={2}
          columnWrapperStyle={styles.productRow}
          scrollEnabled={false}
          renderItem={({ item }) => (
            <ProductCard
              slug={item.slug}
              title={item.name}
              price={item.price_formatted}
              image={item.image_url}
            />
          )}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#050505',
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 24,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    marginBottom: 16,
  },
  title: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 8,
  },
  description: {
    color: '#aaaaaa',
    fontSize: 13,
    lineHeight: 18,
  },
  sectionTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
  },
  productRow: {
    justifyContent: 'space-between',
    marginBottom: 12,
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
