import { useEffect, useRef, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  FlatList,
  RefreshControl,
  NativeSyntheticEvent,
  NativeScrollEvent,
  Pressable,
} from 'react-native';
import { getProductCategoryBySlug, getProductsByCategoryId, Product, ProductCategory } from '@/lib/api';
import { ProductCard } from '@/components/ProductCard';

export default function CategoryDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const categorySlug = Array.isArray(slug) ? slug[0] : slug;

  const scrollRef = useRef<ScrollView | null>(null);
  const [category, setCategory] = useState<ProductCategory | null>(null);
  const [products, setProducts] = useState<Product[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);

  const load = async () => {
    try {
      const catRes = await getProductCategoryBySlug(categorySlug!);
      if (catRes.error || !catRes.data) {
        setError(catRes.message || 'Category not found');
        setProducts([]);
        return;
      }

      setCategory(catRes.data);

      const productsRes = await getProductsByCategoryId(catRes.data.id, 1);
      if (!productsRes.error && Array.isArray(productsRes.data)) {
        setProducts(productsRes.data);
      } else {
        setProducts([]);
      }
    } catch {
      setError('Failed to load category');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!categorySlug) {
      setError('Category not found');
      setLoading(false);
      return;
    }

    let isMounted = true;

    const initialLoad = async () => {
      try {
        await load();
        if (!isMounted) return;
      } catch {
        if (isMounted) setError('Failed to load category');
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    initialLoad();
    return () => {
      isMounted = false;
    };
  }, [categorySlug]);

  const handleRefresh = async () => {
    if (refreshing || !categorySlug) return;
    setRefreshing(true);
    setError(null);
    try {
      await load();
    } finally {
      setRefreshing(false);
    }
  };

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetY = event.nativeEvent.contentOffset.y;
    setShowBackToTop(offsetY > 400);
  };

  const filteredProducts: Product[] = products || [];

  if (loading && !category && (!products || products.length === 0)) {
    return (
      <View style={styles.screen}>
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.header}>
            <View style={styles.skeletonHeaderImage} />
            <View style={[styles.skeletonTitle, { marginTop: 12 }]} />
          </View>

          <View style={styles.productsHeader}>
            <View style={[styles.skeletonTitle, { width: '60%' }]} />
          </View>

          <View style={styles.productRow}>
            <View style={styles.skeletonProductCard}>
              <View style={styles.skeletonProductImage} />
              <View style={styles.skeletonProductLine} />
              <View style={styles.skeletonProductLineSmall} />
            </View>
            <View style={styles.skeletonProductCard}>
              <View style={styles.skeletonProductImage} />
              <View style={styles.skeletonProductLine} />
              <View style={styles.skeletonProductLineSmall} />
            </View>
          </View>

          <View style={styles.productRow}>
            <View style={styles.skeletonProductCard}>
              <View style={styles.skeletonProductImage} />
              <View style={styles.skeletonProductLine} />
              <View style={styles.skeletonProductLineSmall} />
            </View>
            <View style={styles.skeletonProductCard}>
              <View style={styles.skeletonProductImage} />
              <View style={styles.skeletonProductLine} />
              <View style={styles.skeletonProductLineSmall} />
            </View>
          </View>
        </ScrollView>
      </View>
    );
  }

  if (error || !category) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={styles.errorText}>{error || 'Category not found'}</Text>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        ref={scrollRef}
        style={styles.container}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor="#ff1f3d" />
        }
        onScroll={handleScroll}
        scrollEventThrottle={16}
      >
        <View style={styles.header}>
          {category.image_with_sizes?.rectangle ? (
            <Image
              source={{ uri: category.image_with_sizes.rectangle }}
              style={styles.headerImage}
            />
          ) : null}
          <Text style={styles.title}>{category.name}</Text>
        </View>

        <View style={styles.productsHeader}>
          <Text style={styles.productsTitle}>Products in this category</Text>
        </View>

        <FlatList
          data={filteredProducts}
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
      </ScrollView>
      {showBackToTop && (
        <Pressable
          style={styles.backToTopButton}
          onPress={() => {
            if (scrollRef.current) {
              scrollRef.current.scrollTo({ y: 0, animated: true });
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
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    paddingBottom: 24,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 16,
  },
  headerImage: {
    width: '100%',
    height: 160,
    borderRadius: 16,
    marginBottom: 12,
    backgroundColor: '#111',
  },
  title: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '700',
  },
  productsHeader: {
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  productsTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
  },
  productRow: {
    justifyContent: 'space-between',
    paddingHorizontal: 16,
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
  skeletonHeaderImage: {
    width: '100%',
    aspectRatio: 3 / 1,
    borderRadius: 16,
    backgroundColor: '#191919',
    marginBottom: 12,
  },
  skeletonTitle: {
    width: '50%',
    height: 22,
    borderRadius: 8,
    backgroundColor: '#191919',
  },
  skeletonProductCard: {
    width: '48%',
    marginBottom: 16,
  },
  skeletonProductImage: {
    width: '100%',
    aspectRatio: 3 / 4,
    borderRadius: 16,
    backgroundColor: '#191919',
    marginBottom: 8,
  },
  skeletonProductLine: {
    width: '80%',
    height: 12,
    borderRadius: 6,
    backgroundColor: '#191919',
    marginBottom: 6,
  },
  skeletonProductLineSmall: {
    width: '40%',
    height: 12,
    borderRadius: 6,
    backgroundColor: '#191919',
  },
  errorText: {
    color: '#ff6b81',
    fontSize: 16,
  },
});
