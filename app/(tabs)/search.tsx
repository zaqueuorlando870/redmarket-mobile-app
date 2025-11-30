import { useEffect, useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  Text,
  NativeSyntheticEvent,
  NativeScrollEvent,
  Pressable,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { SearchBar } from '@/components/SearchBar';
import { ProductCard } from '@/components/ProductCard';
import { getAllProducts, Product } from '@/lib/api';

export default function SearchScreen() {
  const params = useLocalSearchParams<{ query?: string }>();
  const initialQuery = typeof params.query === 'string' ? params.query : '';
  const listRef = useRef<FlatList<Product> | null>(null);
  const [query, setQuery] = useState(initialQuery);
  const [products, setProducts] = useState<Product[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showBackToTop, setShowBackToTop] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const load = async () => {
      try {
        const res = await getAllProducts();
        if (!isMounted) return;
        if (res.error || !Array.isArray(res.data)) {
          setError(res.message || 'Failed to load products');
          setProducts([]);
        } else {
          setProducts(res.data);
        }
      } catch {
        if (isMounted) {
          setError('Failed to load products');
          setProducts([]);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    load();
    return () => {
      isMounted = false;
    };
  }, []);

  const filtered: Product[] =
    !products || !query.trim()
      ? products || []
      : products.filter((item) => {
          const q = query.trim().toLowerCase();
          const name = item.name?.toLowerCase() ?? '';
          const description = (item as any).description?.toLowerCase?.() ?? '';
          const content = (item as any).content?.toLowerCase?.() ?? '';
          const sku = item.sku?.toLowerCase?.() ?? '';
          const brandName =
            ((item as any).brand?.name as string | undefined)?.toLowerCase?.() ??
            ((item as any).brand_name as string | undefined)?.toLowerCase?.() ??
            '';
          const categoryNames = Array.isArray((item as any).categories)
            ? ((item as any).categories as any[])
                .map((c) => (c?.name as string | undefined)?.toLowerCase?.() ?? '')
                .join(' ')
            : '';

          return (
            name.includes(q) ||
            description.includes(q) ||
            content.includes(q) ||
            sku.includes(q) ||
            brandName.includes(q) ||
            categoryNames.includes(q)
          );
        });

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetY = event.nativeEvent.contentOffset.y;
    setShowBackToTop(offsetY > 400);
  };

  return (
    <View style={styles.screen}>
      <View style={styles.searchBarWrapper}>
        <SearchBar
          value={query}
          onChangeText={setQuery}
          placeholder="Search products"
        />
      </View>

      {loading && (
        <ActivityIndicator color="#ff1f3d" style={{ marginTop: 16 }} />
      )}

      {!loading && error && (
        <View style={styles.listContent}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {!loading && !error && filtered.length === 0 && (
        <View style={styles.listContent}>
          <Text style={styles.emptyText}>No products found.</Text>
        </View>
      )}

      {!loading && !error && filtered.length > 0 && (
        <FlatList
          ref={listRef}
          data={filtered}
          keyExtractor={(item) => String(item.id)}
          numColumns={2}
          columnWrapperStyle={styles.productRow}
          contentContainerStyle={styles.listContent}
          onScroll={handleScroll}
          scrollEventThrottle={16}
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

      {showBackToTop && (
        <Pressable
          style={styles.backToTopButton}
          onPress={() => {
            if (listRef.current) {
              listRef.current.scrollToOffset({ offset: 0, animated: true });
            }
          }}
        >
          <Text style={styles.backToTopText}>Back to top</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#050505',
  },
  container: {
    flex: 1,
  },
  searchBarWrapper: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  productRow: {
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  backToTopButton: {
    position: 'absolute',
    alignSelf: 'center',
    bottom: 24,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(15,15,15,0.85)',
    borderWidth: 1,
    borderColor: '#ff1f3d',
  },
  backToTopText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  errorText: {
    color: '#ff6b81',
    fontSize: 14,
  },
  emptyText: {
    color: '#aaaaaa',
    fontSize: 14,
  },
});
