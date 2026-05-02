import { requireNativeModule } from 'expo-modules-core';

interface AlarmKitModuleInterface {
  isAvailable(): Promise<boolean>;
  checkAuthorizationStatus(): Promise<string>;
  getAndClearAlarmStopped(): Promise<boolean>;
  requestAuthorization(): Promise<string>;
  scheduleTestAlarm(secondsFromNow: number): Promise<string>;
  scheduleAlarm(timestamp: number, title: string): Promise<boolean>;
  cancelAlarm(): Promise<boolean>;
}

let module: AlarmKitModuleInterface | null = null;

try {
  module = requireNativeModule('AlarmKitModule');
} catch {
  module = null;
}

export async function alarmKitIsAvailable(): Promise<boolean> {
  try {
    return await module?.isAvailable() ?? false;
  } catch {
    return false;
  }
}

export async function alarmKitCheckAuthorizationStatus(): Promise<string> {
  try {
    return await module?.checkAuthorizationStatus() ?? 'module_not_loaded';
  } catch (e: any) {
    return 'error: ' + (e?.message ?? 'unknown');
  }
}

export async function alarmKitGetAndClearAlarmStopped(): Promise<boolean> {
  try {
    return await module?.getAndClearAlarmStopped() ?? false;
  } catch {
    return false;
  }
}

export async function alarmKitRequestAuthorization(): Promise<string> {
  try {
    return await module?.requestAuthorization() ?? 'module_not_loaded';
  } catch (e: any) {
    return 'error: ' + (e?.message ?? 'unknown');
  }
}

export async function alarmKitScheduleTestAlarm(secondsFromNow: number): Promise<string> {
  try {
    return await module?.scheduleTestAlarm(secondsFromNow) ?? 'module_not_loaded';
  } catch (e: any) {
    return 'error: ' + (e?.message ?? 'unknown');
  }
}

export async function alarmKitScheduleAlarm(timestamp: number, title: string): Promise<boolean> {
  try {
    return await module?.scheduleAlarm(timestamp, title) ?? false;
  } catch {
    return false;
  }
}

export async function alarmKitCancelAlarm(): Promise<boolean> {
  try {
    return await module?.cancelAlarm() ?? false;
  } catch {
    return false;
  }
}
