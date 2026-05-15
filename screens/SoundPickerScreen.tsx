import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Audio } from 'expo-av';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { RootStackParamList } from '../App';
import { Colors } from '../constants/colors';
import {
  SOUND_OPTIONS,
  SOUND_FILES,
  SoundKey,
  saveSoundChoice,
  loadSoundChoice,
} from '../constants/sounds';
import { scheduleFajrAlarm } from '../constants/notifications';
import { loadFajrTime } from '../constants/storage';

type Props = NativeStackScreenProps<RootStackParamList, 'SoundPicker'>;

export default function SoundPickerScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const [selected, setSelected] = useState<SoundKey>('alarm1');
  const previewRef = useRef<Audio.Sound | null>(null);

  useEffect(() => {
    loadSoundChoice().then(setSelected);
    return () => {
      stopPreview();
    };
  }, []);

  async function stopPreview() {
    if (previewRef.current) {
      await previewRef.current.stopAsync();
      await previewRef.current.unloadAsync();
      previewRef.current = null;
    }
  }

  async function handlePreview(key: SoundKey) {
    await stopPreview();
    try {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
        shouldDuckAndroid: false,
        playThroughEarpieceAndroid: false,
      });
      const { sound } = await Audio.Sound.createAsync(
        SOUND_FILES[key],
        { shouldPlay: true, isLooping: false, volume: 1.0 }
      );
      previewRef.current = sound;
      sound.setOnPlaybackStatusUpdate(status => {
        if ('didJustFinish' in status && status.didJustFinish) {
          sound.unloadAsync();
          previewRef.current = null;
        }
      });
    } catch {
      // Geen geluid beschikbaar
    }
  }

  async function handleSave() {
    await stopPreview();
    await saveSoundChoice(selected);
    const { hour, minute } = await loadFajrTime();
    await scheduleFajrAlarm(hour, minute);
    if (route.params?.fromOnboarding) {
      navigation.navigate('SetupScan');
    } else {
      navigation.goBack();
    }
  }

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>{t('soundPicker.back')}</Text>
        </TouchableOpacity>
        <Text style={styles.headerLabel}>{t('soundPicker.label')}</Text>
        <Text style={styles.headerTitle}>{t('soundPicker.title')}</Text>
      </View>

      <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent}>
        {SOUND_OPTIONS.map(option => (
          <TouchableOpacity
            key={option.key}
            activeOpacity={0.85}
            onPress={() => setSelected(option.key)}
            style={[
              styles.card,
              selected === option.key && styles.cardSelected,
            ]}
          >
            <View style={styles.cardLeft}>
              <Text style={styles.cardIcon}>{option.icon}</Text>
              <View>
                <Text style={[
                  styles.cardLabel,
                  selected === option.key && styles.cardLabelSelected,
                ]}>
                  {t(option.labelKey)}
                </Text>
                <Text style={styles.cardDescription}>{t(option.descriptionKey)}</Text>
              </View>
            </View>

            <TouchableOpacity
              style={[
                styles.previewButton,
                selected === option.key && styles.previewButtonSelected,
              ]}
              activeOpacity={0.7}
              onPress={() => handlePreview(option.key)}
            >
              <Text style={[
                styles.previewText,
                selected === option.key && styles.previewTextSelected,
              ]}>
                ▶
              </Text>
            </TouchableOpacity>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Onderaan */}
      <View style={styles.bottom}>
        <TouchableOpacity style={styles.saveButton} activeOpacity={0.8} onPress={handleSave}>
          <Text style={styles.saveButtonText}>{t('soundPicker.save')}</Text>
        </TouchableOpacity>
      </View>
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
    paddingBottom: 28,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  backButton: {
    alignSelf: 'flex-start',
    marginBottom: 16,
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
    fontSize: 24,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: -0.5,
  },

  // Body
  body: {
    flex: 1,
  },
  bodyContent: {
    padding: 16,
    gap: 12,
  },

  // Card
  card: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardSelected: {
    borderColor: Colors.goldAccent,
    borderWidth: 1.5,
  },
  cardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  cardIcon: {
    fontSize: 28,
  },
  cardLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.primaryDark,
    marginBottom: 2,
  },
  cardLabelSelected: {
    color: Colors.goldAccent,
  },
  cardDescription: {
    fontSize: 13,
    color: '#8e8e93',
  },

  // Preview knop
  previewButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewButtonSelected: {
    backgroundColor: Colors.goldAccent,
  },
  previewText: {
    fontSize: 14,
    color: '#8e8e93',
  },
  previewTextSelected: {
    color: Colors.primaryDark,
  },

  // Bottom
  bottom: {
    paddingHorizontal: 24,
    paddingBottom: 24,
    paddingTop: 12,
  },
  saveButton: {
    backgroundColor: Colors.goldAccent,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.primaryDark,
    letterSpacing: 0.2,
  },
});
