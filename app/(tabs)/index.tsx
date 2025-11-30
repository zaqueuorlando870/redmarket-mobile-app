import { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, FlatList, ActivityIndicator, Image, Pressable, RefreshControl, NativeSyntheticEvent, NativeScrollEvent } from 'react-native';
import { useRouter } from 'expo-router';
import { SearchBar } from '@/components/SearchBar';
import { CategoryPill } from '@/components/CategoryPill';
import { BannerCarousel } from '@/components/BannerCarousel';
import { SectionHeader } from '@/components/SectionHeader';
import { ProductCard } from '@/components/ProductCard';
import { getProducts, getBrands, getProductCategories, getProductsByCategoryId, getPosts, Product, Brand, ProductCategory, BlogPost } from '@/lib/api';

const BANNERS = [
  'https://redmarketonpty.s3.eu-north-1.amazonaws.com/general/8a1b5ecf-9ca5-4731-a610-399aee225698.webp',
  'https://redmarketonpty.s3.eu-north-1.amazonaws.com/general/51acf416-4bc4-4e70-83fc-de3c2eaa71d3.webp',
  'https://redmarketonpty.s3.eu-north-1.amazonaws.com/general/35d1b1f4-ae10-4d14-a18f-36ec3dde58bd.webp',
  'https://redmarketonpty.s3.eu-north-1.amazonaws.com/general/2e5a91bb-9d7d-4a3f-9e1a-2b1c5dbb0908.webp',
  'https://redmarketonpty.s3.eu-north-1.amazonaws.com/general/ba78159f-f641-4209-8b7d-368115effc41.webp',
];

