import React, { useCallback, useEffect, useState } from 'react';
import { alarmKitIsAvailable, alarmKitScheduleAlarm, alarmKitCancelAlarm } from '../src/utils/AlarmKitNative';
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
  Switch,
} from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { RootStackParamList } from '../App';
import { Colors } from '../constants/colors';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  saveFajrTime,
  loadFajrTime,
  StreakData,
  saveAlarmTriggerTimestamp,
  loadAlarmEnabled,
  saveAlarmEnabled,
  clearAlarmTriggerTimestamp,
} from '../constants/storage';
import { requestPermissions, scheduleFajrAlarm, cancelFajrAlarm } from '../constants/notifications';
import * as Notifications from 'expo-notifications';
import { useDailyVerse } from '../constants/useDailyVerse';
import { getStreakData, getWeekDays, WEEK_LABELS } from '../constants/streak';
import LanguageSelector from '../components/LanguageSelector';

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

function pad(n: number) {
  return n.toString().padStart(2, '0');
}

export default function HomeScreen({ navigation }: Props) {
  const { t } = useTranslation();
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
  const [alarmEnabled, setAlarmEnabled] = useState(true);

  useEffect(() => {
    requestPermissions();
    loadFajrTime().then(({ hour, minute }) => {
      const d = new Date();
      d.setHours(hour, minute, 0, 0);
      setFajrDate(d);
    });
    loadAlarmEnabled().then(setAlarmEnabled);
  }, []);

  useFocusEffect(
    useCallback(() => {
      getStreakData().then(setStreakData);
    }, [])
  );

  function onPickerChange(_event: DateTimePickerEvent, selected?: Date) {
    if (selected) setTempDate(selected);
  }

  async function cancelScheduledAlarm() {
    const useAlarmKit = await alarmKitIsAvailable();
    if (useAlarmKit) {
      const success = await alarmKitCancelAlarm();
      console.log('[Home] AlarmKit cancel alarm:', success);
    } else {
      await cancelFajrAlarm();
      console.log('[Home] cancelFajrAlarm called');
    }
    await clearAlarmTriggerTimestamp();
  }

  async function scheduleAlarmForTime(hour: number, minute: number) {
    const useAlarmKit = await alarmKitIsAvailable();

    if (useAlarmKit) {
      const now = new Date();
      const alarmDate = new Date();
      alarmDate.setHours(hour, minute, 0, 0);
      if (alarmDate <= now) alarmDate.setDate(alarmDate.getDate() + 1);
      const timestamp = alarmDate.getTime() / 1000;
      await saveAlarmTriggerTimestamp(timestamp);
      const success = await alarmKitScheduleAlarm(timestamp, 'Fajr');
      console.log('[Home] AlarmKit alarm gepland, timestamp:', timestamp, 'success:', success);
      Alert.alert(success ? t('home.alarmScheduled') : t('home.alarmScheduleFailed'));
      return;
    }

    await scheduleFajrAlarm(hour, minute);
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    console.log('Scheduled notifications:', JSON.stringify(scheduled));
    Alert.alert(t('home.scheduledTitle'), t('home.scheduledNotifications', { count: scheduled.length }));
  }

  async function handleAlarmEnabledChange(enabled: boolean) {
    setAlarmEnabled(enabled);
    await saveAlarmEnabled(enabled);
    if (enabled) {
      const { hour, minute } = await loadFajrTime();
      await scheduleAlarmForTime(hour, minute);
      console.log('[Home] alarm enabled');
    } else {
      await cancelScheduledAlarm();
      console.log('[Home] alarm disabled');
    }
  }

  async function confirmTime() {
    setFajrDate(tempDate);
    setShowPicker(false);
    const hour = tempDate.getHours();
    const minute = tempDate.getMinutes();
    await saveFajrTime(hour, minute);

    // Tijd aanpassen betekent altijd: alarm moet aan staan
    if (!alarmEnabled) {
      setAlarmEnabled(true);
      await saveAlarmEnabled(true);
      console.log('[Home] Alarm enabled by time adjustment');
    }

    await scheduleAlarmForTime(hour, minute);

    setAlarmConfirmed(true);
    setTimeout(() => setAlarmConfirmed(false), 3000);
  }

  function cancelPicker() {
    setTempDate(fajrDate);
    setShowPicker(false);
  }

  const timeLabel = `${pad(fajrDate.getHours())}:${pad(fajrDate.getMinutes())}`;

  return (
    <ScrollView style={styles.safeArea} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      {/* DEV ONLY */}
      {__DEV__ && (
        <TouchableOpacity
          style={styles.devResetBanner}
          onPress={async () => {
            await AsyncStorage.multiRemove(['onboarding_complete', 'affiliate_ref']);
            console.log('DEV RESET: onboarding_complete and affiliate_ref removed');
            Alert.alert('Reset gedaan', 'Sluit de app volledig af en open opnieuw.');
          }}
        >
          <Text style={styles.devResetBannerText}>⚠ DEV: Reset onboarding</Text>
        </TouchableOpacity>
      )}

      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 24 }]}> 
        <View style={styles.headerTopRow}>
          <LanguageSelector style={styles.languageSelector} compact />
        </View>
        <Text style={styles.headerGreeting}>{t('home.greeting')}</Text>
        <Text style={styles.headerTime}>{timeLabel}</Text>
        <Text style={styles.headerSub}>{t('home.subTitle')}</Text>
      </View>

      <View style={[styles.body, styles.bodyContent]}>
        {/* Kaart 1 — Fajr wekker */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardLabel}>{t('home.alarmCard')}</Text>
            <View style={[styles.badge, !alarmEnabled && styles.badgeDisabled]}>
              <Text style={styles.badgeText}>{alarmEnabled ? t('home.active') : t('home.disabled')}</Text>
            </View>
          </View>

          <Text style={styles.alarmTime}>{timeLabel}</Text>
          <Text style={styles.alarmSub}>{t('home.scanConfigured')}</Text>

          <View style={styles.actionRow}>
            <TouchableOpacity style={[styles.button, { flex: 1 }]} activeOpacity={0.8} onPress={() => { setTempDate(fajrDate); setShowPicker(true); }}>
              <Text style={styles.buttonText}>{t('home.adjustTime')}</Text>
            </TouchableOpacity>
            <View style={styles.switchWrapper}>
              <Switch
                value={alarmEnabled}
                onValueChange={handleAlarmEnabledChange}
                trackColor={{ false: '#767577', true: Colors.goldAccent }}
                thumbColor={alarmEnabled ? '#ffffff' : '#f4f3f4'}
                ios_backgroundColor="#3e3e3e"
              />
            </View>
          </View>

          {alarmConfirmed && (
            <Text style={styles.alarmConfirmed}>{t('home.alarmConfirmed', { time: timeLabel })}</Text>
          )}
        </View>

        {/* Links onder Fajr wekker kaart */}
        <View style={styles.linksRow}>
          <TouchableOpacity onPress={() => navigation.navigate('SoundPicker')}>
            <Text style={styles.soundLinkText}>{t('home.changeSound')}</Text>
          </TouchableOpacity>
          <Text style={styles.linkDivider}>·</Text>
          <TouchableOpacity onPress={() => navigation.navigate('SetupScan')}>
            <Text style={styles.soundLinkText}>{t('home.changeScanObject')}</Text>
          </TouchableOpacity>
          <Text style={styles.linkDivider}>·</Text>
          <TouchableOpacity onPress={() => Linking.openURL('https://docs.google.com/forms/d/e/1FAIpQLSfmNK6xfoET8Bg66rl0LGQU_ICqsXRXSiVjzYbCBSWrVKGoEA/viewform?usp=publish-editor')}>
            <Text style={styles.soundLinkText}>{t('home.giveFeedback')}</Text>
          </TouchableOpacity>
        </View>

        <Modal visible={showPicker} transparent animationType="slide" onRequestClose={cancelPicker}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalSheet}>
              <Text style={styles.modalTitle}>{t('home.setFajrTime')}</Text>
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
                  <Text style={styles.modalCancelText}>{t('home.cancel')}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.modalConfirmButton} onPress={confirmTime}>
                  <Text style={styles.modalConfirmText}>{t('home.confirm')}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* Kaart 2 — Streak */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardLabel}>{t('home.streakCard')}</Text>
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
            {streakData.currentStreak === 1
              ? t('home.streakCountOne')
              : t('home.streakCountMany', { count: streakData.currentStreak })}
          </Text>
          <Text style={styles.streakGoal}>{t('home.goalDays', { days: 30 })}</Text>
        </View>

        {/* Kaart 3 — Vers van de dag */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardLabel}>{t('home.verseOfTheDay')}</Text>
          </View>

          {verseLoading ? (
            <Text style={styles.loadingText}>{t('home.loading')}</Text>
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

        {/* DEV ONLY — verwijder voor productie als je wil */}
        {__DEV__ && (
          <TouchableOpacity
            style={styles.devResetButton}
            onPress={async () => {
              await AsyncStorage.multiRemove(['onboarding_complete', 'affiliate_ref']);
              console.log('[DEV] Reset: onboarding_complete en affiliate_ref verwijderd');
              Alert.alert('Dev reset', 'Onboarding en affiliate_ref gewist. Herstart de app.');
            }}
          >
            <Text style={styles.devResetText}>DEV: Reset onboarding</Text>
          </TouchableOpacity>
        )}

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
    paddingBottom: 24,
    paddingHorizontal: 24,
  },
  headerTopRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'flex-start',
    alignItems: 'center',
    marginBottom: 8,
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

  // Language Selector
  languageSelector: {
    alignSelf: 'flex-start',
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
  badgeDisabled: {
    backgroundColor: '#3a3a3c',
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
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  switchWrapper: {
    marginLeft: 12,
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
  devResetButton: {
    marginTop: 8,
    paddingVertical: 10,
    alignItems: 'center',
  },
  devResetText: {
    fontSize: 12,
    color: '#ff453a',
  },
  devResetBanner: {
    backgroundColor: '#ff453a',
    paddingVertical: 14,
    alignItems: 'center',
  },
  devResetBannerText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#ffffff',
  },
});
