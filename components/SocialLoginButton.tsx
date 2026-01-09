import { StyleSheet, View, Pressable, Text, ActivityIndicator } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';

type SocialLoginButtonProps = {
  provider: 'google' | 'facebook';
  onPress: () => Promise<void>;
  loading: boolean;
};

export default function SocialLoginButton({ provider, onPress, loading }: SocialLoginButtonProps) {
  const getProviderConfig = () => {
    switch (provider) {
      case 'google':
        return {
          icon: 'google',
          color: '#DB4437',
          text: 'Continue with Google',
        };
      case 'facebook':
        return {
          icon: 'facebook',
          color: '#4267B2',
          text: 'Continue with Facebook',
        };
    }
  };

  const { icon, color, text } = getProviderConfig();

  return (
    <Pressable
      style={[styles.button, { borderColor: color }]}
      onPress={onPress}
      disabled={loading}
    >
      {loading ? (
        <ActivityIndicator color={color} />
      ) : (
        <View style={styles.buttonContent}>
          <FontAwesome5 name={icon} size={20} color={color} style={styles.icon} />
          <Text style={[styles.buttonText, { color }]}>{text}</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 12,
    backgroundColor: '#fff',
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    marginRight: 12,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '500',
  },
});
