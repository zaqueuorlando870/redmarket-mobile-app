import React from 'react';
import { View, Switch, Text, StyleSheet, ScrollView } from 'react-native';
import { useSettings } from '@/context/SettingsContext';

export default function SettingsScreen() {
  const { hapticFeedback, toggleHapticFeedback } = useSettings();

  return (
    <ScrollView style={styles.container}>
      <View style={styles.setting}>
        <Text style={styles.settingText}>Haptic Feedback</Text>
        <Switch
          value={hapticFeedback}
          onValueChange={toggleHapticFeedback}
          trackColor={{ false: '#767577', true: '#ff1f3d' }}
          thumbColor={hapticFeedback ? '#fff' : '#f4f3f4'}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#050505',
    padding: 16,
  },
  setting: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a1a',
  },
  settingText: {
    color: '#fff',
    fontSize: 16,
  },
});
