import { Stack, useLocalSearchParams } from 'expo-router';
import { WebView } from 'react-native-webview';
import { View, StyleSheet, ActivityIndicator } from 'react-native';

export default function CheckoutWebView() {
  const { html, title = 'Checkout', baseUrl = 'https://redmarket-on.com' } = useLocalSearchParams<{
    html: string;
    title?: string;
    baseUrl?: string;
  }>();

  if (!html) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#e60000" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          title: title as string,
          headerBackTitle: 'Back',
        }}
      />
      <WebView
        source={{ html: html as string, baseUrl }}
        style={styles.webview}
        startInLoadingState={true}
        renderLoading={() => (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#e60000" />
          </View>
        )}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        originWhitelist={['*']}
        allowsBackForwardNavigationGestures={true}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  webview: {
    flex: 1,
  },
  loadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
  },
});
