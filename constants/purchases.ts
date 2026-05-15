import Constants from 'expo-constants';
import Purchases, { LOG_LEVEL, CustomerInfo } from 'react-native-purchases';
import { Platform } from 'react-native';

const FALLBACK_API_KEY_IOS = 'appl_utDMZsPqzTTnAVxsEGjzOXUeChS';
export const ENTITLEMENT_ID = 'Fajr Premium';

function getRevenueCatApiKey(): string | null {
  const runtimeKey = Constants.expoConfig?.extra?.EXPO_PUBLIC_REVENUECAT_API_KEY;
  const envKey = process.env.EXPO_PUBLIC_REVENUECAT_API_KEY;
  return (runtimeKey || envKey || FALLBACK_API_KEY_IOS) ?? null;
}

export function configureRevenueCat(): void {
  if (__DEV__) {
    Purchases.setLogLevel(LOG_LEVEL.VERBOSE);
  }

  if (Platform.OS !== 'ios') {
    return;
  }

  const apiKey = getRevenueCatApiKey();
  if (!apiKey) {
    console.warn('[RevenueCat] missing API key, skipping Purchases.configure()');
    return;
  }

  try {
    Purchases.configure({ apiKey });
    console.log('[RevenueCat] configured with apiKey:', apiKey ? 'present' : 'missing');
  } catch (error) {
    console.error('[RevenueCat] configure failed:', error);
  }
}

export async function getCustomerInfo(): Promise<CustomerInfo> {
  return Purchases.getCustomerInfo();
}

export function hasPremium(customerInfo: CustomerInfo): boolean {
  return customerInfo.entitlements.active[ENTITLEMENT_ID] !== undefined;
}

export async function restorePurchases(): Promise<CustomerInfo> {
  return Purchases.restorePurchases();
}
