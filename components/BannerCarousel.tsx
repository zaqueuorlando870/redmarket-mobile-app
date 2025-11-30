import { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, ScrollView, Dimensions, Image, NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

const { width } = Dimensions.get('window');

interface BannerCarouselProps {
  banners: string[];
}

export function BannerCarousel({ banners }: BannerCarouselProps) {
  const scrollRef = useRef<ScrollView | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (!banners || banners.length === 0) return;

    const interval = setInterval(() => {
      const nextIndex = (currentIndex + 1) % banners.length;
      setCurrentIndex(nextIndex);
      if (scrollRef.current) {
        scrollRef.current.scrollTo({ x: nextIndex * width, animated: true });
      }
    }, 4000);

    return () => clearInterval(interval);
  }, [currentIndex, banners]);

  const handleMomentumScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / width);
    setCurrentIndex(index);
  };

  return (
    <View style={styles.container}>
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleMomentumScrollEnd}
      >
        {banners.map((banner, index) => (
          <View key={index} style={styles.bannerWrapper}>
            <View style={styles.bannerBackgroundContainer}>
              <Image
                source={{ uri: banner }}
                style={styles.bannerBackground}
                resizeMode="cover"
                blurRadius={14}
              />
              <View style={styles.bannerOverlay} />
            </View>
            <Image
              source={{ uri: banner }}
              style={styles.bannerImage}
              resizeMode="cover"
            />
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 240,
    marginBottom: 16,
  },
  bannerWrapper: {
    width,
    paddingHorizontal: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bannerBackgroundContainer: {
    position: 'absolute',
    left: 16,
    right: 16,
    top: 0,
    bottom: 0,
    borderRadius: 16,
    overflow: 'hidden',
  },
  bannerBackground: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  bannerOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  bannerImage: {
    width: '100%',
    height: '100%',
    borderRadius: 16,
  },
});
