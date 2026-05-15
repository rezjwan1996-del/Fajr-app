import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'fajr_time';
const STREAK_KEY = 'streak_data';
const SCAN_OBJECT_KEY = 'scan_object';

export interface StreakData {
  currentStreak: number;
  lastCompletedDate: string; // YYYY-MM-DD
  longestStreak: number;
}

export async function saveStreakData(data: StreakData): Promise<void> {
  await AsyncStorage.setItem(STREAK_KEY, JSON.stringify(data));
}

export async function loadStreakData(): Promise<StreakData> {
  const value = await AsyncStorage.getItem(STREAK_KEY);
  if (value) return JSON.parse(value);
  return { currentStreak: 0, lastCompletedDate: '', longestStreak: 0 };
}

export async function saveFajrTime(hour: number, minute: number): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify({ hour, minute }));
}

export async function loadFajrTime(): Promise<{ hour: number; minute: number }> {
  const value = await AsyncStorage.getItem(KEY);
  if (value) {
    return JSON.parse(value);
  }
  return { hour: 5, minute: 57 };
}

const ONBOARDING_KEY = 'onboarding_complete';

export async function saveOnboardingComplete(): Promise<void> {
  await AsyncStorage.setItem(ONBOARDING_KEY, 'true');
}

export async function loadOnboardingComplete(): Promise<boolean> {
  const value = await AsyncStorage.getItem(ONBOARDING_KEY);
  return value === 'true';
}

const ALARM_PERMISSION_KEY = 'alarm_permission_shown';

export async function saveAlarmPermissionShown(): Promise<void> {
  await AsyncStorage.setItem(ALARM_PERMISSION_KEY, 'true');
}

export async function loadAlarmPermissionShown(): Promise<boolean> {
  const value = await AsyncStorage.getItem(ALARM_PERMISSION_KEY);
  return value === 'true';
}

const ALARM_CHALLENGE_KEY = 'alarm_challenge_active';

export async function saveAlarmChallengeActive(active: boolean): Promise<void> {
  await AsyncStorage.setItem(ALARM_CHALLENGE_KEY, active ? 'true' : 'false');
}

export async function loadAlarmChallengeActive(): Promise<boolean> {
  const value = await AsyncStorage.getItem(ALARM_CHALLENGE_KEY);
  return value === 'true';
}

const ALARM_ENABLED_KEY = 'fajr_alarm_enabled';

export async function saveAlarmEnabled(enabled: boolean): Promise<void> {
  await AsyncStorage.setItem(ALARM_ENABLED_KEY, enabled ? 'true' : 'false');
}

export async function loadAlarmEnabled(): Promise<boolean> {
  const value = await AsyncStorage.getItem(ALARM_ENABLED_KEY);
  return value === null ? true : value === 'true';
}

const ALARM_TRIGGER_TS_KEY = 'alarm_trigger_timestamp';

export async function saveAlarmTriggerTimestamp(unixSeconds: number): Promise<void> {
  await AsyncStorage.setItem(ALARM_TRIGGER_TS_KEY, String(unixSeconds));
  console.log('[Storage] alarmTriggerTimestamp opgeslagen:', unixSeconds);
}

export async function loadAlarmTriggerTimestamp(): Promise<number | null> {
  const val = await AsyncStorage.getItem(ALARM_TRIGGER_TS_KEY);
  return val ? Number(val) : null;
}

export async function clearAlarmTriggerTimestamp(): Promise<void> {
  await AsyncStorage.removeItem(ALARM_TRIGGER_TS_KEY);
  console.log('[Storage] alarmTriggerTimestamp gewist');
}

export async function saveScanObject(choice: 'wc' | 'douche' | 'wasbak'): Promise<void> {
  await AsyncStorage.setItem(SCAN_OBJECT_KEY, choice);
}

export async function loadScanObject(): Promise<'wc' | 'douche' | 'wasbak' | null> {
  const value = await AsyncStorage.getItem(SCAN_OBJECT_KEY);
  if (value === 'wc' || value === 'douche' || value === 'wasbak') return value;
  return null;
}

const LANGUAGE_KEY = 'app_language';

export async function saveLanguage(language: string): Promise<void> {
  await AsyncStorage.setItem(LANGUAGE_KEY, language);
  console.log('[Storage] language saved:', language);
}

export async function loadLanguage(): Promise<string | null> {
  const value = await AsyncStorage.getItem(LANGUAGE_KEY);
  console.log('[Storage] language loaded:', value ?? 'not set (will use default)');
  return value;
}
