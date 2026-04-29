import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'fajr_sound';

export type SoundKey = 'alarm1' | 'alarm2' | 'adhan';

export const SOUND_FILES: Record<SoundKey, any> = {
  alarm1: require('../assets/alarm1.wav'),
  alarm2: require('../assets/alarm2.wav'),
  adhan:  require('../assets/adhan.mp3'),
};

export const SOUND_OPTIONS: { key: SoundKey; label: string; description: string; icon: string }[] = [
  { key: 'alarm1', label: 'Alarm 1', description: 'Klassiek wekkergeluid', icon: '🔔' },
  { key: 'alarm2', label: 'Alarm 2', description: 'Rustiger toon',          icon: '🔔' },
  { key: 'adhan',  label: 'Adhaan',  description: 'Fajr oproep',            icon: '🕌' },
];

export async function saveSoundChoice(sound: SoundKey): Promise<void> {
  await AsyncStorage.setItem(KEY, sound);
}

export async function loadSoundChoice(): Promise<SoundKey> {
  const value = await AsyncStorage.getItem(KEY);
  if (value === 'alarm1' || value === 'alarm2' || value === 'adhan') return value;
  return 'alarm1';
}
