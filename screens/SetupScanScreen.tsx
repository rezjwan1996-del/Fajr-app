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
import { stopAlarmSound } from '../constants/alarm';
import { saveScanObject } from '../constants/storage';

type ScanChoice = 'wc' | 'douche' | 'wasbak';

type Props = NativeStackScreenProps<RootStackParamList, 'SetupScan'>;

export default function SetupScanScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const [selected, setSelected] = useState<ScanChoice | null>(null);

  const CHOICES: { key: ScanChoice; emoji: string; labelKey: string }[] = [
    { key: 'wc', emoji: '🚽', labelKey: 'setupScan.wc' },
    { key: 'douche', emoji: '🚿', labelKey: 'setupScan.douche' },
    { key: 'wasbak', emoji: '🚰', labelKey: 'setupScan.wasbak' },
  ];

  async function handleSave() {
    if (!selected) return;
    await saveScanObject(selected);
    await stopAlarmSound();
    navigation.navigate('Home');
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}>
      <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
        <Text style={styles.backText}>{t('setupScan.back')}</Text>
      </TouchableOpacity>

      <Text style={styles.headerLabel}>{t('setupScan.label')}</Text>
      <Text style={styles.headerTitle}>{t('setupScan.title')}</Text>
      <Text style={styles.headerSub}>
        {t('setupScan.subtitle')}
      </Text>

      <View style={styles.choices}>
        {CHOICES.map(({ key, emoji, labelKey }) => (
          <TouchableOpacity
            key={key}
            style={[styles.choiceButton, selected === key && styles.choiceButtonSelected]}
            activeOpacity={0.7}
            onPress={() => setSelected(key)}
          >
            <Text style={styles.choiceEmoji}>{emoji}</Text>
            <Text style={[styles.choiceLabel, selected === key && styles.choiceLabelSelected]}>
              {t(labelKey)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity
        style={[styles.saveButton, !selected && styles.saveButtonDisabled]}
        activeOpacity={0.8}
        onPress={handleSave}
        disabled={!selected}
      >
        <Text style={styles.saveButtonText}>{t('setupScan.save')}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.primaryDark,
    paddingHorizontal: 24,
  },
  backButton: {
    alignSelf: 'flex-start',
    marginBottom: 24,
  },
  backText: {
    fontSize: 15,
    color: Colors.goldAccent,
    fontWeight: '500',
  },
  headerLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.goldAccent,
    letterSpacing: 2,
    marginBottom: 10,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: -0.5,
    marginBottom: 10,
  },
  headerSub: {
    fontSize: 13,
    color: '#8e8e93',
    lineHeight: 20,
    marginBottom: 40,
  },
  choices: {
    gap: 14,
    flex: 1,
  },
  choiceButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1c1c1e',
    borderRadius: 16,
    paddingVertical: 20,
    paddingHorizontal: 24,
    borderWidth: 1,
    borderColor: '#3a3a3c',
    gap: 16,
  },
  choiceButtonSelected: {
    borderColor: Colors.goldAccent,
    backgroundColor: '#2a2314',
  },
  choiceEmoji: {
    fontSize: 32,
  },
  choiceLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: '#8e8e93',
  },
  choiceLabelSelected: {
    color: Colors.goldAccent,
  },
  saveButton: {
    backgroundColor: Colors.goldAccent,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 24,
  },
  saveButtonDisabled: {
    opacity: 0.4,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.primaryDark,
    letterSpacing: 0.2,
  },
});
