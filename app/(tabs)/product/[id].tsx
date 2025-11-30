import { useEffect, useState, useMemo } from 'react';
import { useLocalSearchParams } from 'expo-router';
import {
  View,
  Text,
  StyleSheet,
  Image,
  ScrollView,
  Pressable,
} from 'react-native';
import {
  getProductBySlug,
  getRelatedProducts,
  getProductReviews,
  addToCart,
  Product,
  ProductReview,
} from '@/lib/api';
import { ProductCard } from '@/components/ProductCard';
import { useCart } from '@/context/CartContext';

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const slug = Array.isArray(id) ? id[0] : id;

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [related, setRelated] = useState<Product[] | null>(null);
  const [reviews, setReviews] = useState<ProductReview[] | null>(null);
  const [addingToCart, setAddingToCart] = useState(false);
  const { addItem } = useCart();

  useEffect(() => {
    if (!slug) {
      setError('Product not found');
      setLoading(false);
      return;
    }

    let isMounted = true;

    const load = async () => {
      try {
        const [productRes, relatedRes, reviewsRes] = await Promise.all([
          getProductBySlug(slug),
          getRelatedProducts(slug),
          getProductReviews(slug),
        ]);

        if (!isMounted) return;

        if (productRes.error || !productRes.data) {
          setError(productRes.message || 'Product not found');
        } else {
          setProduct(productRes.data);
        }

        if (!relatedRes.error && Array.isArray(relatedRes.data)) {
          setRelated(relatedRes.data);
        } else {
          setRelated([]);
        }

        if (!reviewsRes.error && Array.isArray(reviewsRes.data)) {
          setReviews(reviewsRes.data);
        } else {
          setReviews([]);
        }
      } catch {
        if (isMounted) setError('Failed to load product');
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    load();
    return () => {
      isMounted = false;
    };
  }, [slug]);

  const mainImageUrl = useMemo(() => {
    if (!product) return null;

    const imageWithSizes: any =
      (product as any).image_with_sizes || (product as any).images_with_sizes;
    if (imageWithSizes && typeof imageWithSizes === 'object' && Array.isArray(imageWithSizes.origin)) {
      const originUrl = imageWithSizes.origin[0];
      if (typeof originUrl === 'string' && originUrl.length > 0) {
        return originUrl;
      }
    }

    if (product.image_url) return product.image_url;

    const images: unknown = (product as any).images;
    if (Array.isArray(images) && images.length > 0) {
      const first = images[0];
      const url = typeof first === 'string' ? first : (first as any)?.url || (first as any)?.image_url;
      if (typeof url === 'string' && url.length > 0) return url;
    }

    const thumbs: unknown = (product as any).images_thumb;
    if (Array.isArray(thumbs) && thumbs.length > 0) {
      const first = thumbs[0];
      const url = typeof first === 'string' ? first : (first as any)?.url || (first as any)?.image_url;
      if (typeof url === 'string' && url.length > 0) return url;
    }

    return null;
  }, [product]);

  const hasContent = product?.content && String(product.content).trim().length > 0;
  const rawDescription = hasContent
    ? product?.content
    : product?.description || '';
  const plainDescription = rawDescription
    ? String(rawDescription).replace(/<[^>]+>/g, '')
    : '';

  const formatMaybeDate = (value: string) => {
    const trimmed = value.trim();
    // Try simple YYYY-MM-DD first
    const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (isoMatch) {
      const [_, y, m, d] = isoMatch;
      const date = new Date(Number(y), Number(m) - 1, Number(d));
      if (!isNaN(date.getTime())) {
        return date.toLocaleDateString();
      }
    }
    return trimmed;
  };

  const descriptionBlocks = plainDescription
    ? plainDescription
        .split(/\n+/)
        .map((line) => line.trim())
        .filter((line) => line.length > 0)
        .map((line) => {
          if (/^[-*•]\s+/.test(line)) {
            return { type: 'bullet', text: line.replace(/^[-*•]\s+/, '') } as const;
          }
          if (/^>/.test(line)) {
            return { type: 'quote', text: line.replace(/^>\s*/, '') } as const;
          }
          if (/^https?:\/\//i.test(line)) {
            return { type: 'link', text: line } as const;
          }

          const kvIndex = line.indexOf(':');
          if (kvIndex > 0 && kvIndex < line.length - 1) {
            const label = line.slice(0, kvIndex).trim();
            const valueRaw = line.slice(kvIndex + 1).trim();
            if (label.length > 0 && valueRaw.length > 0 && label.length <= 30) {
              const value = formatMaybeDate(valueRaw);
              return { type: 'meta', label, value } as const;
            }
          }

          return { type: 'paragraph', text: line } as const;
        })
    : [];

  const handleAddToCart = async () => {
    if (!product || addingToCart) return;

    setAddingToCart(true);
    try {
      await addToCart(product.id, 1);

      addItem({
        id: product.id,
        title: product.name,
        price: product.price,
        quantity: 1,
        price_formatted: product.price_formatted,
      });
    } finally {
      setAddingToCart(false);
    }
  };

  if (loading) {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.skeletonImage} />

        <View style={styles.body}>
          <View style={styles.skeletonTitle} />
          <View style={[styles.skeletonLine, { width: '40%', marginTop: 8 }]} />

          <View style={styles.priceRow}>
            <View style={[styles.skeletonLine, { width: '30%' }]} />
            <View style={[styles.skeletonChip, { marginLeft: 8 }]} />
            <View style={[styles.skeletonChip, { marginLeft: 8 }]} />
          </View>

          <View style={styles.descriptionSection}>
            <View style={styles.skeletonLine} />
            <View style={styles.skeletonLine} />
            <View style={[styles.skeletonLine, { width: '60%' }]} />
          </View>
        </View>

        <View style={styles.relatedSection}>
          <View style={[styles.skeletonLine, { width: '40%', marginBottom: 12 }]} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.relatedRow}>
            <View style={styles.relatedCardWrapper}>
              <View style={styles.skeletonRelatedCard} />
            </View>
            <View style={styles.relatedCardWrapper}>
              <View style={styles.skeletonRelatedCard} />
            </View>
            <View style={styles.relatedCardWrapper}>
              <View style={styles.skeletonRelatedCard} />
            </View>
          </ScrollView>
        </View>

        <View style={styles.reviewsSection}>
          <View style={[styles.skeletonLine, { width: '30%', marginBottom: 12 }]} />
          <View style={styles.reviewRow}>
            <View style={[styles.skeletonLine, { width: '50%', marginBottom: 6 }]} />
            <View style={styles.skeletonLine} />
            <View style={[styles.skeletonLine, { width: '70%' }]} />
          </View>
        </View>
      </ScrollView>
    );
  }

  if (error || !product) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={styles.errorText}>{error || 'Product not found'}</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {mainImageUrl ? (
        <Image source={{ uri: mainImageUrl }} style={styles.image} resizeMode="contain" />
      ) : (
        <View style={styles.imagePlaceholder} />
      )}

      <View style={styles.body}>
        <Text style={styles.title}>{product.name}</Text>
        {product.store?.name ? (
          <Text style={styles.storeText}>{product.store.name}</Text>
        ) : null}
        <View style={styles.priceRow}>
          <Text style={styles.price}>{product.price_formatted}</Text>
          {typeof product.sale_percent === 'number' && product.sale_percent > 0 ? (
            <View style={styles.saleChip}>
              <Text style={styles.saleChipText}>{`${product.sale_percent}% Discount`}</Text>
            </View>
          ) : null}
          {product.stock_status_label ? (
            <View
              style={[
                styles.stockChip,
                product.is_out_of_stock && styles.stockChipOut,
              ]}
            >
              <Text style={styles.stockChipText}>{product.stock_status_label}</Text>
            </View>
          ) : null}
        </View>

        {descriptionBlocks.length > 0 && (
          <View style={styles.descriptionSection}>
            {descriptionBlocks.map((block, index) => {
              if (block.type === 'bullet') {
                return (
                  <View key={index} style={styles.bulletRow}>
                    <Text style={styles.bulletDot}>•</Text>
                    <Text style={styles.description}>{block.text}</Text>
                  </View>
                );
              }

              if (block.type === 'quote') {
                return (
                  <View key={index} style={styles.quoteBlock}>
                    <Text style={styles.quoteText}>{block.text}</Text>
                  </View>
                );
              }

              if (block.type === 'meta') {
                return (
                  <View key={index} style={styles.metaRow}>
                    <Text style={styles.metaLabel}>{block.label}:</Text>
                    <Text style={styles.metaValue}>{block.value}</Text>
                  </View>
                );
              }

              if (block.type === 'link') {
                return (
                  <Text key={index} style={styles.linkText} numberOfLines={2}>
                    {block.text}
                  </Text>
                );
              }

              return (
                <Text key={index} style={styles.description}>
                  {block.text}
                </Text>
              );
            })}
          </View>
        )}
      </View>

      <View style={styles.ctaRow}>
        <Pressable style={styles.secondaryCta} onPress={handleAddToCart} disabled={addingToCart}>
          <Text style={styles.secondaryCtaText}>{addingToCart ? 'Adding…' : 'Add to Cart'}</Text>
        </Pressable>
      </View>

      {related && related.length > 0 && (
        <View style={styles.relatedSection}>
          <Text style={styles.relatedTitle}>Related products</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.relatedRow}
          >
            {related.map((item) => (
              <View key={item.id} style={styles.relatedCardWrapper}>
                <ProductCard
                  slug={item.slug}
                  title={item.name}
                  price={item.price_formatted}
                  image={item.image_url}
                  fullWidth
                />
              </View>
            ))}
          </ScrollView>
        </View>
      )}

      {reviews && (
        <View style={styles.reviewsSection}>
          <Text style={styles.reviewsTitle}>Reviews</Text>
          {reviews.length === 0 ? (
            <Text style={styles.reviewsEmpty}>No reviews yet.</Text>
          ) : (
            reviews.map((review) => (
              <View key={review.id} style={styles.reviewRow}>
                <Text style={styles.reviewMeta}>
                  {review.author_name || 'Anonymous'} • {review.rating ?? '-'}★
                </Text>
                {review.title ? (
                  <Text style={styles.reviewTitle}>{review.title}</Text>
                ) : null}
                {review.comment ? (
                  <Text style={styles.reviewBody}>{review.comment}</Text>
                ) : null}
              </View>
            ))
          )}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#050505',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingBottom: 24,
  },
  image: {
    width: '100%',
    height: 420,
    backgroundColor: '#111',
  },
  imagePlaceholder: {
    width: '100%',
    height: 420,
    backgroundColor: '#111',
  },
  body: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  storeText: {
    color: '#b0b0b0',
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 6,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  title: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 8,
  },
  price: {
    color: '#ff1f3d',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 0,
  },
  saleChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 31, 61, 0.2)',
    borderWidth: 1,
    borderColor: '#ff1f3d',
  },
  saleChipText: {
    color: '#ff6b81',
    fontSize: 11,
    fontWeight: '700',
  },
  stockChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(46, 204, 113, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(46, 204, 113, 0.9)',
  },
  stockChipOut: {
    backgroundColor: 'rgba(192, 57, 43, 0.18)',
    borderColor: 'rgba(231, 76, 60, 0.9)',
  },
  stockChipText: {
    color: '#ecf0f1',
    fontSize: 11,
    fontWeight: '600',
  },
  description: {
    color: '#dddddd',
    fontSize: 14,
    lineHeight: 20,
  },
  quoteBlock: {
    marginTop: 4,
    marginBottom: 3,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderLeftWidth: 2,
    borderLeftColor: '#444',
    backgroundColor: '#0a0a0a',
    borderRadius: 8,
  },
  quoteText: {
    color: '#cccccc',
    fontSize: 13,
    lineHeight: 18,
    fontStyle: 'italic',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 2,
    marginBottom: 2,
  },
  metaLabel: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
    marginRight: 4,
  },
  metaValue: {
    color: '#dddddd',
    fontSize: 13,
  },
  descriptionSection: {
    marginTop: 4,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 3,
  },
  bulletDot: {
    color: '#dddddd',
    fontSize: 15,
    marginRight: 6,
    lineHeight: 20,
  },
  linkText: {
    color: '#ff6b81',
    fontSize: 14,
    textDecorationLine: 'underline',
    marginBottom: 6,
  },
  errorText: {
    color: '#ff6b81',
    fontSize: 16,
  },
  ctaRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginTop: 24,
    gap: 12,
  },
  secondaryCta: {
    flex: 1,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#ff1f3d',
    paddingVertical: 12,
    alignItems: 'center',
  },
  secondaryCtaText: {
    color: '#ff1f3d',
    fontWeight: '600',
  },
  primaryCta: {
    flex: 1,
    borderRadius: 999,
    backgroundColor: '#ff1f3d',
    paddingVertical: 12,
    alignItems: 'center',
  },
  primaryCtaText: {
    color: '#ffffff',
    fontWeight: '700',
  },
  relatedSection: {
    marginTop: 32,
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  relatedTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
  },
  relatedRow: {
    paddingRight: 0,
  },
  relatedCardWrapper: {
    width: 150,
    marginRight: 20,
  },
  reviewsSection: {
    marginTop: 16,
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  reviewsTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
  },
  reviewsEmpty: {
    color: '#999999',
    fontSize: 13,
    marginTop: 12,
  },
  reviewRow: {
    borderTopWidth: 1,
    borderTopColor: '#1a1a1a',
    paddingVertical: 10,
  },
  reviewMeta: {
    color: '#aaaaaa',
    fontSize: 12,
    marginBottom: 2,
  },
  reviewTitle: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  reviewBody: {
    color: '#dddddd',
    fontSize: 13,
  },
});
