import { Platform } from 'react-native';
import {
  requestAlarmPermission,
  scheduleFixedAlarm,
  createAlarmButton,
} from '@raphckrman/react-native-alarm-kit';

let scheduledAlarmId: string | null = null;

export function isAlarmKitAvailable(): boolean {
  try {
    return Platform.OS === 'ios';
  } catch {
    return false;
  }
}

export async function requestAlarmKitPermission(): Promise<boolean> {
  try {
    if (!isAlarmKitAvailable()) return false;
    return await requestAlarmPermission();
  } catch {
    return false;
  }
}

export async function scheduleAlarmKit(hour: number, minute: number): Promise<boolean> {
  try {
    if (!isAlarmKitAvailable()) return false;

    const now = new Date();
    const alarm = new Date();
    alarm.setHours(hour, minute, 0, 0);
    if (alarm <= now) alarm.setDate(alarm.getDate() + 1);

    const stopBtn = await createAlarmButton('stop', '#ffffff', 'stop.circle');
    const snoozeBtn = await createAlarmButton('repeat', '#ffffff', 'repeat.circle');

    const success = await scheduleFixedAlarm(
      'Fajr tijd',
      stopBtn,
      '#C8A96E',
      snoozeBtn,
      Math.floor(alarm.getTime() / 1000),
    );

    console.log('AlarmKit scheduled:', success);
    return success;
  } catch (error) {
    console.log('AlarmKit error:', error);
    return false;
  }
}

export async function cancelAlarmKit(): Promise<void> {
  try {
    scheduledAlarmId = null;
  } catch {}
}
