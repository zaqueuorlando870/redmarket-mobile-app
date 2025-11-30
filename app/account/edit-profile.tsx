import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, ActivityIndicator, Alert, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { getMe, updateProfile, UserProfile, UpdateProfilePayload } from '@/lib/api';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';

export default function EditProfileScreen() {
  const router = useRouter();
  const { token } = useAuth();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [description, setDescription] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState(''); // raw value for API, e.g. 'male' | 'female' | 'other'
  const [dobDate, setDobDate] = useState<Date | null>(null);
  const [showDobPicker, setShowDobPicker] = useState(false);
  const [showGenderOptions, setShowGenderOptions] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      if (!token) return;
      setLoading(true);
      try {
        const res = await getMe(token);
        if (!isMounted) return;
        if (!res.error && res.data) {
          setProfile(res.data);
          setName(res.data.name || '');
          setEmail(res.data.email || '');
          const maybePhone = (res.data as any).phone;
          if (typeof maybePhone === 'string') {
            setPhone(maybePhone);
          }
          const maybeDescription = (res.data as any).description;
          if (typeof maybeDescription === 'string') {
            setDescription(maybeDescription);
          }
          const maybeDob = (res.data as any).dob;
          if (typeof maybeDob === 'string') {
            const trimmedDob = maybeDob.includes('T')
              ? maybeDob.split('T')[0]
              : maybeDob;
            setDob(trimmedDob);
            const parsed = new Date(trimmedDob);
            if (!isNaN(parsed.getTime())) {
              setDobDate(parsed);
            }
          }
          const maybeGender = (res.data as any).gender;
          if (typeof maybeGender === 'string') {
            setGender(maybeGender);
          }
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    load();
    return () => {
      isMounted = false;
    };
  }, [token]);

  const handleDobPickerChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowDobPicker(false);
    }
    if (selectedDate) {
      setDobDate(selectedDate);
      const year = selectedDate.getFullYear();
      const month = String(selectedDate.getMonth() + 1).padStart(2, '0');
      const day = String(selectedDate.getDate()).padStart(2, '0');
      setDob(`${year}-${month}-${day}`);
    }
  };

  const handleDobPress = () => {
    setShowDobPicker(true);
  };

  const handleGenderSelect = (value: string) => {
    setGender(value);
    setShowGenderOptions(false);
  };

  const handleSave = async () => {
    if (!token) return;
    // Backend expects Y-m-d format, and max length 20, so send plain 'YYYY-MM-DD'
    let dobForApi: string | undefined = dob;
    if (dob && !/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
      dobForApi = undefined;
    }
    const payload: UpdateProfilePayload = {
      name,
      email,
      phone,
      description,
      dob: dobForApi,
      gender,
    };

    setSaving(true);
    try {
      const res = await updateProfile(token, payload);
      if (!res.error) {
        router.back();
      } else if (res.message) {
        Alert.alert('Update failed', res.message);
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading && !profile) {
    // Skeleton state for edit profile while profile data is loading
    return (
      <View style={styles.container}>
        <View style={styles.skeletonTitle} />

        <View style={styles.formGroup}>
          <View style={styles.skeletonLabel} />
          <View style={styles.skeletonInput} />
        </View>

        <View style={styles.formGroup}>
          <View style={styles.skeletonLabel} />
          <View style={styles.skeletonInput} />
        </View>

        <View style={styles.formGroup}>
          <View style={styles.skeletonLabel} />
          <View style={styles.skeletonInput} />
        </View>

        <View style={styles.formGroup}>
          <View style={styles.skeletonLabel} />
          <View style={[styles.skeletonInput, styles.skeletonTextarea]} />
        </View>

        <View style={styles.skeletonLinkButton} />
        <View style={styles.skeletonSaveButton} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Edit Profile</Text>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Name</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          style={styles.input}
          placeholder="Your name"
          placeholderTextColor="#666"
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Email</Text>
        <TextInput
          value={email}
          onChangeText={setEmail}
          style={[styles.input, styles.inputDisabled]}
          placeholder="you@example.com"
          placeholderTextColor="#666"
          keyboardType="email-address"
          autoCapitalize="none"
          editable={false}
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Phone</Text>
        <TextInput
          value={phone}
          onChangeText={setPhone}
          style={styles.input}
          placeholder="Phone number"
          placeholderTextColor="#666"
          keyboardType="phone-pad"
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Date of birth</Text>
        <Pressable onPress={handleDobPress}>
          <TextInput
            value={dob}
            editable={false}
            pointerEvents="none"
            style={styles.input}
            placeholder="1993-06-24"
            placeholderTextColor="#666"
          />
        </Pressable>
        {showDobPicker && (
          <DateTimePicker
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            value={dobDate || new Date(1990, 0, 1)}
            onChange={handleDobPickerChange}
          />
        )}
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Gender</Text>
        <Pressable onPress={() => setShowGenderOptions((prev) => !prev)}>
          <View style={styles.input}>
            <Text style={{ color: gender ? '#ffffff' : '#666666' }}>
              {gender ? gender.charAt(0).toUpperCase() + gender.slice(1) : 'Select gender'}
            </Text>
          </View>
        </Pressable>
        {showGenderOptions && (
          <View style={styles.selectMenu}>
            <Pressable onPress={() => handleGenderSelect('male')} style={styles.selectOption}>
              <Text style={styles.selectOptionText}>Male</Text>
            </Pressable>
            <Pressable onPress={() => handleGenderSelect('female')} style={styles.selectOption}>
              <Text style={styles.selectOptionText}>Female</Text>
            </Pressable>
            <Pressable onPress={() => handleGenderSelect('other')} style={styles.selectOption}>
              <Text style={styles.selectOptionText}>Other</Text>
            </Pressable>
          </View>
        )}
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Description</Text>
        <TextInput
          value={description}
          onChangeText={setDescription}
          style={[styles.input, styles.textarea]}
          placeholder="Tell us about yourself"
          placeholderTextColor="#666"
          multiline
        />
      </View>

      <Pressable onPress={() => router.push('/account/change-password')} style={styles.linkButton}>
        <Text style={styles.linkText}>Change password</Text>
      </Pressable>

      <Pressable style={styles.saveButton} onPress={handleSave} disabled={saving}>
        <Text style={styles.saveButtonText}>{saving ? 'Saving…' : 'Save changes'}</Text>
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
  containerCentered: {
    flex: 1,
    backgroundColor: '#050505',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 24,
  },
  skeletonTitle: {
    width: '50%',
    height: 22,
    borderRadius: 8,
    backgroundColor: '#191919',
    marginBottom: 24,
  },
  formGroup: {
    marginBottom: 16,
  },
  skeletonLabel: {
    width: '30%',
    height: 12,
    borderRadius: 6,
    backgroundColor: '#191919',
    marginBottom: 6,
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
  inputDisabled: {
    opacity: 0.6,
  },
  skeletonInput: {
    borderRadius: 10,
    height: 44,
    backgroundColor: '#191919',
  },
  textarea: {
    height: 100,
    textAlignVertical: 'top',
  },
  skeletonTextarea: {
    height: 100,
  },
  saveButton: {
    marginTop: 24,
    borderRadius: 999,
    backgroundColor: '#ff1f3d',
    paddingVertical: 12,
    alignItems: 'center',
  },
  skeletonSaveButton: {
    marginTop: 24,
    borderRadius: 999,
    height: 48,
    backgroundColor: '#191919',
  },
  saveButtonText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 15,
  },
  linkButton: {
    marginTop: 12,
    marginBottom: 12,
  },
  skeletonLinkButton: {
    marginTop: 12,
    marginBottom: 12,
    width: '45%',
    height: 18,
    borderRadius: 6,
    backgroundColor: '#191919',
  },
  linkText: {
    color: '#ff6b81',
    fontSize: 13,
  },
  selectMenu: {
    marginTop: 4,
    borderRadius: 10,
    backgroundColor: '#0b0b0b',
    borderWidth: 1,
    borderColor: '#1a1a1a',
    overflow: 'hidden',
  },
  selectOption: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  selectOptionText: {
    color: '#ffffff',
    fontSize: 14,
  },
});
