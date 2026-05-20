import { nativeApplicationVersion } from 'expo-application';
import { Platform } from 'react-native';
import i18n from './i18n';
import { supabase } from './supabase';

export interface ForceUpdateResult {
  required: boolean;
  storeUrl: string;
  message: string;
}

const FALLBACK: ForceUpdateResult = { required: false, storeUrl: '', message: '' };
const TIMEOUT_MS = 3000;

function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

export async function checkForceUpdate(): Promise<ForceUpdateResult> {
  if (Platform.OS !== 'ios') return FALLBACK;

  const currentVersion = nativeApplicationVersion;
  if (!currentVersion) return FALLBACK;

  try {
    const queryPromise = supabase
      .from('app_config')
      .select('minimum_ios_version, ios_store_url, force_update_message, force_update_message_nl, force_update_message_en')
      .eq('id', 1)
      .single();

    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('timeout')), TIMEOUT_MS)
    );

    const { data, error } = await Promise.race([queryPromise, timeoutPromise]);

    if (error || !data || !data.minimum_ios_version) return FALLBACK;

    const isNl = (i18n.language ?? 'nl').startsWith('nl');
    const localizedMessage = isNl ? data.force_update_message_nl : data.force_update_message_en;
    const message = localizedMessage || data.force_update_message || '';

    const required = compareVersions(currentVersion, data.minimum_ios_version) < 0;
    return {
      required,
      storeUrl: data.ios_store_url ?? '',
      message,
    };
  } catch {
    return FALLBACK;
  }
}
