import { useState } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, ActivityIndicator, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { updatePassword, UpdatePasswordPayload } from '@/lib/api';

export default function ChangePasswordScreen() {
  const router = useRouter();
  const { token } = useAuth();

  const [oldPassword, setOldPassword] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    if (!token) return;
    if (!password || password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    const payload: UpdatePasswordPayload = {
      password,
      old_password: oldPassword,
    };

    setSaving(true);
    try {
      const res = await updatePassword(token, payload);
      if (!res.error) {
        setError(null);
        Alert.alert('Success', 'Password updated', [{ text: 'OK', onPress: () => router.back() }]);
      } else if (res.message) {
        setError(res.message);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Change Password</Text>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Current password</Text>
        <TextInput
          value={oldPassword}
          onChangeText={setOldPassword}
          style={styles.input}
          secureTextEntry
          placeholder="Enter current password"
          placeholderTextColor="#666"
        />
      </View>

      {error && <Text style={styles.errorText}>{error}</Text>}

      <View style={styles.formGroup}>
        <Text style={styles.label}>New password</Text>
        <TextInput
          value={password}
          onChangeText={setPassword}
          style={styles.input}
          secureTextEntry
          placeholder="Enter new password"
          placeholderTextColor="#666"
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Confirm new password</Text>
        <TextInput
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          style={styles.input}
          secureTextEntry
          placeholder="Confirm new password"
          placeholderTextColor="#666"
        />
      </View>

      <Pressable style={styles.saveButton} onPress={handleSave} disabled={saving}>
        <Text style={styles.saveButtonText}>{saving ? 'Saving…' : 'Save password'}</Text>
      </Pressable>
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
  title: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 24,
  },
  formGroup: {
    marginBottom: 16,
  },
  label: {
    color: '#aaaaaa',
    fontSize: 13,
    marginBottom: 6,
  },
  input: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1a1a1a',
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#ffffff',
    backgroundColor: '#0b0b0b',
  },
  saveButton: {
    marginTop: 24,
    borderRadius: 999,
    backgroundColor: '#ff1f3d',
    paddingVertical: 12,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 15,
  },
  errorText: {
    color: '#ff6b81',
    fontSize: 13,
    marginTop: 8,
  },
});
