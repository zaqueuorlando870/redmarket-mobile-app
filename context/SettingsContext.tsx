import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

type SettingsContextType = {
  hapticFeedback: boolean;
  toggleHapticFeedback: () => Promise<void>;
};

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export const SettingsProvider: React.FC<{children: React.ReactNode}> = ({ children }) => {
  const [hapticFeedback, setHapticFeedback] = useState(true);

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const saved = await AsyncStorage.getItem('@hapticFeedback');
        if (saved !== null) {
          setHapticFeedback(JSON.parse(saved));
        }
      } catch (error) {
        console.error('Failed to load haptic settings', error);
      }
    };
    loadSettings();
  }, []);

  const toggleHapticFeedback = async () => {
    const newValue = !hapticFeedback;
    setHapticFeedback(newValue);
    try {
      await AsyncStorage.setItem('@hapticFeedback', JSON.stringify(newValue));
    } catch (error) {
      console.error('Failed to save haptic settings', error);
    }
  };

  return (
    <SettingsContext.Provider value={{ hapticFeedback, toggleHapticFeedback }}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
};
