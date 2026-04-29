import { NativeModule, requireNativeModule } from 'expo-modules-core';

interface AlarmKitModuleInterface {
  isAvailable(): Promise<boolean>;
  requestAuthorization(): Promise<boolean>;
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

export async function alarmKitRequestAuthorization(): Promise<boolean> {
  try {
    return await module?.requestAuthorization() ?? false;
  } catch {
    return false;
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
