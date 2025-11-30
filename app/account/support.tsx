import { View, Text, StyleSheet, Pressable, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const SUPPORT_EMAIL = 'client@redmarket-on.com';
const SUPPORT_WHATSAPP = '0682536726';
const SUPPORT_WHATSAPP_CHANNEL_EN =
  'https://whatsapp.com/channel/0029VaYkWfdIHphNLgEtL73v';
const SUPPORT_WHATSAPP_CHANNEL_PT =
  'https://whatsapp.com/channel/0029Vb61EYZDZ4LccxGBJM2p';

export default function SupportScreen() {
  const handleEmailPress = () => {
    const subject = encodeURIComponent('Support request');
    const mailto = `mailto:${SUPPORT_EMAIL}?subject=${subject}`;
    Linking.openURL(mailto).catch(() => {
      // ignore for now
    });
  };

  const handleWhatsAppPress = () => {
    const phoneInternational = `+27${SUPPORT_WHATSAPP.replace(/^0/, '')}`;
    const url = `https://wa.me/${encodeURIComponent(phoneInternational)}`;
    Linking.openURL(url).catch(() => {
      // ignore for now
    });
  };

  const handleWhatsAppChannelPress = () => {
    Linking.openURL(SUPPORT_WHATSAPP_CHANNEL_EN).catch(() => {
      // ignore for now
    });
  };

  const handleWhatsAppChannelPtPress = () => {
    Linking.openURL(SUPPORT_WHATSAPP_CHANNEL_PT).catch(() => {
      // ignore for now
    });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Support</Text>
      <Text style={styles.subtitle}>
        If you need help with your orders or account, you can reach us using the
        details below.
      </Text>

      <View style={styles.card}>
        <View style={styles.cardHeaderRow}>
          <Ionicons name="mail-outline" size={18} color="#ffffff" style={styles.cardIcon} />
          <Text style={styles.cardTitle}>Email</Text>
        </View>
        <Pressable onPress={handleEmailPress}>
          <Text style={styles.linkText}>{SUPPORT_EMAIL}</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <View style={styles.cardHeaderRow}>
          <Ionicons
            name="logo-whatsapp"
            size={18}
            color="#25D366"
            style={styles.cardIcon}
          />
          <Text style={styles.cardTitle}>WhatsApp</Text>
        </View>
        <Pressable onPress={handleWhatsAppPress}>
          <Text style={styles.linkText}>{SUPPORT_WHATSAPP}</Text>
        </Pressable>
        <Text style={styles.cardNote}>Tap to open WhatsApp chat</Text>
      </View>

      <View style={styles.card}>
        <View style={styles.cardHeaderRow}>
          <Ionicons
            name="megaphone-outline"
            size={18}
            color="#25D366"
            style={styles.cardIcon}
          />
          <Text style={styles.cardTitle}>WhatsApp channel (English updates)</Text>
        </View>
        <Pressable onPress={handleWhatsAppChannelPress}>
          <Text style={styles.linkText} numberOfLines={2}>
            {SUPPORT_WHATSAPP_CHANNEL_EN}
          </Text>
        </Pressable>
        <Text style={styles.cardNote}>Tap to join the English announcement channel</Text>
      </View>

      <View style={styles.card}>
        <View style={styles.cardHeaderRow}>
          <Ionicons
            name="megaphone-outline"
            size={18}
            color="#25D366"
            style={styles.cardIcon}
          />
          <Text style={styles.cardTitle}>WhatsApp canal (Português)</Text>
        </View>
        <Pressable onPress={handleWhatsAppChannelPtPress}>
          <Text style={styles.linkText} numberOfLines={2}>
            {SUPPORT_WHATSAPP_CHANNEL_PT}
          </Text>
        </Pressable>
        <Text style={styles.cardNote}>Toque para entrar no canal em português</Text>
      </View>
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
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 8,
  },
  subtitle: {
    color: '#aaaaaa',
    fontSize: 14,
    marginBottom: 20,
  },
  card: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1a1a1a',
    paddingVertical: 14,
    paddingHorizontal: 14,
    marginBottom: 12,
    backgroundColor: '#0b0b0b',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  cardIcon: {
    marginRight: 6,
  },
  cardTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 6,
  },
  linkText: {
    color: '#ff6b81',
    fontSize: 15,
    fontWeight: '600',
  },
  cardNote: {
    marginTop: 4,
    color: '#777777',
    fontSize: 12,
  },
});
