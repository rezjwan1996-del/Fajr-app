import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'fajr_sound';

export type SoundKey = 'alarm1' | 'alarm2';

export const SOUND_FILES: Record<SoundKey, any> = {
  alarm1: require('../assets/alarm1.wav'),
  alarm2: require('../assets/alarm2.wav'),
};

export const SOUND_OPTIONS: { key: SoundKey; labelKey: string; descriptionKey: string; icon: string }[] = [
  { key: 'alarm1', labelKey: 'soundPicker.optionAlarm1', descriptionKey: 'soundPicker.optionAlarm1Description', icon: '🔔' },
  { key: 'alarm2', labelKey: 'soundPicker.optionAlarm2', descriptionKey: 'soundPicker.optionAlarm2Description', icon: '🔔' },
];

export async function saveSoundChoice(sound: SoundKey): Promise<void> {
  await AsyncStorage.setItem(KEY, sound);
}

export async function loadSoundChoice(): Promise<SoundKey> {
  const value = await AsyncStorage.getItem(KEY);
  if (value === 'alarm1' || value === 'alarm2') return value;
  return 'alarm1';
}
