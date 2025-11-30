import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, ActivityIndicator, FlatList, Modal } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { updateAddress, CreateAddressPayload, getCountries, Country } from '@/lib/api';

export default function EditAddressScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    id: string;
    name?: string;
    email?: string;
    phone?: string;
    country?: string;
    state?: string;
    city?: string;
    address?: string;
    zip_code?: string;
  }>();
  const { token } = useAuth();

  const [name, setName] = useState(params.name || '');
  const [email, setEmail] = useState(params.email || '');
  const [phone, setPhone] = useState(params.phone || '');
  const [country, setCountry] = useState(params.country || '');
  const [state, setState] = useState(params.state || '');
  const [city, setCity] = useState(params.city || '');
  const [address, setAddress] = useState(params.address || '');
  const [zip, setZip] = useState(params.zip_code || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [countries, setCountries] = useState<Country[]>([]);
  const [countryPickerVisible, setCountryPickerVisible] = useState(false);

  useEffect(() => {
    const loadCountries = async () => {
      const res = await getCountries();
      if (!res.error && Array.isArray(res.data)) {
        setCountries(res.data);
      }
    };
    loadCountries();
  }, []);

  const handleSave = async () => {
    if (!token || !params.id) return;
    if (!name || !phone || !country || !state || !city || !address) {
      setError('Please fill in all required fields');
      return;
    }

    const payload: CreateAddressPayload = {
      name,
      email,
      phone,
      country,
      state,
      city,
      address,
      is_default: true,
      zip_code: zip || undefined,
    };

    setSaving(true);
    setError(null);
    try {
      const res = await updateAddress(token, Number(params.id), payload);
      if (res.error) {
        setError(res.message || 'Failed to update address');
      } else {
        router.back();
      }
    } finally {
      setSaving(false);
    }
  };

  if (!token) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={styles.errorText}>Please sign in to edit an address.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Edit Address</Text>

      {error && <Text style={styles.errorText}>{error}</Text>}

      <View style={styles.formGroup}>
        <Text style={styles.label}>Country</Text>
        <Pressable style={styles.input} onPress={() => setCountryPickerVisible(true)}>
          <Text style={country ? styles.inputText : styles.placeholderText}>
            {country || 'Select country'}
          </Text>
        </Pressable>
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>State</Text>
        <TextInput
          value={state}
          onChangeText={setState}
          style={styles.input}
          placeholder="California"
          placeholderTextColor="#666"
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>City</Text>
        <TextInput
          value={city}
          onChangeText={setCity}
          style={styles.input}
          placeholder="Los Angeles"
          placeholderTextColor="#666"
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Address</Text>
        <TextInput
          value={address}
          onChangeText={setAddress}
          style={[styles.input, styles.textarea]}
          placeholder="123 Main St"
          placeholderTextColor="#666"
          multiline
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>ZIP Code</Text>
        <TextInput
          value={zip}
          onChangeText={setZip}
          style={styles.input}
          placeholder="90001"
          placeholderTextColor="#666"
          keyboardType="number-pad"
        />
      </View>

      <Pressable style={styles.saveButton} onPress={handleSave} disabled={saving}>
        {saving ? (
          <ActivityIndicator color="#ffffff" />
        ) : (
          <Text style={styles.saveButtonText}>Save changes</Text>
        )}
      </Pressable>

      <Modal
        visible={countryPickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCountryPickerVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Select country</Text>
            <FlatList
              data={countries}
              keyExtractor={(item) => item.code}
              renderItem={({ item }) => (
                <Pressable
                  style={styles.countryRow}
                  onPress={() => {
                    setCountry(item.name);
                    setCountryPickerVisible(false);
                  }}
                >
                  <Text style={styles.countryText}>{item.name}</Text>
                </Pressable>
              )}
            />
            <Pressable onPress={() => setCountryPickerVisible(false)} style={styles.modalCloseButton}>
              <Text style={styles.modalCloseText}>Close</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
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
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 16,
  },
  errorText: {
    color: '#ff6b81',
    fontSize: 14,
    marginBottom: 12,
  },
  formGroup: {
    marginBottom: 14,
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
  inputText: {
    color: '#ffffff',
  },
  placeholderText: {
    color: '#666666',
  },
  textarea: {
    height: 80,
    textAlignVertical: 'top',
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
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '80%',
    maxHeight: '70%',
    backgroundColor: '#050505',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1a1a1a',
  },
  modalTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  countryRow: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a1a',
  },
  countryText: {
    color: '#ffffff',
    fontSize: 14,
  },
  modalCloseButton: {
    marginTop: 12,
    alignItems: 'center',
  },
  modalCloseText: {
    color: '#ff6b81',
    fontSize: 14,
    fontWeight: '600',
  },
});
