import React, { useCallback, useEffect, useState } from 'react';
import { alarmKitIsAvailable, alarmKitCheckAuthorizationStatus, alarmKitRequestAuthorization, alarmKitScheduleTestAlarm, alarmKitScheduleAlarm, alarmKitGetAndClearAlarmStopped } from '../src/utils/AlarmKitNative';
import {
  Alert,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  ScrollView,
  Linking,
  Modal,
} from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { RootStackParamList } from '../App';
import { Colors } from '../constants/colors';
import { saveFajrTime, loadFajrTime, StreakData } from '../constants/storage';
import { requestPermissions, scheduleFajrAlarm } from '../constants/notifications';
import * as Notifications from 'expo-notifications';
import { useDailyVerse } from '../constants/useDailyVerse';
import { getStreakData, getWeekDays, WEEK_LABELS } from '../constants/streak';

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

function pad(n: number) {
  return n.toString().padStart(2, '0');
}

export default function HomeScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { verse, loading: verseLoading } = useDailyVerse();
  const [streakData, setStreakData] = useState<StreakData>({
    currentStreak: 0,
    lastCompletedDate: '',
    longestStreak: 0,
  });

  const [fajrDate, setFajrDate] = useState<Date>(() => {
    const d = new Date();
    d.setHours(5, 57, 0, 0);
    return d;
  });
  const [showPicker, setShowPicker] = useState(false);
  const [tempDate, setTempDate] = useState<Date>(fajrDate);
  const [alarmConfirmed, setAlarmConfirmed] = useState(false);
  const [alarmKitDebug, setAlarmKitDebug] = useState<string | null>(null);

  useEffect(() => {
    requestPermissions();
    loadFajrTime().then(({ hour, minute }) => {
      const d = new Date();
      d.setHours(hour, minute, 0, 0);
      setFajrDate(d);
    });
  }, []);

  useFocusEffect(
    useCallback(() => {
      getStreakData().then(setStreakData);
    }, [])
  );

  function onPickerChange(_event: DateTimePickerEvent, selected?: Date) {
    if (selected) setTempDate(selected);
  }

  async function confirmTime() {
    setFajrDate(tempDate);
    setShowPicker(false);
    const hour = tempDate.getHours();
    const minute = tempDate.getMinutes();
    await saveFajrTime(hour, minute);

    const useAlarmKit = await alarmKitIsAvailable();

    if (useAlarmKit) {
      const now = new Date();
      const alarmDate = new Date();
      alarmDate.setHours(hour, minute, 0, 0);
      if (alarmDate <= now) alarmDate.setDate(alarmDate.getDate() + 1);
      const timestamp = alarmDate.getTime() / 1000;
      const success = await alarmKitScheduleAlarm(timestamp, 'Fajr');
      Alert.alert(success ? 'AlarmKit alarm gepland' : 'AlarmKit planning mislukt');
    } else {
      await scheduleFajrAlarm(hour, minute);
      const scheduled = await Notifications.getAllScheduledNotificationsAsync();
      console.log('Scheduled notifications:', JSON.stringify(scheduled));
      Alert.alert('Scheduled', JSON.stringify(scheduled.length) + ' notificaties');
    }

    setAlarmConfirmed(true);
    setTimeout(() => setAlarmConfirmed(false), 3000);
    Alert.alert(
      'Belangrijk',
      'Zet je telefoon niet op stil zodat de Fajr wekker je kan wekken.\n\nAndere meldingen kun je uitzetten via Instellingen > Meldingen.',
      [{ text: 'Begrepen' }]
    );
  }

  function cancelPicker() {
    setTempDate(fajrDate);
    setShowPicker(false);
  }

  const timeLabel = `${pad(fajrDate.getHours())}:${pad(fajrDate.getMinutes())}`;

  return (
    <ScrollView style={styles.safeArea} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 24 }]}>
        <Text style={styles.headerGreeting}>As-salamu alaykum</Text>
        <Text style={styles.headerTime}>{timeLabel}</Text>
        <Text style={styles.headerSub}>Fajr — morgen vroeg</Text>
      </View>

      <View style={[styles.body, styles.bodyContent]}>
        {/* Kaart 1 — Fajr wekker */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardLabel}>FAJR WEKKER</Text>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>actief</Text>
            </View>
          </View>

          <Text style={styles.alarmTime}>{timeLabel}</Text>
          <Text style={styles.alarmSub}>Foto scan ingesteld</Text>

          <TouchableOpacity style={styles.button} activeOpacity={0.8} onPress={() => { setTempDate(fajrDate); setShowPicker(true); }}>
            <Text style={styles.buttonText}>Tijd aanpassen</Text>
          </TouchableOpacity>

          {alarmConfirmed && (
            <Text style={styles.alarmConfirmed}>✓ Alarm ingesteld voor {timeLabel}</Text>
          )}
        </View>

        {/* Links onder Fajr wekker kaart */}
        <View style={styles.linksRow}>
          <TouchableOpacity onPress={() => navigation.navigate('SoundPicker')}>
            <Text style={styles.soundLinkText}>Wijzig weksignaal</Text>
          </TouchableOpacity>
          <Text style={styles.linkDivider}>·</Text>
          <TouchableOpacity onPress={() => navigation.navigate('SetupScan')}>
            <Text style={styles.soundLinkText}>Wijzig scan object</Text>
          </TouchableOpacity>
          <Text style={styles.linkDivider}>·</Text>
          <TouchableOpacity onPress={() => Linking.openURL('https://docs.google.com/forms/d/e/1FAIpQLSfmNK6xfoET8Bg66rl0LGQU_ICqsXRXSiVjzYbCBSWrVKGoEA/viewform?usp=publish-editor')}>
            <Text style={styles.soundLinkText}>Feedback geven</Text>
          </TouchableOpacity>
        </View>

        <Modal visible={showPicker} transparent animationType="slide" onRequestClose={cancelPicker}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalSheet}>
              <Text style={styles.modalTitle}>Stel je Fajr tijd in</Text>
              <DateTimePicker
                value={tempDate}
                mode="time"
                is24Hour={true}
                display="spinner"
                onChange={onPickerChange}
                style={styles.modalPicker}
                textColor="#ffffff"
              />
              <View style={styles.modalButtons}>
                <TouchableOpacity style={styles.modalCancelButton} onPress={cancelPicker}>
                  <Text style={styles.modalCancelText}>Annuleer</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.modalConfirmButton} onPress={confirmTime}>
                  <Text style={styles.modalConfirmText}>Bevestig</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* Kaart 2 — Streak */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardLabel}>STREAK</Text>
            {streakData.currentStreak > 0 && (
              <Text style={styles.mashaAllah}>MashaAllah ✦</Text>
            )}
          </View>

          <View style={styles.daysRow}>
            {WEEK_LABELS.map((label, index) => {
              const done = getWeekDays(streakData)[index];
              const isToday = index === WEEK_LABELS.length - 1;
              return (
                <View
                  key={index}
                  style={[
                    styles.dayCircle,
                    isToday && done ? styles.dayCircleToday
                    : done ? styles.dayCircleCompleted
                    : styles.dayCircleEmpty,
                  ]}
                >
                  <Text
                    style={[
                      styles.dayLetter,
                      isToday && done ? styles.dayLetterToday
                      : done ? styles.dayLetterCompleted
                      : styles.dayLetterEmpty,
                    ]}
                  >
                    {label}
                  </Text>
                </View>
              );
            })}
          </View>

          <Text style={styles.streakCount}>
            {streakData.currentStreak === 1 ? '1 dag op rij' : `${streakData.currentStreak} dagen op rij`}
          </Text>
          <Text style={styles.streakGoal}>Doel: 30 dagen</Text>
        </View>

        {/* Kaart 3 — Vers van de dag */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardLabel}>VERS VAN DE DAG</Text>
          </View>

          {verseLoading ? (
            <Text style={styles.loadingText}>Laden...</Text>
          ) : (
            <>
              <Text style={styles.arabicText}>{verse?.arabicText}</Text>
              <Text style={styles.verseTranslation}>{verse?.translation}</Text>
              <Text style={styles.verseSource}>{verse?.reference} — Ibn Kathir</Text>
              <View style={styles.verseDivider} />
              <Text style={styles.tafseeer}>{verse?.tafseerText}</Text>
            </>
          )}
        </View>

        {/* TEST — AlarmKit debug */}
        <TouchableOpacity
          onPress={async () => {
            const available = await alarmKitIsAvailable();
            const status = await alarmKitCheckAuthorizationStatus();
            const request = await alarmKitRequestAuthorization();
            setAlarmKitDebug(
              `available: ${available}\nstatus: ${status}\nrequest: ${request}`
            );
          }}
        >
          <Text>Test AlarmKit toestemming</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={async () => {
            const result = await alarmKitScheduleTestAlarm(60);
            setAlarmKitDebug(`scheduleTestAlarm(60): ${result}`);
          }}
        >
          <Text>Plan testalarm over 60 sec</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={async () => {
            const stopped = await alarmKitGetAndClearAlarmStopped();
            setAlarmKitDebug(`getAndClearAlarmStopped: ${stopped}`);
          }}
        >
          <Text>Check alarm stopped flag</Text>
        </TouchableOpacity>
        {alarmKitDebug !== null && <Text>{alarmKitDebug}</Text>}

      </View>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.primaryDark,
  },
  scrollContent: {
    backgroundColor: Colors.background,
  },

  // Header
  header: {
    backgroundColor: Colors.primaryDark,
    alignItems: 'center',
    paddingBottom: 32,
    paddingHorizontal: 24,
  },
  headerGreeting: {
    fontSize: 13,
    color: '#8e8e93',
    letterSpacing: 0.3,
    marginBottom: 8,
  },
  headerTime: {
    fontSize: 52,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: -1,
    marginBottom: 6,
  },
  headerSub: {
    fontSize: 13,
    color: '#8e8e93',
    letterSpacing: 0.2,
  },

  // Body
  body: {
    backgroundColor: Colors.background,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  bodyContent: {
    padding: 16,
    gap: 12,
    paddingBottom: 24,
  },

  // Card
  card: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  cardLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#8e8e93',
    letterSpacing: 1,
  },

  // Badge
  badge: {
    backgroundColor: Colors.primaryDark,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.goldAccent,
    letterSpacing: 0.3,
  },

  // Alarm card
  alarmTime: {
    fontSize: 42,
    fontWeight: '300',
    color: Colors.primaryDark,
    letterSpacing: -1,
    marginBottom: 4,
  },
  alarmSub: {
    fontSize: 13,
    color: '#8e8e93',
    marginBottom: 18,
  },
  button: {
    backgroundColor: Colors.primaryDark,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.goldAccent,
    letterSpacing: 0.2,
  },

  // Streak card
  mashaAllah: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.goldAccent,
  },
  daysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  dayCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCircleCompleted: {
    backgroundColor: Colors.primaryDark,
  },
  dayCircleEmpty: {
    backgroundColor: Colors.border,
  },
  dayCircleToday: {
    backgroundColor: Colors.goldAccent,
  },
  dayLetter: {
    fontSize: 13,
    fontWeight: '700',
  },
  dayLetterCompleted: {
    color: Colors.goldAccent,
  },
  dayLetterEmpty: {
    color: '#8e8e93',
  },
  dayLetterToday: {
    color: Colors.primaryDark,
  },
  streakCount: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.primaryDark,
    textAlign: 'center',
    marginBottom: 4,
  },
  streakGoal: {
    fontSize: 13,
    color: '#8e8e93',
    textAlign: 'center',
  },

  // Vers card
  arabicText: {
    fontSize: 22,
    color: Colors.primaryDark,
    textAlign: 'right',
    marginBottom: 6,
    lineHeight: 34,
  },
  verseTranslation: {
    fontSize: 15,
    fontWeight: '500',
    color: Colors.primaryDark,
    textAlign: 'right',
    marginBottom: 4,
  },
  verseSource: {
    fontSize: 11,
    color: '#8e8e93',
    textAlign: 'right',
  },
  verseDivider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: 14,
  },
  tafseeer: {
    fontSize: 13,
    color: '#8e8e93',
    lineHeight: 20,
  },
  // Modal tijdkiezer
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: Colors.primaryDark,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 24,
    paddingHorizontal: 24,
    paddingBottom: 36,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: 8,
  },
  modalPicker: {
    width: '100%',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  modalCancelButton: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    backgroundColor: '#2c2c2e',
  },
  modalCancelText: {
    fontSize: 15,
    fontWeight: '500',
    color: '#8e8e93',
  },
  modalConfirmButton: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    backgroundColor: Colors.goldAccent,
  },
  modalConfirmText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.primaryDark,
  },
  loadingText: {
    fontSize: 13,
    color: '#8e8e93',
    textAlign: 'center',
    paddingVertical: 12,
  },
  testButton: {
    fontSize: 13,
    color: '#8e8e93',
    textAlign: 'center',
    paddingVertical: 8,
  },
  alarmConfirmed: {
    fontSize: 13,
    color: '#34c759',
    textAlign: 'center',
    marginTop: 10,
  },
  linksRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  soundLinkText: {
    fontSize: 13,
    color: '#8e8e93',
  },
  linkDivider: {
    fontSize: 13,
    color: '#8e8e93',
  },
});
