import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { RootStackParamList } from '../App';
import { Colors } from '../constants/colors';

type Props = NativeStackScreenProps<RootStackParamList, 'Routine'>;

export default function RoutineScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const [activeIndex, setActiveIndex] = useState(0);
  const [checked, setChecked] = useState(false);

  const STEPS = [
    { id: 1, labelKey: 'routine.wakeUp',   emoji: '🛏️',    checkboxLabelKey: 'routine.wakeUpCheck' },
    { id: 2, labelKey: 'routine.bathroom', emoji: '🚽 🚿', checkboxLabelKey: 'routine.bathroomCheck'  },
    { id: 3, labelKey: 'routine.wudu',     emoji: '💧',     checkboxLabelKey: 'routine.wuduCheck'    },
    { id: 4, labelKey: 'routine.fayrPray', emoji: '🤲',     checkboxLabelKey: 'routine.fayrPrayCheck'     },
  ];

  const activeStep = STEPS[activeIndex];
  const doneSteps  = STEPS.slice(0, activeIndex);
  const todoSteps  = STEPS.slice(activeIndex + 1);
  const isLastStep = activeIndex === STEPS.length - 1;

  function handleNext() {
    if (!checked) return;
    if (isLastStep) {
      navigation.navigate('Completed');
    } else {
      setActiveIndex(prev => prev + 1);
      setChecked(false);
    }
  }

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 24 }]}>
        <Text style={styles.headerLabel}>{t('routine.label')}</Text>
        <Text style={styles.headerTitle}>{t('routine.title')}</Text>
      </View>

      {/* Stappen */}
      <View style={styles.body}>
        {/* Afgeronde stappen — compact naast elkaar */}
        {doneSteps.length > 0 && (
          <View style={styles.doneRow}>
            {doneSteps.map(step => (
              <View key={step.id} style={styles.doneCard}>
                <View style={styles.bulletDone}>
                  <Text style={styles.bulletTick}>✓</Text>
                </View>
                <Text style={styles.doneEmoji}>{step.emoji}</Text>
                <Text style={styles.doneLabel}>{t(step.labelKey)}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Actieve stap — grote kaart */}
        <View style={styles.activeCard}>
          <View style={styles.activeCardHeader}>
            <View style={styles.bulletActive}>
              <Text style={styles.bulletNumber}>{activeStep.id}</Text>
            </View>
            <Text style={styles.activeLabel}>{t(activeStep.labelKey)}</Text>
          </View>
          <View style={styles.activeIllustration}>
            <Text style={styles.activeEmoji}>{activeStep.emoji}</Text>
          </View>
        </View>

        {/* Toekomstige stappen — compact */}
        {todoSteps.map(step => (
          <View key={step.id} style={styles.todoCard}>
            <View style={styles.bulletTodo}>
              <Text style={styles.bulletNumberTodo}>{step.id}</Text>
            </View>
            <Text style={styles.todoEmoji}>{step.emoji}</Text>
            <Text style={styles.todoLabel}>{t(step.labelKey)}</Text>
          </View>
        ))}
      </View>

      {/* Onderaan */}
      <View style={styles.bottom}>
        <TouchableOpacity
          style={styles.checkboxRow}
          activeOpacity={0.7}
          onPress={() => setChecked(!checked)}
        >
          <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
            {checked && <Text style={styles.checkboxTick}>✓</Text>}
          </View>
          <Text style={styles.checkboxLabel}>{t(activeStep.checkboxLabelKey)}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, !checked && styles.buttonDisabled]}
          activeOpacity={checked ? 0.8 : 1}
          onPress={handleNext}
        >
          <Text style={[styles.buttonText, !checked && styles.buttonTextDisabled]}>
            {isLastStep ? t('routine.finish') : t('routine.next')}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const BULLET_SIZE = 32;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },

  // Header
  header: {
    backgroundColor: Colors.primaryDark,
    alignItems: 'center',
    paddingBottom: 28,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  headerLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.goldAccent,
    letterSpacing: 2,
    marginBottom: 10,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: -0.5,
  },

  // Body
  body: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
    gap: 10,
  },

  // Done kaarten
  doneRow: {
    flexDirection: 'row',
    gap: 10,
  },
  doneCard: {
    flex: 1,
    backgroundColor: Colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    paddingVertical: 12,
    gap: 6,
    opacity: 0.6,
  },
  doneEmoji: {
    fontSize: 24,
  },
  doneLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#8e8e93',
  },

  // Actieve kaart
  activeCard: {
    flex: 1,
    backgroundColor: Colors.card,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: Colors.goldAccent,
    padding: 24,
  },
  activeCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  activeLabel: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  activeIllustration: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeEmoji: {
    fontSize: 72,
  },

  // Todo kaart
  todoCard: {
    backgroundColor: Colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 12,
    opacity: 0.5,
  },
  todoEmoji: {
    fontSize: 22,
  },
  todoLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#8e8e93',
  },

  // Bullets
  bulletDone: {
    width: BULLET_SIZE,
    height: BULLET_SIZE,
    borderRadius: BULLET_SIZE / 2,
    backgroundColor: '#34c759',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bulletActive: {
    width: BULLET_SIZE,
    height: BULLET_SIZE,
    borderRadius: BULLET_SIZE / 2,
    backgroundColor: Colors.goldAccent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bulletTodo: {
    width: BULLET_SIZE,
    height: BULLET_SIZE,
    borderRadius: BULLET_SIZE / 2,
    backgroundColor: '#3a3a3c',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bulletTick: {
    fontSize: 14,
    color: '#ffffff',
    fontWeight: '700',
  },
  bulletNumber: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  bulletNumberTodo: {
    fontSize: 14,
    fontWeight: '600',
    color: '#8e8e93',
  },

  // Bottom
  bottom: {
    paddingHorizontal: 24,
    paddingBottom: 24,
    gap: 16,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  checkbox: {
    width: 28,
    height: 28,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.card,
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
  buttonDisabled: {
    backgroundColor: Colors.border,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.primaryDark,
    letterSpacing: 0.2,
  },
  buttonTextDisabled: {
    color: '#8e8e93',
  },
});
