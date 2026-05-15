import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { RootStackParamList } from '../App';
import { Colors } from '../constants/colors';
import { useDailyVerse } from '../constants/useDailyVerse';
import { completeToday, getStreakData, getWeekDays, WEEK_LABELS } from '../constants/streak';
import { StreakData } from '../constants/storage';

type Props = NativeStackScreenProps<RootStackParamList, 'Completed'>;

const GREEN = '#2d9e6b';

export default function CompletedScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const [checked, setChecked] = useState(false);
  const { verse, loading: verseLoading } = useDailyVerse();
  const [streakData, setStreakData] = useState<StreakData>({
    currentStreak: 0,
    lastCompletedDate: '',
    longestStreak: 0,
  });

  useEffect(() => {
    getStreakData().then(setStreakData);
  }, []);

  async function handleCheck() {
    const updated = await completeToday();
    setStreakData(updated);
    setChecked(true);
  }

  const weekDays = getWeekDays(streakData);

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 24 }]}>
        <View style={styles.checkCircle}>
          <Text style={styles.checkMark}>✓</Text>
        </View>
        <Text style={styles.headerTitle}>{t('completed.title')}</Text>
        <Text style={styles.headerSub}>
          {streakData.currentStreak > 0
            ? t('completed.streakMessage', { count: streakData.currentStreak })
            : t('completed.streakDone')}
        </Text>
      </View>

      <ScrollView
        style={styles.body}
        contentContainerStyle={styles.bodyContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Kaart 1 — Streak */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardLabel}>{t('completed.streakLabel')}</Text>
            {streakData.currentStreak > 0 && (
              <Text style={styles.mashaAllah}>MashaAllah ✦</Text>
            )}
          </View>

          <View style={styles.daysRow}>
            {WEEK_LABELS.map((label, index) => {
              const done = weekDays[index];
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

          <Text style={styles.streakCount}>{t('completed.streak', { count: streakData.currentStreak })}</Text>
          <Text style={styles.streakGoal}>{t('completed.goal')}</Text>
        </View>

        {/* Kaart 2 — Vers van de dag */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardLabel}>{t('completed.verseLabel')}</Text>
          </View>

          {verseLoading ? (
            <Text style={styles.loadingText}>{t('completed.loading')}</Text>
          ) : (
            <>
              <Text style={styles.arabicText}>{verse?.arabicText}</Text>
              <Text style={styles.verseTranslation}>{verse?.translation}</Text>
              <Text style={styles.verseSource}>{verse?.reference} {t('completed.verseSource')}</Text>
              <View style={styles.verseDivider} />
              <Text style={styles.tafseer}>{verse?.tafseerText}</Text>
            </>
          )}
        </View>

        {/* Kaart 3 — Afsluiting */}
        <View style={styles.card}>
          <TouchableOpacity
            style={styles.checkboxRow}
            activeOpacity={0.7}
            onPress={checked ? undefined : handleCheck}
          >
            <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
              {checked && <Text style={styles.checkboxTick}>✓</Text>}
            </View>
            <Text style={styles.checkboxLabel}>{t('completed.morningDone')}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.button} activeOpacity={0.8} onPress={() => navigation.navigate('Home')}>
            <Text style={styles.buttonText}>{t('completed.backHome')}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },

  // Header
  header: {
    backgroundColor: Colors.primaryDark,
    alignItems: 'center',
    paddingBottom: 32,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  checkCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: GREEN,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  checkMark: {
    fontSize: 30,
    color: '#ffffff',
    fontWeight: '700',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: GREEN,
    marginBottom: 6,
  },
  headerSub: {
    fontSize: 13,
    color: '#8e8e93',
    letterSpacing: 0.2,
  },

  // Body
  body: {
    flex: 1,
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
    gap: 0,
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

  // Streak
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

  // Vers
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
  loadingText: {
    fontSize: 13,
    color: '#8e8e93',
    textAlign: 'center',
    paddingVertical: 12,
  },
  tafseer: {
    fontSize: 13,
    color: '#8e8e93',
    lineHeight: 20,
  },

  // Afsluiting kaart
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  checkbox: {
    width: 28,
    height: 28,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
  },
  checkboxChecked: {
    backgroundColor: Colors.goldAccent,
    borderColor: Colors.goldAccent,
  },
  checkboxTick: {
    fontSize: 14,
    color: Colors.primaryDark,
    fontWeight: '700',
  },
  checkboxLabel: {
    fontSize: 16,
    color: Colors.primaryDark,
    fontWeight: '500',
  },
  button: {
    backgroundColor: Colors.goldAccent,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.primaryDark,
    letterSpacing: 0.2,
  },
});
