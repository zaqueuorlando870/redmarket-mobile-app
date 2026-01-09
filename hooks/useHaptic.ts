import * as Haptics from 'expo-haptics';
import { useSettings } from '@/context/SettingsContext';

export const useHaptic = () => {
  const { hapticFeedback } = useSettings();

  const triggerHaptic = async (type: 'light' | 'medium' | 'heavy' = 'medium') => {
    if (!hapticFeedback) return;

    try {
      switch (type) {
        case 'light':
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          break;
        case 'heavy':
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
          break;
        case 'medium':
        default:
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
    } catch (error) {
      console.error('Haptic feedback error:', error);
    }
  };

  return { triggerHaptic };
};
