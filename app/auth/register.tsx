import { useState } from 'react';
import { View, Text, TextInput, StyleSheet, Pressable, ActivityIndicator, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import * as api from '@/lib/api';

export default function RegisterScreen() {
  const router = useRouter();
  const { register, loading } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
   const [emailStatus, setEmailStatus] = useState<string | null>(null);

  const handleSubmit = async () => {
    setError(null);
    setMessage(null);
    setEmailStatus(null);
    const res = await register({
      name,
      email,
      phone,
      password,
      password_confirmation: passwordConfirmation,
    });

    if (res.error) {
      const fieldMessages = res.errors
        ? Object.values(res.errors).flat()
        : [];
      setError(
        fieldMessages.join('\n') || res.message || 'Registration failed',
      );
    } else {
      setMessage(res.message || 'Registered successfully');
      router.back();
    }
  };

  const handleCheckEmail = async () => {
    setEmailStatus(null);
    if (!email) {
      setEmailStatus('Enter an email first.');
      return;
    }
    const res = await api.checkEmail({ email });
    if (res.error) {
      const fieldMessages = res.errors
        ? Object.values(res.errors).flat()
        : [];
      setEmailStatus(
        fieldMessages.join('\n') || res.message || 'Could not check email.',
      );
    } else if (res.data?.exists) {
      setEmailStatus('This email is already registered.');
    } else {
      setEmailStatus('This email is available.');
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <TextInput
        style={styles.input}
        placeholder="Full name"
        placeholderTextColor="#777"
        value={name}
        onChangeText={setName}
      />

      <TextInput
        style={styles.input}
        placeholder="Email"
        placeholderTextColor="#777"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
      />

      <Pressable style={styles.checkEmailButton} onPress={handleCheckEmail}>
        <Text style={styles.checkEmailText}>Check email availability</Text>
      </Pressable>
      {emailStatus && <Text style={styles.emailStatus}>{emailStatus}</Text>}

      <TextInput
        style={styles.input}
        placeholder="Phone"
        placeholderTextColor="#777"
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
      />

      <TextInput
        style={styles.input}
        placeholder="Password"
        placeholderTextColor="#777"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />

      <TextInput
        style={styles.input}
        placeholder="Confirm password"
        placeholderTextColor="#777"
        value={passwordConfirmation}
        onChangeText={setPasswordConfirmation}
        secureTextEntry
      />

      {error && <Text style={styles.error}>{error}</Text>}
      {message && <Text style={styles.message}>{message}</Text>}

      <Pressable style={styles.button} onPress={handleSubmit} disabled={loading}>
        {loading ? (
          <ActivityIndicator color="#ffffff" />
        ) : (
          <Text style={styles.buttonText}>Register</Text>
        )}
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#050505',
  },
  content: {
    paddingHorizontal: 50,
    paddingVertical: 4,
    paddingTop: 250,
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
  checkEmailButton: {
    alignSelf: 'flex-start',
    marginBottom: 6,
  },
  checkEmailText: {
    color: '#ff6b81',
    fontSize: 13,
  },
  emailStatus: {
    color: '#aaaaaa',
    fontSize: 12,
    marginBottom: 12,
  },
});
