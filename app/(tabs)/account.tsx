import { View, Text, StyleSheet, FlatList, Pressable, ActivityIndicator, Image } from 'react-native';
import { useEffect, useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { getMe, updateAvatar, UserProfile } from '@/lib/api';

const ACCOUNT_OPTIONS = [
  { id: 'orders', label: 'My Orders' },
  { id: 'address', label: 'Shipping Addresses' },
  { id: 'settings', label: 'Account Settings' },
  { id: 'change-password', label: 'Change Password' },
  { id: 'support', label: 'Help & Support' },
];

export default function AccountScreen() {
  const router = useRouter();
  const { token, logout } = useAuth();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!token) {
      setProfile(null);
      setLoading(false);
      setError(null);
      return;
    }

    let isMounted = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await getMe(token);
        if (!isMounted) return;
        if (!res.error && res.data) {
          setProfile(res.data);
        } else if (res.message) {
          setError(res.message);
        }
      } catch {
        if (isMounted) setError('Failed to load profile');
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    load();
    return () => {
      isMounted = false;
    };
  }, [token]);

  if (!token) {
    return (
      <View style={styles.containerCentered}>
        <View style={styles.centerBlock}>
          <Pressable
            style={[styles.authButton, styles.authPrimary]}
            onPress={() => router.push('/auth/login')}
          >
            <Text style={styles.authPrimaryText}>Login</Text>
          </Pressable>
          <Pressable
            style={[styles.authButton, styles.authSecondary]}
            onPress={() => router.push('/auth/register')}
          >
            <Text style={styles.authSecondaryText}>Create account</Text>
          </Pressable>
        </View>
        <View style={styles.bottomInfo}>
          <Text style={styles.guestTitle}>Welcome to ReD Market On</Text>
          <Text style={styles.guestSubtitle}>
            Sign in or create an account to view your orders and manage your profile.
          </Text>
        </View>
      </View>
    );
  }

  if (loading && !profile) {
    // Skeleton state for account screen while profile is loading
    return (
      <View style={styles.container}>
        <View style={styles.profileCard}>
          <View style={styles.header}>
            <View style={styles.skeletonAvatar} />
            <View style={styles.skeletonProfileLines}>
              <View style={styles.skeletonLineWide} />
              <View style={styles.skeletonLineMedium} />
            </View>
          </View>
        </View>
        <FlatList
          data={[1, 2, 3, 4]}
          keyExtractor={(item) => String(item)}
          contentContainerStyle={styles.listContent}
          renderItem={() => (
            <View style={styles.skeletonOptionRow}>
              <View style={styles.skeletonLineFull} />
            </View>
          )}
        />
      </View>
    );
  }

  const user = {
    name: profile?.name || 'RedMarket User',
    email: profile?.email || 'user@example.com',
  };

  const initials = user.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase();

  const avatarUrl =
    (profile as any)?.avatar_url ||
    (profile as any)?.avatar ||
    (profile as any)?.avatar_thumb ||
    (profile as any)?.avatar_with_sizes?.thumb ||
    null;

  const handleChangeAvatar = async () => {
    if (!token) return;

    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (perm.status !== 'granted') {
        setError('Permission to access photos is required to update avatar');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.8,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        return;
      }

      const asset = result.assets[0];
      const uri = asset.uri;
      const fileName = asset.fileName || 'avatar.jpg';
      const mimeType = asset.mimeType || 'image/jpeg';

      const res = await updateAvatar(token, {
        uri,
        name: fileName,
        type: mimeType,
      });

      if (!res.error && res.data) {
        setProfile(res.data);
        setError(null);
      } else if (res.message) {
        setError(res.message);
      }
    } catch (e) {
      setError('Failed to update avatar');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.profileCard}>
        <View style={styles.header}>
          <Pressable style={styles.avatar} onPress={handleChangeAvatar}>
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={styles.avatarImage} />
            ) : (
              <Text style={styles.avatarText}>{initials}</Text>
            )}
          </Pressable>
          <View>
            <Text style={styles.name}>{user.name}</Text>
            <Text style={styles.email}>{user.email}</Text>
          </View>
        </View>
      </View>
      <FlatList
        data={ACCOUNT_OPTIONS}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <Pressable
            style={styles.optionRow}
            onPress={() => {
              if (item.id === 'orders') {
                router.push('/account/orders');
              } else if (item.id === 'address') {
                router.push('/account/addresses');
              } else if (item.id === 'settings') {
                router.push('/account/edit-profile');
              } else if (item.id === 'change-password') {
                router.push('/account/change-password');
              } else if (item.id === 'support') {
                router.push('/account/support');
              }
            }}
          >
            <Text style={styles.optionLabel}>{item.label}</Text>
          </Pressable>
        )}
      />
      <Pressable style={styles.logoutButton} onPress={logout}>
        <Text style={styles.logoutText}>Logout</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#050505',
  },
  containerCentered: {
    flex: 1,
    backgroundColor: '#050505',
    paddingHorizontal: 50,
    paddingVertical: 24,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 16,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#ff1f3d',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: 28,
  },
  avatarText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 20,
  },
  name: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
  },
  email: {
    color: '#aaaaaa',
    fontSize: 13,
    marginTop: 4,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  optionRow: {
    paddingVertical: 22,
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: '#101010',
    marginBottom: 10,
  },
  optionLabel: {
    color: '#ffffff',
    fontSize: 16,
  },
  guestTitle: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 8,
    paddingTop: 0,
    textAlign: 'center',
  },
  guestSubtitle: {
    color: '#aaaaaa',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20,
    paddingTop: 0,
  },
  bottomInfo: {
    paddingTop: 20,
    paddingBottom: 8,
  },
  centerBlock: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  profileCard: {
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 8,
    borderRadius: 16,
    backgroundColor: '#0b0b0b',
    borderWidth: 1,
    borderColor: '#161616',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  skeletonAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#191919',
    marginRight: 16,
  },
  skeletonProfileLines: {
    flex: 1,
    justifyContent: 'center',
    gap: 6,
  },
  skeletonLineWide: {
    width: '60%',
    height: 14,
    borderRadius: 6,
    backgroundColor: '#191919',
  },
  skeletonLineMedium: {
    width: '40%',
    height: 12,
    borderRadius: 6,
    backgroundColor: '#191919',
  },
  skeletonOptionRow: {
    paddingVertical: 22,
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: '#101010',
    marginBottom: 10,
  },
  skeletonLineFull: {
    width: '70%',
    height: 14,
    borderRadius: 6,
    backgroundColor: '#191919',
  },
  authButton: {
    width: '100%',
    borderRadius: 999,
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 10,
  },
  authPrimary: {
    backgroundColor: '#ff1f3d',
  },
  authPrimaryText: {
    color: '#ffffff',
    fontWeight: '700',
  },
  authSecondary: {
    borderWidth: 1,
    borderColor: '#ff1f3d',
  },
  authSecondaryText: {
    color: '#ff1f3d',
    fontWeight: '600',
  },
  logoutButton: {
    marginHorizontal: 16,
    marginVertical: 16,
    borderRadius: 999,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: '#101010',
    borderWidth: 1,
    borderColor: '#ff1f3d',
  },
  logoutText: {
    color: '#ff1f3d',
    fontWeight: '600',
  },
});
