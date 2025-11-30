import { Pressable, Text, StyleSheet, PressableProps } from 'react-native';

interface CategoryPillProps {
  label: string;
  selected?: boolean;
  onPress?: PressableProps['onPress'];
}

export function CategoryPill({ label, selected, onPress }: CategoryPillProps) {
  return (
    <Pressable
      style={[styles.container, selected && styles.selectedContainer]}
      onPress={onPress}
    >
      <Text style={[styles.label, selected && styles.selectedLabel]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#111',
    marginRight: 8,
  },
  selectedContainer: {
    backgroundColor: '#ff1f3d',
  },
  label: {
    color: '#fff',
    fontSize: 13,
  },
  selectedLabel: {
    fontWeight: '600',
  },
});
