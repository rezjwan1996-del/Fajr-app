declare module '@raphckrman/react-native-alarm-kit' {
  export type AlarmButton = unknown;

  export function requestAlarmPermission(): Promise<boolean>;

  export function createAlarmButton(
    label: string,
    color: string,
    icon: string,
  ): Promise<AlarmButton>;

  export function scheduleFixedAlarm(
    title: string,
    stopButton: AlarmButton,
    tintColor: string,
    snoozeButton: AlarmButton,
    unixTimestamp: number,
  ): Promise<boolean>;
}
