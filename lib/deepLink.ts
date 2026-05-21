import AsyncStorage from '@react-native-async-storage/async-storage';

const AFFILIATE_REF_KEY = 'affiliate_ref';

/**
 * Parses a fajr:// deep link URL and extracts the affiliate code.
 *
 * Supported formats:
 *   fajr://ref/ahmed       → "ahmed"
 *   fajr://ref?code=ahmed  → "ahmed"
 *
 * Returns null for any unrecognised pattern, empty code, or parse failure.
 */
export function parseAffiliateRef(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname !== 'ref') return null;

    // fajr://ref?code=ahmed
    const queryCode = (parsed.searchParams.get('code') ?? '').trim().toLowerCase();
    if (queryCode) return queryCode;

    // fajr://ref/ahmed  →  pathname = "/ahmed"
    const pathCode = parsed.pathname.replace(/^\//, '').trim().toLowerCase();
    return pathCode || null;
  } catch {
    return null;
  }
}

/**
 * Parses url, and if a valid affiliate code is found writes it to AsyncStorage
 * unless one is already set. Fully fail-open — never throws.
 */
export async function handleDeepLink(url: string | null): Promise<void> {
  try {
    if (!url) return;

    const code = parseAffiliateRef(url);
    if (!code) return;

    const existing = await AsyncStorage.getItem(AFFILIATE_REF_KEY);
    if (existing) return;

    await AsyncStorage.setItem(AFFILIATE_REF_KEY, code);
  } catch {
    // fail-open: any error is silently ignored
  }
}
