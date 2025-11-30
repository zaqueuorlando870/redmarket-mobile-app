import { Tabs, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';
import { View, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';

export default function TabsLayout() {
  useFrameworkReady();
  const insets = useSafeAreaInsets();
  const { totalQuantity } = useCart();
  const pathname = usePathname();
  const { token } = useAuth();

  // Hide logo on auth screens and on the Account tab when the user is logged out
  const isAuthPath = pathname.startsWith('/auth');
  const isAccountTabRoot = pathname === '/(tabs)/account';
  const hideForLoggedOutAccount = isAccountTabRoot && !token;
  const showLogo = !isAuthPath && !hideForLoggedOutAccount;

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: '#0b0b0b',
        paddingTop: insets.top,
        overflow: 'hidden',
      }}
    >
      {showLogo && (
        <View
          style={{
            alignItems: 'center',
            paddingTop: 0,
            paddingBottom: 16,
          }}
        >
          <Image
            source={{
              uri: 'https://redmarketonpty.s3.eu-north-1.amazonaws.com/general/a0290055-bc61-4bf9-afd4-4a17de3c6526.webp',
            }}
            style={{ width: 180, height: 40, resizeMode: 'contain', marginTop: -30 }}
          />
        </View>
      )}
      <Tabs
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarActiveTintColor: '#ff1f3d',
          tabBarInactiveTintColor: '#888',
          tabBarStyle: {
            backgroundColor: '#070707',
            borderTopColor: '#1a1a1a',
          },
          tabBarIcon: ({ color, size, focused }) => {
            let iconName: keyof typeof Ionicons.glyphMap = 'home-outline';

            if (route.name === 'index') {
              iconName = focused ? 'home' : 'home-outline';
            } else if (route.name === 'categories') {
              iconName = focused ? 'grid' : 'grid-outline';
            } else if (route.name === 'search') {
              iconName = focused ? 'search' : 'search-outline';
            } else if (route.name === 'shop-hub') {
              iconName = focused ? 'newspaper' : 'newspaper-outline';
            } else if (route.name === 'cart') {
              iconName = focused ? 'cart' : 'cart-outline';
            } else if (route.name === 'account') {
              iconName = focused ? 'person' : 'person-outline';
            }

            return <Ionicons name={iconName} size={size} color={color} />;
          },
          tabBarBadge:
            route.name === 'cart' && totalQuantity > 0 ? totalQuantity : undefined,
        })}
      >
        <Tabs.Screen name="index" options={{ title: 'Home' }} />
        <Tabs.Screen name="categories" options={{ title: 'Categories' }} />
        <Tabs.Screen name="search" options={{ title: 'Search' }} />
        <Tabs.Screen name="shop-hub" options={{ title: 'Shop Hub' }} />
        <Tabs.Screen
          name="product"
          options={{
            // Hide the nested product stack from the tab bar but keep it usable
            href: null,
          }}
        />
        <Tabs.Screen name="cart" options={{ title: 'Cart' }} />
        <Tabs.Screen name="account" options={{ title: 'Account' }} />
      </Tabs>
      <StatusBar style="light" />
    </View>
  );
}
