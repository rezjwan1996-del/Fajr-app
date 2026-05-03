import { Audio, InterruptionModeIOS, InterruptionModeAndroid } from 'expo-av';
import { loadSoundChoice, SOUND_FILES } from './sounds';

let sound: Audio.Sound | null = null;
let isStarting = false;

export async function configureAudioSession(): Promise<void> {
  await Audio.setAudioModeAsync({
    allowsRecordingIOS: false,
    playsInSilentModeIOS: true,
    staysActiveInBackground: true,
    interruptionModeIOS: InterruptionModeIOS.DuckOthers,
    interruptionModeAndroid: InterruptionModeAndroid.DuckOthers,
    shouldDuckAndroid: true,
    playThroughEarpieceAndroid: false,
  });
}

export async function startAlarmSound(): Promise<void> {
  if (sound || isStarting) return;
  isStarting = true;

  try {
    await Audio.setAudioModeAsync({
      staysActiveInBackground: true,
      playsInSilentModeIOS: true,
      interruptionModeIOS: InterruptionModeIOS.DuckOthers,
      interruptionModeAndroid: InterruptionModeAndroid.DuckOthers,
      shouldDuckAndroid: true,
      playThroughEarpieceAndroid: false,
    });

    const choice = await loadSoundChoice();
    const source = SOUND_FILES[choice] ?? SOUND_FILES['alarm1'];

    const { sound: newSound } = await Audio.Sound.createAsync(
      source,
      { shouldPlay: true, isLooping: true, volume: 1.0 }
    );

    sound = newSound;
  } catch {
    // Geluid bestand niet beschikbaar — stilletjes mislukken
  } finally {
    isStarting = false;
  }
}

export async function stopAlarmSound(): Promise<void> {
  if (sound) {
    await sound.stopAsync();
    await sound.unloadAsync();
    sound = null;
  }
}

export async function ensureAlarmSoundPlaying(): Promise<void> {
  if (sound) {
    try {
      const status = await sound.getStatusAsync();
      if (status.isLoaded && status.isPlaying) return;
      await sound.unloadAsync();
    } catch {}
    sound = null;
  }
  await startAlarmSound();
}
