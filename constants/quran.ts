import AsyncStorage from '@react-native-async-storage/async-storage';

const CACHE_KEY = 'daily_verse';
const CACHE_DATE_KEY = 'daily_verse_date';

// Selectie van Fajr/salah-gerelateerde verzen
const VERSE_KEYS = [
  '2:238',  // Onderhoud de gebeden
  '11:114', // Verricht het gebed
  '17:78',  // Stel het gebed in bij de ondergang van de zon
  '20:14',  // Verricht het gebed ter Mijn gedachtenis
  '29:45',  // Het gebed houdt af van schaamteloosheid
  '2:153',  // Allah is met de geduldigen
  '3:17',   // Zij die geduldig zijn, oprecht, devoot, weldadig
  '73:20',  // Verricht het gebed en geef de zakaat
  '2:45',   // Zoek hulp door geduld en gebed
  '4:103',  // Het gebed is voor de gelovigen op vaste tijden verplicht
];

export interface DailyVerse {
  arabicText: string;
  translation: string;
  tafseerText: string;
  reference: string;
}

function getDayOfYear(): number {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const diff = now.getTime() - start.getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}

function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.lastIndexOf(' ', max);
  return text.slice(0, cut > 0 ? cut : max) + '...';
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function getTodayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
}

export async function getDailyVerse(): Promise<DailyVerse> {
  const todayKey = getTodayKey();

  // Controleer cache
  const cachedDate = await AsyncStorage.getItem(CACHE_DATE_KEY);
  if (cachedDate === todayKey) {
    const cached = await AsyncStorage.getItem(CACHE_KEY);
    if (cached) return JSON.parse(cached);
  }

  // Kies vers op basis van dag van het jaar
  const verseKey = VERSE_KEYS[getDayOfYear() % VERSE_KEYS.length];

  try {
    const [verseRes, tafsirRes] = await Promise.all([
      fetch(
        `https://api.qurancdn.com/api/qdc/verses/by_key/${verseKey}?words=false&translations=85&fields=text_uthmani`
      ),
      fetch(
        `https://api.qurancdn.com/api/qdc/tafsirs/169/by_ayah/${verseKey}`
      ),
    ]);

    const verseData = await verseRes.json();
    const tafsirData = await tafsirRes.json();

    const verse: DailyVerse = {
      arabicText:  verseData.verse?.text_uthmani ?? '',
      translation: verseData.verse?.translations?.[0]?.text ?? '',
      tafseerText: truncate(stripHtml(tafsirData.tafsir?.text ?? ''), 200),
      reference:   verseData.verse?.verse_key ?? verseKey,
    };

    await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(verse));
    await AsyncStorage.setItem(CACHE_DATE_KEY, todayKey);

    return verse;
  } catch {
    // Geef gecachede versie terug als die beschikbaar is
    const cached = await AsyncStorage.getItem(CACHE_KEY);
    if (cached) return JSON.parse(cached);

    return {
      arabicText:  'أَقِمِ الصَّلَاةَ',
      translation: 'Establish prayer',
      tafseerText: 'Dit vers benadrukt dat gebed op de juiste tijden een verplichting is.',
      reference:   '11:114',
    };
  }
}
