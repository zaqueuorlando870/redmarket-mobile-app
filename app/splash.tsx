import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { View, Text, StyleSheet, Pressable, Animated, PanResponder, GestureResponderEvent, PanResponderGestureState } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function SplashScreen() {
  const router = useRouter();
  const [stepIndex, setStepIndex] = useState(0);
  const stepAnim = useRef(new Animated.Value(0)).current;
  const iconBounce = useRef(new Animated.Value(0)).current;

  const steps = [
    {
      title: 'Everything you need, in one market',
      description:
        'Browse electronics, beauty and everyday products from trusted stores inside a single experience.',
      icon: 'cart-outline' as const,
    },
    {
      title: 'Search smarter, not harder',
      description:
        'Filter by brand, price and category to quickly find the right product for you.',
      icon: 'search-outline' as const,
    },
    {
      title: 'Meet Robert Aui, your smart helper',
      description:
        'Use Robert Aui to explore deals, compare options and get suggestions while you browse.',
      icon: 'sparkles-outline' as const,
    },
    {
      title: 'Secure payments and fast delivery',
      description:
        'Pay safely, track your parcels and receive updates from local and online partners.',
      icon: 'shield-checkmark' as const,
    },
    {
      title: 'Save favourites and shop anytime',
      description:
        'Build wishlists, follow your favourite products and continue where you left off.',
      icon: 'heart-outline' as const,
    },
  ];

  const isLastStep = stepIndex === steps.length - 1;

  const handlePrimaryPress = () => {
    if (!isLastStep) {
      setStepIndex((prev) => Math.min(prev + 1, steps.length - 1));
      return;
    }
    router.replace('/(tabs)');
  };

  const handleSwipe = (direction: 'left' | 'right') => {
    if (direction === 'left' && !isLastStep) {
      setStepIndex((prev) => Math.min(prev + 1, steps.length - 1));
    } else if (direction === 'right' && stepIndex > 0) {
      setStepIndex((prev) => Math.max(prev - 1, 0));
    }
  };

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_evt: GestureResponderEvent, gestureState: PanResponderGestureState) => {
        const { dx, dy } = gestureState;
        return Math.abs(dx) > 16 && Math.abs(dx) > Math.abs(dy);
      },
      onPanResponderRelease: (_evt: GestureResponderEvent, gestureState: PanResponderGestureState) => {
        const { dx } = gestureState;
        const swipeThreshold = 55;
        if (dx < -swipeThreshold) {
          handleSwipe('left');
        } else if (dx > swipeThreshold) {
          handleSwipe('right');
        }
      },
    }),
  ).current;

  useEffect(() => {
    stepAnim.setValue(0);
    Animated.timing(stepAnim, {
      toValue: 1,
      duration: 320,
      // stepAnim drives width and translateY, so we must NOT use the native driver
      useNativeDriver: false,
    }).start();
  }, [stepIndex, stepAnim]);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(iconBounce, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(iconBounce, {
          toValue: 0,
          duration: 800,
          useNativeDriver: true,
        }),
      ]),
    );

    loop.start();
    return () => {
      loop.stop();
    };
  }, [iconBounce]);

  const iconScale = iconBounce.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.08],
  });

  const iconTranslateY = iconBounce.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -4],
  });

  return (
    <View style={styles.root}>
      <View style={styles.card} {...panResponder.panHandlers}>
        <View style={styles.cardTop}>
          <Animated.View
            style={[
              styles.iconCircle,
              {
                transform: [
                  { scale: iconScale },
                  { translateY: iconTranslateY },
                ],
              },
            ]}
          >
            <Ionicons name={steps[stepIndex].icon} size={40} color="#ffffff" />
          </Animated.View>

          <Animated.View
            style={[
              styles.topTextContainer,
              {
                opacity: stepAnim,
                transform: [
                  {
                    translateY: stepAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [10, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            <Text style={styles.stepTitleTop}>{steps[stepIndex].title}</Text>
            <Text style={styles.stepDescriptionTop}>{steps[stepIndex].description}</Text>
          </Animated.View>
        </View>

        <View style={styles.cardBottom}>
          <View style={styles.progressRow}>
            {steps.map((_, index) => {
              const isActive = index === stepIndex;
              if (isActive) {
                return (
                  <Animated.View
                    key={index}
                    style={[
                      styles.progressDot,
                      styles.progressDotActive,
                      {
                        width: stepAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [18, 34],
                        }),
                      },
                    ]}
                  />
                );
              }

              return <View key={index} style={styles.progressDot} />;
            })}
          </View>

          <Pressable style={styles.ctaButton} onPress={handlePrimaryPress}>
            <Text style={styles.ctaText}>{isLastStep ? 'GET STARTED' : 'NEXT'}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#081729',
    alignItems: 'stretch',
    justifyContent: 'flex-start',
  },
  card: {
    flex: 1,
    borderRadius: 0,
    overflow: 'hidden',
    backgroundColor: '#081729',
  },
  cardTop: {
    flex: 3,
    backgroundColor: '#081729',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 60,
    paddingBottom: 20,
  },
  cardBottom: {
    flex: 2,
    backgroundColor: '#ff1f3d',
    borderTopLeftRadius: 80,
    paddingBottom: 16,
    paddingTop: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTextContainer: {
    marginTop: 20,
    paddingHorizontal: 26,
  },
  stepTitleTop: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 6,
  },
  stepDescriptionTop: {
    color: '#cfd6ff',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    gap: 6,
  },
  progressDot: {
    width: 30,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#b02535',
  },
  progressDotActive: {
    width: 34,
    borderRadius: 17,
    backgroundColor: '#ffffff',
  },
  titleTop: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  titleBottom: {
    color: '#ffffff',
    fontSize: 14,
    marginTop: 4,
    letterSpacing: 3,
  },
  iconCircle: {
    marginTop: 32,
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 2,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaButton: {
    borderRadius: 999,
    borderWidth: 2,
    borderColor: '#ffffff',
    paddingVertical: 14,
    paddingHorizontal: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 1.1,
  },
});
