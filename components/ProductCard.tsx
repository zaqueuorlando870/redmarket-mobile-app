import { View, Text, StyleSheet, Image, Pressable } from 'react-native';
import { useRouter } from 'expo-router';

interface ProductCardProps {
  slug: string;
  title: string;
  price: string;
  image: string;
  fullWidth?: boolean;
}

export function ProductCard({ slug, title, price, image, fullWidth }: ProductCardProps) {
  const router = useRouter();

  const handlePress = () => {
    router.push(`/(tabs)/product/${slug}`);
  };

  return (
    <Pressable
      style={fullWidth ? styles.containerFullWidth : styles.container}
      onPress={handlePress}
    >
      {image ? (
        <Image source={{ uri: image }} style={styles.image} />
      ) : (
        <View style={[styles.image, styles.imagePlaceholder]}>
          <Text style={styles.imagePlaceholderText}>No image</Text>
        </View>
      )}
      <Text numberOfLines={2} style={styles.title}>
        {title}
      </Text>
      <Text style={styles.price}>{price}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '48%',
    backgroundColor: '#111',
    borderRadius: 12,
    padding: 8,
    marginBottom: 10,
  },
  containerFullWidth: {
    width: '100%',
    backgroundColor: '#111',
    borderRadius: 12,
    padding: 8,
    marginBottom: 10,
  },
  image: {
    width: '100%',
    height: 130,
    borderRadius: 10,
    marginBottom: 8,
    backgroundColor: '#222',
  },
  imagePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  imagePlaceholderText: {
    color: '#666',
    fontSize: 12,
  },
  title: {
    color: '#fff',
    fontSize: 13,
    marginBottom: 4,
  },
  price: {
    color: '#ff1f3d',
    fontWeight: '700',
    fontSize: 14,
  },
});
