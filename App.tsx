import { useEffect, useRef, useState } from 'react';
import { AppState, AppStateStatus, View, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer, NavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import * as Notifications from 'expo-notifications';
import * as Updates from 'expo-updates';
import { configureAudioSession, startAlarmSound } from './constants/alarm';
import { loadOnboardingComplete, loadAlarmChallengeActive } from './constants/storage';
import { alarmKitGetAndClearAlarmStopped } from './src/utils/AlarmKitNative';
import { configureRevenueCat } from './constants/purchases';
import OnboardingScreen from './screens/OnboardingScreen';
import HomeScreen from './screens/HomeScreen';
import AlarmScreen from './screens/AlarmScreen';
import RoutineScreen from './screens/RoutineScreen';
import CompletedScreen from './screens/CompletedScreen';
import SoundPickerScreen from './screens/SoundPickerScreen';
import SetupScanScreen from './screens/SetupScanScreen';
import SubscriptionScreen from './screens/SubscriptionScreen';
import AlarmPermissionScreen from './screens/AlarmPermissionScreen';

export type RootStackParamList = {
  Onboarding: undefined;
  Home: undefined;
  Alarm: undefined;
  Routine: undefined;
  Completed: undefined;
  SoundPicker: { fromOnboarding?: boolean } | undefined;
  SetupScan: undefined;
  Subscription: undefined;
  AlarmPermission: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  const navigationRef = useRef<NavigationContainerRef<RootStackParamList>>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [initialRoute, setInitialRoute] = useState<'Onboarding' | 'Home' | 'Alarm'>('Onboarding');

  useEffect(() => {
    (async () => {
      if (!__DEV__) {
        try {
          const check = await Updates.checkForUpdateAsync();
          if (check.isAvailable) {
            await Updates.fetchUpdateAsync();
            await Updates.reloadAsync();
            return; // app herlaadt, rest niet uitvoeren
          }
        } catch {}
      }

      configureAudioSession()
        .catch(e => console.error('[Audio] sessie configuratie mislukt:', e));

      try {
        configureRevenueCat();
      } catch (e) {
        console.error('[RevenueCat] configuratie mislukt:', e);
      }

      // Als app geopend werd via AlarmKit Stop/slide
      const alarmKitStopped = await alarmKitGetAndClearAlarmStopped();
      if (alarmKitStopped) {
        setInitialRoute('Alarm');
        setIsLoading(false);
        return;
      }

      // Als app geforceerd herstart werd tijdens actieve scan challenge
      const challengeActive = await loadAlarmChallengeActive();
      if (challengeActive) {
        console.log('[Challenge] persistentie: hervat scan scherm na herstart');
        setInitialRoute('Alarm');
        setIsLoading(false);
        return;
      }

      // Als app geopend werd via notificatietap terwijl hij gesloten was
      const lastResponse = await Notifications.getLastNotificationResponseAsync();
      if (lastResponse?.notification.request.identifier === 'fajr-alarm') {
        startAlarmSound();
      }

      const done = await loadOnboardingComplete();
      setInitialRoute(done ? 'Home' : 'Onboarding');
      setIsLoading(false);
    })();

    // Gebruiker tikt op notificatie: start geluid + navigeer naar AlarmScreen
    const responseSubscription = Notifications.addNotificationResponseReceivedListener((response) => {
      if (response.notification.request.identifier === 'fajr-alarm') {
        startAlarmSound();
      }
      navigationRef.current?.navigate('Alarm');
    });

    // Notificatie binnenkomt terwijl app actief of op achtergrond is: start geluid direct
    const receivedSubscription = Notifications.addNotificationReceivedListener((notification) => {
      if (notification.request.identifier === 'fajr-alarm') {
        startAlarmSound();
      }
    });

    // AlarmKit Stop/slide: app komt vanuit background naar foreground
    let previousAppState: AppStateStatus = AppState.currentState;
    const appStateSubscription = AppState.addEventListener('change', async (nextState: AppStateStatus) => {
      const comingToForeground =
        (previousAppState === 'background' || previousAppState === 'inactive') &&
        nextState === 'active';
      previousAppState = nextState;

      if (!comingToForeground) return;

      const stopped = await alarmKitGetAndClearAlarmStopped();
      console.log('[AlarmKit] foreground check — alarmStopped:', stopped);
      if (stopped) {
        navigationRef.current?.navigate('Alarm');
        return;
      }

      const challengeActive = await loadAlarmChallengeActive();
      console.log('[Challenge] foreground check — challengeActive:', challengeActive);
      if (challengeActive) {
        navigationRef.current?.navigate('Alarm');
      }
    });

    return () => {
      responseSubscription.remove();
      receivedSubscription.remove();
      appStateSubscription.remove();
    };
  }, []);

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: '#0d0d0d', alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color="#C8A96E" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <NavigationContainer ref={navigationRef}>
        <Stack.Navigator initialRouteName={initialRoute} screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Onboarding" component={OnboardingScreen} />
          <Stack.Screen name="Home" component={HomeScreen} />
          <Stack.Screen name="Alarm" component={AlarmScreen} />
          <Stack.Screen name="Routine" component={RoutineScreen} options={{ unmountOnBlur: true }} />
          <Stack.Screen name="Completed" component={CompletedScreen} />
          <Stack.Screen name="SoundPicker" component={SoundPickerScreen} />
          <Stack.Screen name="SetupScan" component={SetupScanScreen} />
          <Stack.Screen name="Subscription" component={SubscriptionScreen} />
          <Stack.Screen name="AlarmPermission" component={AlarmPermissionScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
