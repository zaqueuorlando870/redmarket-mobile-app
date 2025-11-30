import { useMemo } from 'react';
import { StyleSheet, View, ActivityIndicator } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { WebView } from 'react-native-webview';

export default function CheckoutScreen() {
  const params = useLocalSearchParams<{ url?: string }>();
  const checkoutUrl = useMemo(() => {
    if (!params?.url) return null;
    if (Array.isArray(params.url)) {
      return params.url[0];
    }
    return params.url;
  }, [params]);

  if (!checkoutUrl) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator color="#ff1f3d" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <WebView
        source={{ uri: checkoutUrl }}
        startInLoadingState
        renderLoading={() => (
          <View style={[styles.container, styles.centered]}>
            <ActivityIndicator color="#ff1f3d" />
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#050505',
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});
