import React, { useEffect, useRef, useState } from 'react';
import {
  AppState,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImageManipulator from 'expo-image-manipulator';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { RootStackParamList } from '../App';
import { Colors } from '../constants/colors';
import {
  startAlarmSound,
  stopAlarmSound,
  ensureAlarmSoundPlaying,
} from '../constants/alarm';
import { schedulePersistentSnoozeAlarm, cancelPersistentSnoozeAlarm } from '../constants/notifications';
import { alarmKitScheduleAlarm, alarmKitCancelAlarm } from '../src/utils/AlarmKitNative';
import { loadScanObject, saveAlarmChallengeActive, loadAlarmChallengeActive, loadAlarmTriggerTimestamp, clearAlarmTriggerTimestamp } from '../constants/storage';


const OPENAI_API_KEY = (process.env.EXPO_PUBLIC_OPENAI_API_KEY ?? '').trim();
const OPENAI_API_KEY_HINT = OPENAI_API_KEY ? `${OPENAI_API_KEY.slice(0, 8)}...${OPENAI_API_KEY.slice(-4)}` : 'n/a';

const OBJECT_PROMPT: Record<string, string> = {
  wc: 'Is there a toilet/WC visible anywhere in this photo? Answer only YES or NO.',
  douche: 'Is there a shower or bathtub visible anywhere in this photo? Answer only YES or NO.',
  wasbak: 'Is there a sink or washbasin visible anywhere in this photo? Answer only YES or NO.',
};

const OBJECT_LABEL_KEYS: Record<string, string> = {
  wc: 'alarm.object.wc',
  douche: 'alarm.object.douche',
  wasbak: 'alarm.object.wasbak',
};

type Props = NativeStackScreenProps<RootStackParamList, 'Alarm'>;

export default function AlarmScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const [showCamera, setShowCamera] = useState(false);
  const [scanChoice, setScanChoice] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [failCount, setFailCount] = useState(0);
  const cameraRef = useRef<CameraView>(null);
  const lastSnoozeScheduledAtRef = useRef<number>(0);

  async function schedulePersistentSnoozeIfActive(reason: string): Promise<void> {
    const challengeActive = await loadAlarmChallengeActive();
    if (!challengeActive) return;

    const now = Date.now();

    if (now - lastSnoozeScheduledAtRef.current < 8000) {
      console.log('[PersistentSnooze] skip duplicate:', reason);
      return;
    }

    lastSnoozeScheduledAtRef.current = now;

    await cancelPersistentSnoozeAlarm();

    const snoozeTimestamp = Math.floor((now + 10_000) / 1000);
    const nativeScheduled = await alarmKitScheduleAlarm(snoozeTimestamp, 'Fajr tijd');

    console.log('[PersistentSnooze] reason:', reason, 'nativeScheduled:', nativeScheduled);

    if (!nativeScheduled) {
      await schedulePersistentSnoozeAlarm(10);
    }
  }

  useEffect(() => {
    (async () => {
      const challengeActive = await loadAlarmChallengeActive();
      const triggerTs = await loadAlarmTriggerTimestamp();
      const elapsed = triggerTs !== null ? Date.now() / 1000 - triggerTs : null;
      console.log('[AlarmScreen] mount — challengeActive:', challengeActive, 'triggerTs:', triggerTs, 'elapsed:', elapsed !== null ? Math.round(elapsed) : null);

      const validFromTrigger = triggerTs !== null && elapsed !== null && elapsed >= 0 && elapsed < 3600;
      if (!challengeActive && !validFromTrigger) {
        console.warn('[AlarmScreen] inconsistent alarm state — redirecting to Home', { challengeActive, triggerTs, elapsed });
        await saveAlarmChallengeActive(false);
        await clearAlarmTriggerTimestamp();
        stopAlarmSound();
        navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
        return;
      }

      if (!challengeActive && validFromTrigger) {
        console.log('[AlarmScreen] restoring challenge from trigger timestamp');
        await saveAlarmChallengeActive(true);
      }

      console.log('[AlarmScreen] mount — alarmChallengeActive: true, audio starten');
      await saveAlarmChallengeActive(true);
      startAlarmSound();
      loadScanObject().then(setScanChoice);
    })();

    const appStateSubscription = AppState.addEventListener('change', async (nextState) => {
      const challengeStillActive = await loadAlarmChallengeActive();

      if (nextState === 'active') {
        lastSnoozeScheduledAtRef.current = 0;
        await alarmKitCancelAlarm();
        await cancelPersistentSnoozeAlarm();
        console.log('[AlarmScreen] foreground — challengeActive:', challengeStillActive);
        if (challengeStillActive) {
          ensureAlarmSoundPlaying();
        }
        return;
      }

      if ((nextState === 'inactive' || nextState === 'background') && challengeStillActive) {
        await schedulePersistentSnoozeIfActive(`app state: ${nextState}`);
      }
    });

    return () => {
      appStateSubscription.remove();

      (async () => {
        const challengeActive = await loadAlarmChallengeActive();

        if (challengeActive) {
          await stopAlarmSound();
          await schedulePersistentSnoozeIfActive('unmount');
        } else {
          await stopAlarmSound();
        }
      })();

      console.log('[AlarmScreen] unmount');
    };
  }, []);

  async function handleCameraOpen() {
    if (!permission?.granted) {
      const result = await requestPermission();
      if (!result.granted) return;
    }
    setScanError(null);
    setShowCamera(true);
  }

  async function handleTakePhoto() {
    if (!cameraRef.current || !scanChoice) return;

    const photo = await cameraRef.current.takePictureAsync({ quality: 0.3 });
    if (!photo?.uri) return;

    setShowCamera(false);
    setChecking(true);
    setScanError(null);

    const keyPresent = !!OPENAI_API_KEY;
    console.log('[OpenAI] key present:', keyPresent, 'key hint:', OPENAI_API_KEY_HINT);
    if (!keyPresent || OPENAI_API_KEY.length < 20) {
      const errorText = t('alarm.openaiKeyMissing');
      console.error('[OpenAI] invalid key:', errorText);
      setChecking(false);
      setScanError(errorText);
      setShowCamera(false);
      return;
    }

    const objectLabel = t(OBJECT_LABEL_KEYS[scanChoice] ?? scanChoice);
    const prompt = OBJECT_PROMPT[scanChoice] ?? `Is there a ${scanChoice} visible anywhere in this photo? Answer only YES or NO.`;

    try {
      const resized = await ImageManipulator.manipulateAsync(
        photo.uri,
        [{ resize: { width: 512 } }],
        { compress: 0.3, format: ImageManipulator.SaveFormat.JPEG, base64: true }
      );

      if (!resized.base64) throw new Error('base64 ontbreekt na resize');

      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          max_tokens: 10,
          messages: [
            {
              role: 'user',
              content: [
                { type: 'text', text: prompt },
                { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${resized.base64}`, detail: 'low' } },
              ],
            },
          ],
        }),
      });

      const json = await response.json();
      console.log('[OpenAI] status:', response.status);
      console.log('[OpenAI] response:', JSON.stringify(json, null, 2));

      if (!response.ok) {
        const errorMsg = json.error?.message ?? `HTTP ${response.status}`;
        const keyPresent = !!OPENAI_API_KEY;
        const debugText = `API fout (${response.status}): ${errorMsg} | key aanwezig: ${keyPresent}`;
        console.error('[OpenAI] error:', debugText);
        const newFailCount = failCount + 1;
        if (newFailCount >= 3) {
          console.log('[AlarmScreen] 3 API-fouten — challenge beëindigd, audio stoppen');
          await saveAlarmChallengeActive(false);
          await clearAlarmTriggerTimestamp();
          await stopAlarmSound();
          navigation.navigate('Routine');
        } else {
          setFailCount(newFailCount);
          setScanError(debugText);
          setShowCamera(true);
        }
        return;
      }

      const answer = (json.choices?.[0]?.message?.content ?? '').trim().toUpperCase();
      console.log('[OpenAI] answer:', answer);

      const newFailCount = failCount + 1;

      if (answer.includes('YES')) {
        console.log('[AlarmScreen] scan geslaagd — challenge beëindigd, audio stoppen');
        await saveAlarmChallengeActive(false);
        await clearAlarmTriggerTimestamp();
        await stopAlarmSound();
        navigation.navigate('Routine');
      } else if (newFailCount >= 3) {
        console.log('[AlarmScreen] 3 mislukte scans — challenge beëindigd, audio stoppen');
        await saveAlarmChallengeActive(false);
        await clearAlarmTriggerTimestamp();
        await stopAlarmSound();
        navigation.navigate('Routine');
      } else {
        setFailCount(newFailCount);
        setScanError(t('alarm.tryAgainScan', { object: objectLabel }));
        setShowCamera(true);
      }
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err);
      console.error('[OpenAI] catch error:', errMsg);
      const newFailCount = failCount + 1;
      if (newFailCount >= 3) {
        console.log('[AlarmScreen] 3 netwerkfouten — challenge beëindigd, audio stoppen');
        await saveAlarmChallengeActive(false);
        await clearAlarmTriggerTimestamp();
        await stopAlarmSound();
        navigation.navigate('Routine');
      } else {
        setFailCount(newFailCount);
        setScanError(t('alarm.networkError', { message: errMsg }));
        setShowCamera(true);
      }
    } finally {
      setChecking(false);
    }
  }

  if (checking) {
    return (
      <View style={styles.checkingContainer}>
        <ActivityIndicator size="large" color={Colors.goldAccent} />
        <Text style={styles.checkingText}>{t('alarm.checking')}</Text>
      </View>
    );
  }

  if (showCamera) {
    return (
      <View style={styles.cameraContainer}>
        <CameraView ref={cameraRef} style={styles.camera} facing="back" />
        <View style={[styles.cameraBottom, { paddingBottom: insets.bottom + 16 }]}>
          {scanError && <Text style={styles.scanErrorText}>{scanError}</Text>}
          <Text style={styles.cameraHint}>{t('alarm.cameraHint')}</Text>
          <TouchableOpacity style={styles.shutterButton} activeOpacity={0.8} onPress={handleTakePhoto}>
            <View style={styles.shutterInner} />
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      {/* Bovenaan */}
      <View style={styles.top}>
        <Text style={styles.label}>FAJR</Text>
        <Text style={styles.subtitle}>{t('alarm.title')}</Text>
      </View>

      {/* Scan gebied */}
      <View style={styles.scanWrapper}>
        <View style={styles.scanBox}>
          <View style={[styles.corner, styles.cornerTL]} />
          <View style={[styles.corner, styles.cornerTR]} />
          <View style={[styles.corner, styles.cornerBL]} />
          <View style={[styles.corner, styles.cornerBR]} />
          <Text style={styles.scanText}>{t('alarm.scanInstruction')}</Text>
        </View>

        {scanChoice ? (
          <Text style={styles.scanPreviewLabel}>
            {t('alarm.scanPreview', { object: t(OBJECT_LABEL_KEYS[scanChoice] ?? scanChoice) })}
          </Text>
        ) : (
          <Text style={styles.scanWarning}>{t('alarm.scanWarning')}</Text>
        )}
      </View>

      {/* Onderaan */}
      <View style={styles.bottom}>
        <Text style={styles.persistenceWarning}>{t('alarm.persistenceWarning')}</Text>
        <TouchableOpacity style={styles.button} activeOpacity={0.8} onPress={handleCameraOpen}>
          <Text style={styles.buttonText}>{t('alarm.openCamera')}</Text>
        </TouchableOpacity>
        <Text style={styles.disclaimer}>{t('alarm.noGallery')}</Text>
      </View>
    </View>
  );
}

const CORNER_SIZE = 24;
const CORNER_THICKNESS = 3;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.primaryDark,
    justifyContent: 'space-between',
    paddingHorizontal: 24,
  },

  // Top
  top: {
    alignItems: 'center',
    paddingTop: 32,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.goldAccent,
    letterSpacing: 2,
    marginBottom: 12,
  },
  time: {
    fontSize: 64,
    fontWeight: '300',
    color: '#ffffff',
    letterSpacing: -2,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#8e8e93',
    letterSpacing: 0.2,
  },

  // Scan
  scanWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanBox: {
    width: 260,
    height: 260,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.goldAccent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  corner: {
    position: 'absolute',
    width: CORNER_SIZE,
    height: CORNER_SIZE,
    borderColor: Colors.goldAccent,
  },
  cornerTL: {
    top: -CORNER_THICKNESS / 2,
    left: -CORNER_THICKNESS / 2,
    borderTopWidth: CORNER_THICKNESS,
    borderLeftWidth: CORNER_THICKNESS,
    borderTopLeftRadius: 6,
  },
  cornerTR: {
    top: -CORNER_THICKNESS / 2,
    right: -CORNER_THICKNESS / 2,
    borderTopWidth: CORNER_THICKNESS,
    borderRightWidth: CORNER_THICKNESS,
    borderTopRightRadius: 6,
  },
  cornerBL: {
    bottom: -CORNER_THICKNESS / 2,
    left: -CORNER_THICKNESS / 2,
    borderBottomWidth: CORNER_THICKNESS,
    borderLeftWidth: CORNER_THICKNESS,
    borderBottomLeftRadius: 6,
  },
  cornerBR: {
    bottom: -CORNER_THICKNESS / 2,
    right: -CORNER_THICKNESS / 2,
    borderBottomWidth: CORNER_THICKNESS,
    borderRightWidth: CORNER_THICKNESS,
    borderBottomRightRadius: 6,
  },
  scanText: {
    fontSize: 13,
    color: '#8e8e93',
    letterSpacing: 0.2,
  },
  scanPreviewLabel: {
    fontSize: 13,
    color: Colors.goldAccent,
    fontWeight: '500',
  },
  scanWarning: {
    marginTop: 16,
    fontSize: 13,
    color: '#ff9f0a',
    textAlign: 'center',
  },

  // Bottom
  bottom: {
    alignItems: 'center',
    paddingBottom: 32,
    gap: 12,
  },
  button: {
    backgroundColor: Colors.goldAccent,
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 48,
    width: '100%',
    alignItems: 'center',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.primaryDark,
    letterSpacing: 0.2,
  },
  disclaimer: {
    fontSize: 12,
    color: '#8e8e93',
    letterSpacing: 0.1,
  },
  persistenceWarning: {
    fontSize: 13,
    color: '#ff9f0a',
    textAlign: 'center',
    fontWeight: '500',
  },

  // Checking
  checkingContainer: {
    flex: 1,
    backgroundColor: Colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
  },
  checkingText: {
    fontSize: 15,
    color: '#8e8e93',
    letterSpacing: 0.2,
  },
  scanErrorText: {
    fontSize: 13,
    color: '#ff453a',
    textAlign: 'center',
    paddingHorizontal: 24,
  },

  // Camera
  cameraContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  camera: {
    flex: 1,
  },
  cameraBottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    gap: 16,
    paddingTop: 24,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  cameraHint: {
    fontSize: 14,
    color: '#ffffff',
    letterSpacing: 0.2,
  },
  shutterButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 4,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#ffffff',
  },
});
