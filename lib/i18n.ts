import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';

import nl from '../locales/nl.json';
import en from '../locales/en.json';

const SUPPORTED_LANGUAGES = ['nl', 'en'] as const;
type SupportedLanguage = typeof SUPPORTED_LANGUAGES[number];

const resources = {
  nl: { translation: nl },
  en: { translation: en },
};

function normalizeLanguage(language: string | null): SupportedLanguage {
  if (!language) return 'nl';
  const normalized = language.slice(0, 2).toLowerCase();
  return SUPPORTED_LANGUAGES.includes(normalized as SupportedLanguage)
    ? (normalized as SupportedLanguage)
    : 'nl';
}

let languageDetectorPromise: Promise<string | null> = Promise.resolve(null);

const languageDetector = {
  type: 'languageDetector',
  async: true,
  init: () => {
    languageDetectorPromise = AsyncStorage.getItem('app_language');
  },
  detect: (callback: (lng: string) => void) => {
    languageDetectorPromise.then((savedLanguage) => {
      const detectedLanguage = normalizeLanguage(savedLanguage);
      console.log('[i18n] detected language:', detectedLanguage);
      callback(detectedLanguage);
    });
  },
  cacheUserLanguage: (language: string) => {
    const normalized = normalizeLanguage(language);
    AsyncStorage.setItem('app_language', normalized);
    console.log('[i18n] language saved to AsyncStorage:', normalized);
  },
};

i18n
  .use(languageDetector as any)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'nl',
    supportedLngs: SUPPORTED_LANGUAGES,
    nonExplicitSupportedLngs: false,
    interpolation: {
      escapeValue: false,
    },
    react: {
      useSuspense: false,
    },
  });

console.log('[i18n] initialized');

export default i18n;
