import { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  NativeSyntheticEvent,
  NativeScrollEvent,
  Pressable,
} from 'react-native';
import { CategoryPill } from '@/components/CategoryPill';
import { ProductCard } from '@/components/ProductCard';
import { SectionHeader } from '@/components/SectionHeader';
import {
  getProductCategories,
  getProducts,
  getProductsByCategoryId,
  Product,
  ProductCategory,
} from '@/lib/api';

const FALLBACK_CATEGORIES = ['All', 'Electronics', 'Fashion', 'Home', 'Beauty', 'Sports'];

export default function CategoriesScreen() {
  const scrollRef = useRef<ScrollView | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [categories, setCategories] = useState<ProductCategory[] | null>(null);
  const [products, setProducts] = useState<Product[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);

  const shuffleProducts = (list: Product[]): Product[] => {
    const arr = [...list];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };

  useEffect(() => {
    let isMounted = true;

    const load = async () => {
      try {
        const [catRes, productsRes] = await Promise.all([
          getProductCategories(true),
          getProducts(1),
        ]);

        if (!isMounted) return;

        if (catRes.error || !Array.isArray(catRes.data)) {
          setError(catRes.message || 'Failed to load categories');
          setCategories([]);
        } else {
          setCategories(catRes.data);
        }

        if (productsRes.error || !Array.isArray(productsRes.data)) {
          setProducts([]);
          setHasMore(false);
        } else {
          setProducts(shuffleProducts(productsRes.data));
          setPage(1);
          setHasMore(productsRes.data.length > 0);
        }
      } catch {
        if (isMounted) {
          setError('Failed to load categories');
          setCategories([]);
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

  useEffect(() => {
    let isMounted = true;

    const loadForCategory = async () => {
      if (!categories || categories.length === 0) return;

      try {
        setLoading(true);
        setError(null);

        if (selectedCategory === 'All') {
          const productsRes = await getProducts(1);
          if (!isMounted) return;
          if (productsRes.error || !Array.isArray(productsRes.data)) {
            setProducts([]);
            setHasMore(false);
          } else {
            setProducts(shuffleProducts(productsRes.data));
            setPage(1);
            setHasMore(productsRes.data.length > 0);
          }
          return;
        }

        const cat = categories.find((c) => c.name === selectedCategory);
        if (!cat) return;

        const productsRes = await getProductsByCategoryId(cat.id, 1);
        if (!isMounted) return;
        if (productsRes.error || !Array.isArray(productsRes.data)) {
          setProducts([]);
        } else {
          setProducts(productsRes.data);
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

    loadForCategory();

    return () => {
      isMounted = false;
    };
  }, [selectedCategory, categories]);

  const filteredProducts: Product[] = products || [];

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    setError(null);
    try {
      const catRes = await getProductCategories(true);
      if (!catRes.error && Array.isArray(catRes.data)) {
        setCategories(catRes.data);
      }

      if (selectedCategory === 'All') {
        const productsRes = await getProducts(1);
        if (!productsRes.error && Array.isArray(productsRes.data)) {
          setProducts(shuffleProducts(productsRes.data));
          setPage(1);
          setHasMore(productsRes.data.length > 0);
        } else {
          setProducts([]);
          setHasMore(false);
        }
      } else if (categories && categories.length > 0) {
        const cat = categories.find((c) => c.name === selectedCategory);
        if (cat) {
          const productsRes = await getProductsByCategoryId(cat.id, 1);
          if (!productsRes.error && Array.isArray(productsRes.data)) {
            setProducts(productsRes.data);
          } else {
            setProducts([]);
          }
        }
      }
    } catch {
      setError('Failed to refresh categories');
    } finally {
      setRefreshing(false);
    }
  };

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, layoutMeasurement, contentSize } = event.nativeEvent;
    const offsetY = contentOffset.y;
    setShowBackToTop(offsetY > 400);

    if (
      !loading &&
      !loadingMore &&
      hasMore &&
      layoutMeasurement.height + offsetY >= contentSize.height - 200
    ) {
      // trigger infinite scroll load for current selection
      void handleLoadMore();
    }
  };

  const handleLoadMore = async () => {
    if (loadingMore || loading || !hasMore) return;
    setLoadingMore(true);
    try {
      const nextPage = page + 1;

      if (selectedCategory === 'All') {
        const res = await getProducts(nextPage);
        if (!res.error && Array.isArray(res.data) && res.data.length > 0) {
          setProducts((prev) => {
            const base = prev || [];
            return shuffleProducts([...base, ...res.data!]);
          });
          setPage(nextPage);
          setHasMore(true);
        } else {
          setHasMore(false);
        }
      } else if (categories && categories.length > 0) {
        const cat = categories.find((c) => c.name === selectedCategory);
        if (!cat) {
          setHasMore(false);
        } else {
          const res = await getProductsByCategoryId(cat.id, nextPage);
          if (!res.error && Array.isArray(res.data) && res.data.length > 0) {
            setProducts((prev) => {
              const base = prev || [];
              // keep category-specific order, no shuffle
              return [...base, ...res.data!];
            });
            setPage(nextPage);
            setHasMore(true);
          } else {
            setHasMore(false);
          }
        }
      } else {
        setHasMore(false);
      }
    } catch {
      setHasMore(false);
    } finally {
      setLoadingMore(false);
    }
  };

  if (loading && (!products || products.length === 0)) {
    return (
      <View style={styles.screen}>
        <View style={styles.container}>
          <View style={styles.header}>
            <View style={styles.skeletonTitle} />
          </View>

          <View style={styles.categoriesRow}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.skeletonPill} />
              <View style={styles.skeletonPill} />
              <View style={styles.skeletonPill} />
              <View style={styles.skeletonPill} />
              <View style={styles.skeletonPill} />
            </ScrollView>
          </View>

          <ScrollView contentContainerStyle={styles.content}>
            <View style={{ marginBottom: 12 }}>
              <View style={[styles.skeletonTitle, { width: '40%', height: 18 }]} />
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
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Browse by category</Text>
        </View>

        <View style={styles.categoriesRow}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <CategoryPill
              label="All"
              selected={selectedCategory === 'All'}
              onPress={() => setSelectedCategory('All')}
            />
            {categories && categories.length > 0
              ? categories.map((cat) => (
                  <CategoryPill
                    key={cat.id}
                    label={cat.name}
                    selected={selectedCategory === cat.name}
                    onPress={() => {
                      setSelectedCategory(cat.name);
                    }}
                  />
                ))
              : FALLBACK_CATEGORIES.filter((c) => c !== 'All').map((name) => (
                  <CategoryPill
                    key={name}
                    label={name}
                    selected={selectedCategory === name}
                    onPress={() => setSelectedCategory(name)}
                  />
                ))}
          </ScrollView>
        </View>

        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor="#ff1f3d" />
          }
          onScroll={handleScroll}
          scrollEventThrottle={16}
        >
          <SectionHeader title={selectedCategory === 'All' ? 'All products' : selectedCategory} />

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
      </View>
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
  header: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  title: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '700',
  },
  categoriesRow: {
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  skeletonTitle: {
    width: '60%',
    height: 22,
    borderRadius: 8,
    backgroundColor: '#191919',
  },
  skeletonPill: {
    width: 80,
    height: 32,
    borderRadius: 999,
    backgroundColor: '#191919',
    marginRight: 8,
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
  productRow: {
    justifyContent: 'space-between',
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
});
