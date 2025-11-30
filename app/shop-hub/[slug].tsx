import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { View, Text, StyleSheet, ScrollView, Image, Pressable, Share } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';

export default function ShopHubPostDetailScreen() {
  const params = useLocalSearchParams<{
    slug?: string;
    title?: string;
    excerpt?: string;
    content?: string;
    image?: string;
    date?: string;
    category?: string;
  }>();

  const slug = (params.slug as string) || '';
  const title = params.title || 'Post';
  const excerpt = params.excerpt || '';
  const content = params.content || excerpt || '';
  const image = params.image || '';
  const date = params.date || '';
  const category = params.category || '';

  const shareUrl = slug ? `redmarket://shop-hub/${slug}` : '';

  const [toastVisible, setToastVisible] = useState(false);

  const blocks = content
    ? String(content)
        .split(/\n+/)
        .map((line) => line.trim())
        .filter((line) => line.length > 0)
        .map((line) => {
          if (/^[-*•]\s+/.test(line)) {
            return { type: 'bullet', text: line.replace(/^[-*•]\s+/, '') } as const;
          }
          if (/^>\s+/.test(line)) {
            return { type: 'quote', text: line.replace(/^>\s+/, '') } as const;
          }
          if (/^note:\s*/i.test(line)) {
            return { type: 'note', text: line.replace(/^note:\s*/i, '') } as const;
          }
          if (/^https?:\/\//i.test(line)) {
            return { type: 'link', text: line } as const;
          }
          return { type: 'paragraph', text: line } as const;
        })
    : [];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerSection}>
        {image ? (
          <Image source={{ uri: image }} style={styles.heroImage} />
        ) : (
          <View style={styles.heroPlaceholder} />
        )}

        <Text style={styles.title}>{title}</Text>
        {(category || date) ? (
          <Text style={styles.meta}>
            {category ? category : ''}
            {category && date ? '  •  ' : ''}
            {date ? date : ''}
          </Text>
        ) : null}

        <View style={styles.shareRow}>
          <Pressable
            style={styles.shareIcon}
            onPress={async () => {
              try {
                await Share.share({
                  title,
                  message: shareUrl || title,
                });
              } catch {}
            }}
          >
            <FontAwesome name="facebook" size={16} color="#ff1f3d" />
          </Pressable>
          <Pressable
            style={styles.shareIcon}
            onPress={async () => {
              try {
                await Share.share({
                  title,
                  message: shareUrl || title,
                });
              } catch {}
            }}
          >
            <FontAwesome name="twitter" size={16} color="#ff1f3d" />
          </Pressable>
          <Pressable
            style={styles.shareIcon}
            onPress={async () => {
              try {
                await Share.share({
                  title,
                  message: shareUrl || title,
                });
              } catch {}
            }}
          >
            <FontAwesome name="linkedin" size={16} color="#ff1f3d" />
          </Pressable>
          <Pressable
            style={styles.shareIcon}
            onPress={async () => {
              try {
                await Share.share({
                  title,
                  message: shareUrl || title,
                });
              } catch {}
            }}
          >
            <FontAwesome name="whatsapp" size={16} color="#ff1f3d" />
          </Pressable>
          <Pressable
            style={styles.shareIcon}
            onPress={async () => {
              if (!shareUrl) return;
              try {
                await Clipboard.setStringAsync(shareUrl);
                setToastVisible(true);
                setTimeout(() => {
                  setToastVisible(false);
                }, 2000);
              } catch {}
            }}
          >
            <FontAwesome name="link" size={16} color="#ff1f3d" />
          </Pressable>
        </View>
      </View>

      {blocks.length > 0 && (
        <View style={styles.bodySection}>
          {blocks.map((block, index) => {
            if (block.type === 'bullet') {
              return (
                <View key={index} style={styles.bulletRow}>
                  <Text style={styles.bulletDot}>•</Text>
                  <Text style={styles.body}>{block.text}</Text>
                </View>
              );
            }
            if (block.type === 'quote') {
              return (
                <View key={index} style={styles.quoteBox}>
                  <Text style={styles.quoteText}>{block.text}</Text>
                </View>
              );
            }
            if (block.type === 'note') {
              return (
                <View key={index} style={styles.noteBox}>
                  <Text style={styles.noteLabel}>NOTE</Text>
                  <Text style={styles.noteText}>{block.text}</Text>
                </View>
              );
            }
            if (block.type === 'link') {
              return (
                <Text key={index} style={styles.linkText} numberOfLines={2}>
                  {block.text}
                </Text>
              );
            }
            return (
              <Text key={index} style={styles.body}>
                {block.text}
              </Text>
            );
          })}
        </View>
      )}

      {toastVisible && (
        <View style={styles.toast}>
          <Text style={styles.toastText}>Link copied</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#050505',
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 32,
  },
  headerSection: {
    marginBottom: 16,
  },
  heroImage: {
    width: '100%',
    height: 200,
    borderRadius: 16,
    marginBottom: 16,
    backgroundColor: '#111',
  },
  heroPlaceholder: {
    width: '100%',
    height: 200,
    borderRadius: 16,
    marginBottom: 16,
    backgroundColor: '#111',
  },
  title: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 8,
  },
  meta: {
    color: '#888888',
    fontSize: 12,
    marginBottom: 8,
  },
  shareRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
    marginBottom: 8,
  },
  shareIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#ff1f3d',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  shareIconText: {
    color: '#ff1f3d',
    fontSize: 13,
    fontWeight: '700',
  },
  excerpt: {
    color: '#aaaaaa',
    fontSize: 14,
    marginBottom: 12,
  },
  bodySection: {
    marginTop: 4,
  },
  body: {
    color: '#dddddd',
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 10,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  bulletDot: {
    color: '#dddddd',
    fontSize: 16,
    marginRight: 8,
    lineHeight: 22,
  },
  quoteBox: {
    borderLeftWidth: 2,
    borderLeftColor: '#ff1f3d',
    paddingLeft: 10,
    marginBottom: 10,
  },
  quoteText: {
    color: '#dddddd',
    fontStyle: 'italic',
    fontSize: 14,
    lineHeight: 20,
  },
  noteBox: {
    borderRadius: 8,
    backgroundColor: '#111111',
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#333333',
  },
  noteLabel: {
    color: '#ffcc66',
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 2,
  },
  noteText: {
    color: '#dddddd',
    fontSize: 14,
    lineHeight: 20,
  },
  linkText: {
    color: '#ff6b81',
    fontSize: 14,
    textDecorationLine: 'underline',
    marginBottom: 10,
  },
  toast: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 24,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: '#222',
    borderWidth: 1,
    borderColor: '#ff1f3d',
    alignItems: 'center',
  },
  toastText: {
    color: '#ffffff',
    fontSize: 12,
  },
});