export default function HomeScreen() {
  const router = useRouter();
  const scrollRef = useRef<ScrollView | null>(null);
  const [products, setProducts] = useState<Product[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [brands, setBrands] = useState<Brand[] | null>(null);
  const [brandsLoading, setBrandsLoading] = useState(false);
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [mainCategorySections, setMainCategorySections] = useState<
    { category: ProductCategory; products: Product[] }[]
  >([]);
  const [posts, setPosts] = useState<BlogPost[] | null>(null);
  const [postsLoading, setPostsLoading] = useState(false);
  const [postsError, setPostsError] = useState<string | null>(null);
  const [showBackToTop, setShowBackToTop] = useState(false);

  const load = async (isInitial = false) => {
    if (isInitial) {
      setLoading(true);
    }
    try {
      const [productsRes, brandsRes, categoriesRes] = await Promise.all([
        getProducts(1),
        getBrands(1, true),
        getProductCategories(true),
      ]);
      if (productsRes.error || !Array.isArray(productsRes.data)) {
        setError(productsRes.message || 'Failed to load products');
        setProducts([]);
      } else {
        setProducts(productsRes.data);
      }

      if (!brandsRes.error && Array.isArray(brandsRes.data)) {
        setBrands(brandsRes.data);
      } else {
        setBrands([]);
      }

      if (!categoriesRes.error && Array.isArray(categoriesRes.data)) {
        setCategories(categoriesRes.data);
        if (!selectedCategorySlug && categoriesRes.data.length > 0) {
          setSelectedCategorySlug(categoriesRes.data[0].slug);
        }
      }
    } catch {
      setError('Failed to load products');
      setProducts([]);
    } finally {
      if (isInitial) setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;

    const initialLoad = async () => {
      try {
        await load(true);
        if (!isMounted) return;
      } catch {
        if (isMounted) {
          setError('Failed to load products');
          setProducts([]);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    initialLoad();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    const loadPosts = async () => {
      setPostsLoading(true);
      setPostsError(null);
      try {
        const res = await getPosts(1);
        if (!isMounted) return;
        if (!res.error && Array.isArray(res.data)) {
          const getDate = (post: BlogPost): number => {
            const anyPost = post as any;
            const rawDate =
              anyPost.created_at || anyPost.published_at || anyPost.updated_at || null;
            if (!rawDate) return 0;
            const time = new Date(rawDate).getTime();
            return Number.isNaN(time) ? 0 : time;
          };

          const ordered = [...res.data].sort((a, b) => {
            const dateDiff = getDate(b) - getDate(a);
            if (dateDiff !== 0) return dateDiff;
            return (b.id ?? 0) - (a.id ?? 0);
          });
          setPosts(ordered.slice(0, 4));
        } else {
          setPosts([]);
          if (res.message) setPostsError(res.message);
        }
      } catch {
        if (isMounted) {
          setPosts([]);
          setPostsError('Failed to load posts');
        }
      } finally {
        if (isMounted) setPostsLoading(false);
      }
    };

    loadPosts();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    setError(null);
    await load(false);
    setRefreshing(false);
  };

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetY = event.nativeEvent.contentOffset.y;
    setShowBackToTop(offsetY > 400);
  };

  const getFeaturedProducts = (): Product[] => {
    const list = products ? [...products] : [];
    if (list.length === 0) return [];

    const sortedByNewest = list.sort((a, b) => (b.id ?? 0) - (a.id ?? 0));
    return sortedByNewest.slice(0, 6);
  };

  useEffect(() => {
    const loadMainCategories = async () => {
      if (!categories || categories.length === 0) return;

      const main = categories.slice(0, 4);
      try {
        const results = await Promise.all(
          main.map((cat) => getProductsByCategoryId(cat.id, 1)),
        );

        const sections: { category: ProductCategory; products: Product[] }[] = main.map(
          (cat, index) => {
            const res = results[index];
            const prods = !res.error && Array.isArray(res.data) ? res.data : [];
            return { category: cat, products: prods };
          },
        );

        setMainCategorySections(sections);
      } catch {
        // leave sections as-is on error
      }
    };

    loadMainCategories();
  }, [categories]);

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
      <View style={styles.topBar}>
        <SearchBar
          placeholder="Search products"
          onSubmitEditing={() => router.push('/search')}
        />
      </View>

      <View style={styles.categoriesRow}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {categories.map((cat) => (
            <CategoryPill
              key={cat.id}
              label={cat.name}
              selected={selectedCategorySlug === cat.slug}
              onPress={() => {
                setSelectedCategorySlug(cat.slug);
                router.push(`/category/${encodeURIComponent(cat.slug)}`);
              }}
            />
          ))}
        </ScrollView>
      </View>

      <BannerCarousel banners={BANNERS} />

      {brands && brands.length > 0 && (
        <View style={styles.brandsSection}>
          <SectionHeader
            title="Featured brands"
            onPressAction={() => router.push('/brand')}
          />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.brandsRow}
          >
            {brands.map((brand) => (
              <Pressable
                key={brand.id}
                style={styles.brandCard}
                onPress={() => router.push(`/brand/${encodeURIComponent(brand.slug)}`)}
              >
                {brand.logo_with_sizes?.thumb ? (
                  <Image
                    source={{ uri: brand.logo_with_sizes.thumb }}
                    style={styles.brandLogo}
                    resizeMode="contain"
                  />
                ) : (
                  <View style={styles.brandPlaceholder}>
                    <Text style={styles.brandPlaceholderText} numberOfLines={1}>
                      {brand.name}
                    </Text>
                  </View>
                )}
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}

      <SectionHeader title="Featured for you" />

      {loading && (
        <View style={styles.loadingRow}>
          <ActivityIndicator color="#ff1f3d" />
        </View>
      )}

      {!loading && error && (
        <Text style={styles.errorText}>{error}</Text>
      )}

      {!loading && !error && products && (
        <FlatList
          data={getFeaturedProducts()}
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

      <View style={styles.postsSection}>
        <SectionHeader
          title="Latest from Shop Hub"
          onPressAction={() => router.push('/shop-hub')}
        />

        {postsLoading && (
          <View style={styles.loadingRow}>
            <ActivityIndicator color="#ff1f3d" />
          </View>
        )}

        {!postsLoading && postsError && (
          <Text style={styles.errorText}>{postsError}</Text>
        )}

        {!postsLoading && !postsError && posts && posts.length > 0 && (
          <View style={styles.postsList}>
            {posts.map((post, index) => {
              const slug = post.slug || String(post.id ?? index);
              const title = post.title || post.name || 'Untitled post';
              const excerpt = post.excerpt || post.description || '';
              const image = (post.image || (post as any).image_url) as string | undefined;
              return (
                <Pressable
                  key={slug}
                  style={styles.postRow}
                  onPress={() =>
                    router.push({
                      pathname: '/shop-hub/[slug]',
                      params: {
                        slug,
                        title,
                        excerpt,
                        content: post.content || '',
                        image,
                      },
                    })
                  }
                >
                  <View style={styles.postRowInner}>
                    <View style={styles.postTextWrapper}>
                      <Text style={styles.postTitle} numberOfLines={2}>
                        {title}
                      </Text>
                      {excerpt ? (
                        <Text style={styles.postExcerpt} numberOfLines={2}>
                          {excerpt}
                        </Text>
                      ) : null}
                    </View>
                    {image ? (
                      <Image source={{ uri: image }} style={styles.postImage} />
                    ) : (
                      <View style={[styles.postImage, styles.postImagePlaceholder]} />
                    )}
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>

        {mainCategorySections.map((section) => (
          <View key={section.category.id} style={styles.categorySection}>
            <SectionHeader
              title={section.category.name}
              onPressAction={() =>
                router.push(`/category/${encodeURIComponent(section.category.slug)}`)
              }
            />
            <FlatList
              data={section.products.slice(0, 4)}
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
          </View>
        ))}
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
  content: {
    paddingVertical: 16,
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
  postsSection: {
    marginTop: 24,
    paddingHorizontal: 16,
  },
  postsList: {
    marginTop: 8,
  },
  postRow: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#151515',
  },
  postRowInner: {
    flexDirection: 'row',
  },
  postTextWrapper: {
    flex: 1,
    paddingRight: 10,
  },
  postTitle: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  postExcerpt: {
    color: '#aaaaaa',
    fontSize: 12,
  },
  postImage: {
    width: 60,
    height: 60,
    borderRadius: 10,
    backgroundColor: '#111',
  },
  postImagePlaceholder: {
    opacity: 0.6,
  },
  categorySection: {
    marginTop: 24,
  },
  loadingRow: {
    marginTop: 12,
    alignItems: 'center',
  },
  errorText: {
    marginTop: 8,
    paddingHorizontal: 16,
    color: '#ff6b81',
    fontSize: 14,
  },
  topBar: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  categoriesRow: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  brandsSection: {
    marginTop: 8,
    marginBottom: 8,
  },
  brandsRow: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  brandCard: {
    width: 80,
    height: 60,
    borderRadius: 12,
    backgroundColor: '#0b0b0b',
    borderWidth: 1,
    borderColor: '#1a1a1a',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  brandLogo: {
    width: 70,
    height: 40,
  },
  brandPlaceholder: {
    paddingHorizontal: 6,
  },
  brandPlaceholderText: {
    color: '#ffffff',
    fontSize: 11,
    textAlign: 'center',
  },
  productRow: {
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
});
