import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../App';
import { Colors } from '../constants/colors';
import { saveOnboardingComplete } from '../constants/storage';

type Props = NativeStackScreenProps<RootStackParamList, 'Onboarding'>;

const PAGES = [
  { key: 'intro' },
  { key: 'scan' },
  { key: 'habit' },
];

export default function OnboardingScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const scrollRef = useRef<ScrollView>(null);
  const [currentPage, setCurrentPage] = useState(0);

  function goNext() {
    if (currentPage < PAGES.length - 1) {
      const next = currentPage + 1;
      scrollRef.current?.scrollTo({ x: next * width, animated: true });
      setCurrentPage(next);
    }
  }

  async function handleStart() {
    await saveOnboardingComplete();
    navigation.replace('Subscription');
  }

  const isLast = currentPage === PAGES.length - 1;

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom }]}>
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        scrollEnabled={false}
        showsHorizontalScrollIndicator={false}
        style={styles.scroll}
      >
        {/* Pagina 1 — Intro */}
        <View style={[styles.page, { width }]}>
          <View style={[styles.darkPage, { paddingTop: insets.top + 40 }]}>
            <Text style={styles.moonIcon}>☽</Text>
            <Text style={styles.introGreeting}>As-salamu alaykum</Text>
            <Text style={styles.introTitle}>Fajr</Text>
            <Text style={styles.introSub}>De wekker die je niet laat terugslapen</Text>
          </View>
        </View>

        {/* Pagina 2 — Scan */}
        <View style={[styles.page, { width }]}>
          <View style={[styles.lightPage, { paddingTop: insets.top + 40 }]}>
            <Text style={styles.pageEmoji}>📸</Text>
            <Text style={styles.pageTitle}>Scan een object</Text>
            <Text style={styles.pageSub}>
              Maak een foto van een object in je huis om het alarm te stoppen. Geen snooze mogelijk.
            </Text>
            <Text style={styles.pageWarning}>
              🔔 Zorg dat je telefoon niet op stil staat zodat de Fajr wekker je kan wekken.
            </Text>
          </View>
        </View>

        {/* Pagina 3 — Gewoonte */}
        <View style={[styles.page, { width }]}>
          <View style={[styles.lightPage, { paddingTop: insets.top + 40 }]}>
            <Text style={styles.pageEmoji}>🤲</Text>
            <Text style={styles.pageTitle}>Bouw een gewoonte</Text>
            <Text style={styles.pageSub}>
              Volg je routine stap voor stap en bouw een streak op. Elke ochtend een vers van Ibn Kathir.
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Dots */}
      <View style={styles.dots}>
        {PAGES.map((_, i) => (
          <View key={i} style={[styles.dot, i === currentPage && styles.dotActive]} />
        ))}
      </View>

      {/* Knop */}
      <View style={styles.bottom}>
        <TouchableOpacity
          style={styles.button}
          activeOpacity={0.8}
          onPress={isLast ? handleStart : goNext}
        >
          <Text style={styles.buttonText}>{isLast ? 'Beginnen' : 'Volgende'}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.primaryDark,
  },
  scroll: {
    flex: 1,
  },
  page: {
    flex: 1,
  },

  // Pagina 1 — donker
  darkPage: {
    flex: 1,
    backgroundColor: Colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  moonIcon: {
    fontSize: 56,
    color: Colors.goldAccent,
    marginBottom: 24,
  },
  introGreeting: {
    fontSize: 22,
    fontWeight: '300',
    color: '#ffffff',
    marginBottom: 8,
  },
  introTitle: {
    fontSize: 64,
    fontWeight: '700',
    color: Colors.goldAccent,
    letterSpacing: -2,
    marginBottom: 16,
  },
  introSub: {
    fontSize: 16,
    color: '#8e8e93',
    textAlign: 'center',
    lineHeight: 24,
  },

  // Pagina 2 & 3 — licht
  lightPage: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  pageEmoji: {
    fontSize: 72,
    marginBottom: 24,
  },
  pageTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: Colors.primaryDark,
    marginBottom: 16,
    textAlign: 'center',
  },
  pageSub: {
    fontSize: 16,
    color: '#8e8e93',
    textAlign: 'center',
    lineHeight: 24,
  },
  pageWarning: {
    fontSize: 13,
    color: '#c8a96e',
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 20,
  },

  // Dots
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 20,
    backgroundColor: Colors.background,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.border,
  },
  dotActive: {
    backgroundColor: Colors.goldAccent,
    width: 20,
  },

  // Knop
  bottom: {
    paddingHorizontal: 24,
    paddingBottom: 24,
    backgroundColor: Colors.background,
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
