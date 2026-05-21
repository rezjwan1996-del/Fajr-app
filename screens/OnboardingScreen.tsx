import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  useWindowDimensions,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { RootStackParamList } from '../App';
import { Colors } from '../constants/colors';
import { saveOnboardingComplete } from '../constants/storage';
import LanguageSelector from '../components/LanguageSelector';

type Props = NativeStackScreenProps<RootStackParamList, 'Onboarding'>;

const PAGES = [
  { key: 'intro' },
  { key: 'scan' },
  { key: 'habit' },
  { key: 'referral' },
];

export default function OnboardingScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const scrollRef = useRef<ScrollView>(null);
  const [currentPage, setCurrentPage] = useState(0);
  const [referralCode, setReferralCode] = useState('');
  const [affiliatePrefilled, setAffiliatePrefilled] = useState(false);
  const { t } = useTranslation();

  useEffect(() => {
    if (currentPage !== 3) return;
    AsyncStorage.getItem('affiliate_ref')
      .then((existing) => {
        if (!existing) return;
        setReferralCode(existing);
        setAffiliatePrefilled(true);
      })
      .catch(() => {});
  }, [currentPage]);

  function goNext() {
    if (currentPage < PAGES.length - 1) {
      const next = currentPage + 1;
      scrollRef.current?.scrollTo({ x: next * width, animated: true });
      setCurrentPage(next);
    }
  }

  async function handleStart() {
    Keyboard.dismiss();
    const code = referralCode.trim().toLowerCase();
    if (code) {
      await AsyncStorage.setItem('affiliate_ref', code);
    }
    await saveOnboardingComplete();
    navigation.replace('Subscription');
  }

  const isLast = currentPage === PAGES.length - 1;

  return (
    <KeyboardAvoidingView
      style={[styles.container, { paddingBottom: insets.bottom }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        scrollEnabled={false}
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        style={styles.scroll}
      >
        {/* Pagina 1 — Intro */}
        <View style={[styles.page, { width }]}>
          <View style={[styles.darkPage, { paddingTop: insets.top + 40 }]}>
            <Text style={styles.moonIcon}>☽</Text>
            <Text style={styles.introGreeting}>{t('onboarding.greeting')}</Text>
            <Text style={styles.introTitle}>{t('onboarding.appName')}</Text>
            <Text style={styles.introSub}>{t('onboarding.tagline')}</Text>
            <View style={styles.languageSelectorContainer}>
              <LanguageSelector />
            </View>
          </View>
        </View>

        {/* Pagina 2 — Scan */}
        <View style={[styles.page, { width }]}>
          <View style={[styles.lightPage, { paddingTop: insets.top + 40 }]}>
            <Text style={styles.pageEmoji}>📸</Text>
            <Text style={styles.pageTitle}>{t('onboarding.scanTitle')}</Text>
            <Text style={styles.pageSub}>
              {t('onboarding.scanDesc')}
            </Text>
          </View>
        </View>

        {/* Pagina 3 — Gewoonte */}
        <View style={[styles.page, { width }]}>
          <View style={[styles.lightPage, { paddingTop: insets.top + 40 }]}>
            <Text style={styles.pageEmoji}>🤲</Text>
            <Text style={styles.pageTitle}>{t('onboarding.habitTitle')}</Text>
            <Text style={styles.pageSub}>
              {t('onboarding.habitDesc')}
            </Text>
          </View>
        </View>

        {/* Pagina 4 — Referral code */}
        <View style={[styles.page, { width }]}>
          <View style={[styles.lightPage, { paddingTop: insets.top + 40 }]}>
            <Text style={styles.pageEmoji}>🤝</Text>
            <Text style={styles.pageTitle}>{t('onboarding.referralTitle')}</Text>
            <Text style={styles.pageSub}>
              {t('onboarding.referralDesc')}
            </Text>
            <TextInput
              style={styles.referralInput}
              value={referralCode}
              onChangeText={affiliatePrefilled ? undefined : setReferralCode}
              editable={!affiliatePrefilled}
              placeholder={t('onboarding.referralPlaceholder')}
              placeholderTextColor="#8e8e93"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="done"
              onSubmitEditing={Keyboard.dismiss}
            />
            <Text style={styles.referralOptional}>{t('onboarding.referralOptional')}</Text>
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
          <Text style={styles.buttonText}>{isLast ? t('onboarding.begin') : t('common.next')}</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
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

  // Language selector on first slide
  languageSelectorContainer: {
    marginTop: 48,
    paddingHorizontal: 16,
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
  referralInput: {
    marginTop: 28,
    width: '100%',
    borderWidth: 1,
    borderColor: '#d1d1d6',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: '#1c1c1e',
    backgroundColor: '#f2f2f7',
  },
  referralOptional: {
    marginTop: 10,
    fontSize: 13,
    color: '#8e8e93',
    textAlign: 'center',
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
