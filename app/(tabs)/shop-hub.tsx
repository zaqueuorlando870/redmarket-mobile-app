import { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  FlatList,
  ActivityIndicator,
  Pressable,
  ScrollView,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { searchPosts, getPosts, getPostCategories, BlogPost, PostCategory } from '@/lib/api';

export default function ShopHubScreen() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<BlogPost[] | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [categories, setCategories] = useState<PostCategory[]>([]);
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string | null>(null);
  const [chipsLoading, setChipsLoading] = useState(false);
  const [mode, setMode] = useState<'latest' | 'search'>('latest');
  const [refreshing, setRefreshing] = useState(false);

  const orderPosts = (posts: BlogPost[]) =>
    [...posts].sort((a, b) => (b.id ?? 0) - (a.id ?? 0));

  useEffect(() => {
    let isMounted = true;
    const loadInitial = async () => {
      setLoading(true);
      setError(null);
      try {
        const [postsRes, catsRes] = await Promise.all([
          getPosts(1),
          getPostCategories(),
        ]);
        if (!isMounted) return;

        if (!postsRes.error && Array.isArray(postsRes.data)) {
          setResults(orderPosts(postsRes.data));
          setPage(1);
          setHasMore(postsRes.data.length > 0);
          setMode('latest');
        } else {
          setResults([]);
          setHasMore(false);
          if (postsRes.message) setError(postsRes.message);
        }

        if (!catsRes.error && Array.isArray(catsRes.data)) {
          setCategories(catsRes.data);
        }
      } catch {
        if (!isMounted) return;
        setResults([]);
        setHasMore(false);
        setError('Failed to load posts');
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadInitial();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    setError(null);
    setQuery('');
    setSelectedCategorySlug(null);
    try {
      const postsRes = await getPosts(1);
      if (!postsRes.error && Array.isArray(postsRes.data)) {
        setResults(orderPosts(postsRes.data));
        setPage(1);
        setHasMore(postsRes.data.length > 0);
        setMode('latest');
      } else {
        setResults([]);
        setHasMore(false);
        if (postsRes.message) setError(postsRes.message);
      }
    } catch {
      setResults([]);
      setHasMore(false);
      setError('Failed to refresh posts');
    } finally {
      setRefreshing(false);
    }
  };

  const handleSelectCategory = async (cat: PostCategory | null) => {
    setSelectedCategorySlug(cat ? cat.slug : null);
    setChipsLoading(true);
    if (!cat) {
      // reset to latest posts when clearing category filter
      // if there is a query, run a normal search; otherwise go back to latest posts
      if (query.trim()) {
        await handleSearch();
      } else {
        setLoading(true);
        setError(null);
        try {
          const postsRes = await getPosts(1);
          if (!postsRes.error && Array.isArray(postsRes.data)) {
            setResults(orderPosts(postsRes.data));
            setPage(1);
            setHasMore(postsRes.data.length > 0);
            setMode('latest');
          } else {
            setHasMore(false);
            if (postsRes.message) setError(postsRes.message);
          }
        } finally {
          setLoading(false);
        }
      }
      setChipsLoading(false);
      return;
    }

    const q = query.trim()
      ? `${query.trim()} ${cat.name}`
      : cat.name;

    setLoading(true);
    setError(null);
    try {
      const res = await searchPosts(q, 1);
      if (res.error || !Array.isArray(res.data)) {
        setHasMore(false);
        if (res.message) setError(res.message);
      } else {
        setResults(orderPosts(res.data));
        setPage(1);
        setHasMore(res.data.length > 0);
        setMode('search');
      }
    } catch (e) {
      setHasMore(false);
      setError('Unable to load posts. Please check your connection and try again.');
    } finally {
      setLoading(false);
      setChipsLoading(false);
    }
  };

  const handleSearch = async () => {
    if (!query.trim()) {
      // Empty query: reset to latest posts
      setLoading(true);
      setError(null);
      try {
        const postsRes = await getPosts(1);
        if (!postsRes.error && Array.isArray(postsRes.data)) {
          setResults(orderPosts(postsRes.data));
          setPage(1);
          setHasMore(postsRes.data.length > 0);
          setMode('latest');
        } else {
          setHasMore(false);
          if (postsRes.message) setError(postsRes.message);
        }
      } finally {
        setLoading(false);
      }
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await searchPosts(query.trim(), 1);
      if (res.error || !Array.isArray(res.data)) {
        setHasMore(false);
        if (res.message) setError(res.message);
      } else {
        setResults(orderPosts(res.data));
        setPage(1);
        setHasMore(res.data.length > 0);
      }
    } catch (e) {
      setHasMore(false);
      setError('Search failed. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleLoadMore = async () => {
    if (loading || !hasMore) return;
    const nextPage = page + 1;
    setLoading(true);
    try {
      if (mode === 'latest') {
        const res = await getPosts(nextPage);
        if (!res.error && Array.isArray(res.data) && res.data.length > 0) {
          setResults((prev) =>
            prev ? orderPosts([...prev, ...res.data]) : orderPosts(res.data),
          );
          setPage(nextPage);
          setHasMore(true);
        } else {
          setHasMore(false);
        }
      } else {
        // search / category mode
        let q = query.trim();
        if (selectedCategorySlug) {
          const cat = categories.find((c) => c.slug === selectedCategorySlug);
          if (cat) {
            q = q ? `${q} ${cat.name}` : cat.name;
          }
        }

        if (!q) {
          setHasMore(false);
          return;
        }

        const res = await searchPosts(q, nextPage);
        if (!res.error && Array.isArray(res.data) && res.data.length > 0) {
          setResults((prev) =>
            prev ? orderPosts([...prev, ...res.data]) : orderPosts(res.data),
          );
          setPage(nextPage);
          setHasMore(true);
        } else {
          setHasMore(false);
        }
      }
    } catch (e) {
      setHasMore(false);
      setError('Could not load more posts due to a network issue.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Shop Hub</Text>
        <Text style={styles.subtitle}>Monthly news, stories and updates</Text>
      </View>

      {categories.length > 0 && (
        chipsLoading ? (
          <View style={styles.chipsLoadingRow}>
            <ActivityIndicator color="#ff1f3d" />
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoriesRow}
          >
            <Pressable
              style={[
                styles.categoryPill,
                !selectedCategorySlug && styles.categoryPillSelected,
              ]}
              onPress={() => handleSelectCategory(null)}
            >
              <Text style={styles.categoryText} numberOfLines={1}>
                All
              </Text>
            </Pressable>
            {categories.map((cat) => (
              <Pressable
                key={cat.id}
                style={[
                  styles.categoryPill,
                  selectedCategorySlug === cat.slug && styles.categoryPillSelected,
                ]}
                onPress={() => handleSelectCategory(cat)}
              >
                <Text style={styles.categoryText} numberOfLines={1}>
                  {cat.name}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        )
      )}

      <View style={styles.searchRow}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search updates, tips, news..."
          placeholderTextColor="#666"
          style={styles.searchInput}
          returnKeyType="search"
          onSubmitEditing={handleSearch}
        />
        <Pressable style={styles.searchButton} onPress={handleSearch}>
          <Text style={styles.searchButtonText}>Search</Text>
        </Pressable>
      </View>

      {loading && (
        <View style={styles.centered}>
          <ActivityIndicator color="#ff1f3d" />
        </View>
      )}

      {error && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {!loading && !error && results && results.length === 0 && (
        <Text style={styles.emptyText}>No posts found. Try a different keyword.</Text>
      )}

      {!loading && results && results.length > 0 && (
        <FlatList
          data={results.filter(Boolean) as BlogPost[]}
          keyExtractor={(item, index) => String(item.id ?? index)}
          contentContainerStyle={styles.listContent}
          refreshing={refreshing}
          onRefresh={handleRefresh}
          renderItem={({ item }) => {
            if (!item) return null;

            const slug = item.slug || String(item.id ?? 'post');
            const title = item.title || item.name || 'Untitled post';
            const excerpt = item.excerpt || item.description || '';
            const content = item.content || '';
            const image = (item.image || (item as any).image_url) as string | undefined;

            return (
              <Pressable
                style={styles.postCard}
                onPress={() => {
                  router.push({
                    pathname: '/shop-hub/[slug]',
                    params: {
                      slug,
                      title,
                      excerpt,
                      content,
                      image,
                    },
                  });
                }}
              >
                <View style={styles.postRow}>
                  <View style={styles.postTextWrapper}>
                    <Text style={styles.postTitle} numberOfLines={2}>
                      {title}
                    </Text>
                    {excerpt ? (
                      <Text style={styles.postExcerpt} numberOfLines={3}>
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
          }}
          ListFooterComponent={
            hasMore
              ? loading
                ? (
                    <View style={styles.loadMoreSpinnerRow}>
                      <ActivityIndicator color="#ff1f3d" />
                    </View>
                  )
                : (
                    <Pressable style={styles.loadMoreButton} onPress={handleLoadMore}>
                      <Text style={styles.loadMoreText}>Load more</Text>
                    </Pressable>
                  )
              : null
          }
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
  header: {
    marginBottom: 16,
  },
  title: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
  },
  subtitle: {
    color: '#aaaaaa',
    fontSize: 13,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 16,
  },
  searchInput: {
    flex: 1,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#1a1a1a',
    paddingHorizontal: 14,
    paddingVertical: 8,
    color: '#ffffff',
    backgroundColor: '#0b0b0b',
    marginRight: 8,
  },
  searchButton: {
    borderRadius: 999,
    backgroundColor: '#ff1f3d',
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  searchButtonText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 13,
  },
  centered: {
    alignItems: 'center',
    marginTop: 16,
  },
  errorBanner: {
    marginTop: 8,
    marginBottom: 4,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: '#3a0b12',
    borderWidth: 1,
    borderColor: '#ff6b81',
  },
  errorText: {
    color: '#ff6b81',
    fontSize: 14,
    marginTop: 0,
  },
  emptyText: {
    color: '#aaaaaa',
    fontSize: 14,
    marginTop: 8,
  },
  listContent: {
    paddingBottom: 24,
  },
  categoriesRow: {
    paddingVertical: 12,
    marginTop: 6,
    marginBottom: 14,
  },
  chipsLoadingRow: {
    paddingVertical: 12,
    marginTop: 6,
    marginBottom: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryPill: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#1a1a1a',
    paddingHorizontal: 16,
    paddingVertical: 10,
    minHeight: 36,
    marginRight: 8,
    backgroundColor: '#050505',
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryPillSelected: {
    backgroundColor: '#ff1f3d22',
    borderColor: '#ff1f3d',
  },
  categoryText: {
    color: '#ffffff',
    fontSize: 13,
  },
  postCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1a1a1a',
    padding: 12,
    marginBottom: 12,
    backgroundColor: '#0b0b0b',
  },
  postRow: {
    flexDirection: 'row',
  },
  postTextWrapper: {
    flex: 1,
    paddingRight: 10,
  },
  postTitle: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 4,
  },
  postExcerpt: {
    color: '#dddddd',
    fontSize: 13,
    lineHeight: 18,
  },
  postImage: {
    width: 72,
    height: 72,
    borderRadius: 10,
    backgroundColor: '#111',
  },
  postImagePlaceholder: {
    opacity: 0.6,
  },
  loadMoreButton: {
    marginTop: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#1a1a1a',
    paddingVertical: 8,
    alignItems: 'center',
  },
  loadMoreSpinnerRow: {
    marginTop: 8,
    paddingVertical: 8,
    alignItems: 'center',
  },
  loadMoreText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '600',
  },
});
