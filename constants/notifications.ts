import * as Notifications from 'expo-notifications';
import { loadSoundChoice } from './sounds';

const ALARM_IDENTIFIER = 'fajr-alarm';

const SOUND_FILENAMES: Record<string, string> = {
  alarm1: 'alarm1.wav',
  alarm2: 'alarm2.wav',
  adhan: 'adhan.mp3',
};

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function requestPermissions(): Promise<boolean> {
  const { status } = await Notifications.requestPermissionsAsync({
    ios: {
      allowAlert: true,
      allowBadge: true,
      allowSound: true,
    },
  });
  return status === 'granted';
}

export async function scheduleFajrAlarm(hour: number, minute: number): Promise<void> {
  await cancelFajrAlarm();

  const soundKey = await loadSoundChoice();
  const soundFile = SOUND_FILENAMES[soundKey] ?? 'alarm1.wav';

  const now = new Date();
  const next = new Date();
  next.setHours(hour, minute, 0, 0);
  if (next <= now) {
    next.setDate(next.getDate() + 1);
  }

  await Notifications.scheduleNotificationAsync({
    identifier: ALARM_IDENTIFIER,
    content: {
      title: 'Fajr tijd 🌙',
      body: 'Tijd om op te staan voor Fajr',
      sound: soundFile,
      interruptionLevel: 'timeSensitive' as const,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: next,
    },
  });
}

export async function cancelFajrAlarm(): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(ALARM_IDENTIFIER);
  await Notifications.cancelScheduledNotificationAsync(`${ALARM_IDENTIFIER}-snooze`);
}

export async function cancelPersistentSnoozeAlarm(): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(`${ALARM_IDENTIFIER}-snooze`);
  await Notifications.dismissAllNotificationsAsync();
}
export async function schedulePersistentSnoozeAlarm(secondsFromNow: number = 10): Promise<void> {
  const soundKey = await loadSoundChoice();
  const soundFile = SOUND_FILENAMES[soundKey] ?? 'alarm1.wav';

  const snoozeDate = new Date(Date.now() + secondsFromNow * 1000);

  await Notifications.scheduleNotificationAsync({
    identifier: `${ALARM_IDENTIFIER}-snooze`,
    content: {
      title: 'Fajr tijd 🌙',
      body: 'Scan voltooien om het alarm te stoppen',
      sound: soundFile,
      interruptionLevel: 'timeSensitive' as const,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: snoozeDate,
    },
  });

  console.log('[PersistentSnooze] gepland over', secondsFromNow, 'sec');
}