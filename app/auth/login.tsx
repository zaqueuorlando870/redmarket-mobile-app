import { useState } from 'react';
import { View, Text, TextInput, StyleSheet, Pressable, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import * as api from '@/lib/api';

export default function LoginScreen() {
  const router = useRouter();
  const { login, loading } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [secondaryMessage, setSecondaryMessage] = useState<string | null>(null);

  const handleSubmit = async () => {
    setError(null);
    setMessage(null);
    setSecondaryMessage(null);
    
    try {
      const res = await login({ email, password });
      
      if (res.error) {
        const fieldMessages = res.errors
          ? Object.values(res.errors).flat()
          : [];
        setError(fieldMessages.join('\n') || res.message || 'Login failed');
      } else {
        setMessage('Logged in successfully');
        // Small delay to allow the UI to update before navigation
        setTimeout(() => {
          // Navigate to the home screen
          router.replace({
            pathname: '/(tabs)',
            // @ts-ignore - This is a workaround for a known issue with expo-router
            params: { _t: Date.now() } // Force re-render
          });
        }, 100);
      }
    } catch (err) {
      console.error('Login error:', err);
      setError('An error occurred during login. Please try again.');
    }
  };

  const handleForgotPassword = () => {
    router.push('/auth/forgot-password');
  };

  const handleResendVerification = async () => {
    setError(null);
    setSecondaryMessage(null);
    if (!email) {
      setSecondaryMessage('Enter your email above first.');
      return;
    }
    const res = await api.resendVerification({ email });
    if (res.error) {
      const fieldMessages = res.errors
        ? Object.values(res.errors).flat()
        : [];
      setSecondaryMessage(
        fieldMessages.join('\n') || res.message || 'Could not resend email.',
      );
    } else {
      setSecondaryMessage(res.message || 'Verification email sent if account exists.');
    }
  };

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.input}
        placeholder="Email"
        placeholderTextColor="#777"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
      />

      <TextInput
        style={styles.input}
        placeholder="Password"
        placeholderTextColor="#777"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />

      {error && <Text style={styles.error}>{error}</Text>}
      {message && <Text style={styles.message}>{message}</Text>}
      {secondaryMessage && <Text style={styles.secondaryMessage}>{secondaryMessage}</Text>}

      <Pressable style={styles.button} onPress={handleSubmit} disabled={loading}>
        {loading ? (
          <ActivityIndicator color="#ffffff" />
        ) : (
          <Text style={styles.buttonText}>Login</Text>
        )}
      </Pressable>

      <View style={styles.linksRow}>
        <Pressable onPress={handleForgotPassword}>
          <Text style={styles.linkText}>Forgot password?</Text>
        </Pressable>
        <Pressable onPress={handleResendVerification}>
          <Text style={styles.linkText}>Resend verification email</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#050505',
    paddingHorizontal: 50,
    paddingVertical: 4,
    justifyContent: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 24,
  },
  input: {
    backgroundColor: '#141414',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: '#ff1f3d',
    color: '#ffffff',
    marginBottom: 16,
  },
  button: {
    marginTop: 8,
    borderRadius: 999,
    backgroundColor: '#ff1f3d',
    paddingVertical: 12,
    alignItems: 'center',
  },
  buttonText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 16,
  },
  error: {
    color: '#ff6b81',
    marginBottom: 8,
  },
  message: {
    color: '#4ade80',
    marginBottom: 8,
  },
  secondaryMessage: {
    color: '#aaaaaa',
    marginBottom: 8,
    fontSize: 12,
  },
  linksRow: {
    marginTop: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  linkText: {
    color: '#ff6b81',
    fontSize: 13,
  },
});
