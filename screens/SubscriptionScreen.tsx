import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Linking,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Purchases, { PurchasesPackage, PURCHASES_ERROR_CODE } from 'react-native-purchases';
import RevenueCatUI from 'react-native-purchases-ui';
import { RootStackParamList } from '../App';
import { Colors } from '../constants/colors';
import { ENTITLEMENT_ID, restorePurchases } from '../constants/purchases';
import { supabase } from '../lib/supabase';
import { useSubscription } from '../hooks/useSubscription';

type Props = NativeStackScreenProps<RootStackParamList, 'Subscription'>;

const PRODUCT_ID = 'com.rezjwanaziz.fajr.premium.monthly';
const TERMS_URL = 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';
const PRIVACY_URL = 'https://docs.google.com/document/d/e/2PACX-1vT6-9r5Ysr_pCh0KfAzHWp96GS9YHzd-EvgXxjEX-oyTG2OT5XWVMsonOW8Z4O4CV60_yVBU9jHmY9_/pub';

const BENEFITS = [
  'subscription.benefitPhotoScan',
  'subscription.benefitRoutine',
  'subscription.benefitStreak',
  'subscription.benefitVerse',
];

export default function SubscriptionScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { isPremium, loading: loadingCustomer } = useSubscription();

  const [loadingProducts, setLoadingProducts] = useState(true);
  const [purchaseInProgress, setPurchaseInProgress] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [monthlyPackage, setMonthlyPackage] = useState<PurchasesPackage | null>(null);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    loadOfferings();
  }, []);

  async function loadOfferings() {
    setLoadingProducts(true);
    setLoadError('');
    console.log('[Subscription] offerings laden gestart');

    try {
      const offerings = await Purchases.getOfferings();

      // Log volledige offerings voor debugging
      const allKeys = Object.keys(offerings.all);
      console.log('[Subscription] offerings sleutels:', allKeys.join(', ') || 'leeg');
      console.log('[Subscription] current offering identifier:', offerings.current?.identifier ?? 'null');

      const current = offerings.current;

      if (!current) {
        const msg = `Geen actieve offering gevonden. Beschikbare sleutels: ${allKeys.join(', ') || 'geen'}`;
        console.error('[Subscription]', msg);
        setLoadError(msg);
        Alert.alert(
          t('subscription.notAvailable'),
          t('subscription.errorNoOfferings'),
          [{ text: t('subscription.retry'), onPress: loadOfferings }, { text: t('subscription.ok') }]
        );
        return;
      }

      // Log alle packages
      const packageLog = current.availablePackages.map(
        p => `  - pkg="${p.identifier}" type=${p.packageType} product="${p.product.identifier}" prijs=${p.product.priceString}`
      );
      console.log('[Subscription] availablePackages (' + current.availablePackages.length + '):\n' + packageLog.join('\n'));

      if (current.availablePackages.length === 0) {
        const msg = 'availablePackages is leeg voor offering "' + current.identifier + '"';
        console.error('[Subscription]', msg);
        setLoadError(msg);
        Alert.alert(
          t('subscription.notAvailable'),
          t('subscription.errorEmptyPackages'),
          [{ text: t('subscription.retry'), onPress: loadOfferings }, { text: t('subscription.ok') }]
        );
        return;
      }

      // Zoek exact op product ID, dan via monthly shortcut, dan eerste beschikbare
      const found =
        current.availablePackages.find(p => p.product.identifier === PRODUCT_ID) ??
        current.monthly ??
        null;

      console.log('[Subscription] geselecteerd pakket:', found?.product.identifier ?? 'niet gevonden');
      console.log('[Subscription] pakket identifier:', found?.identifier ?? 'n.v.t.');

      if (!found) {
        const foundIds = current.availablePackages.map(p => p.product.identifier).join(', ');
        const msg = `Verwacht product "${PRODUCT_ID}" niet gevonden. Gevonden: ${foundIds}`;
        console.error('[Subscription]', msg);
        setLoadError(msg);
        Alert.alert(
          t('subscription.notFound'),
          t('subscription.errorProduct', { expected: PRODUCT_ID, found: foundIds || t('subscription.noAvailableProduct') }),
          [{ text: t('subscription.retry'), onPress: loadOfferings }, { text: t('subscription.ok') }]
        );
        return;
      }

      setMonthlyPackage(found);
      console.log('[Subscription] product klaar voor aankoop:', found.product.identifier);
    } catch (error: any) {
      const msg = error?.message ?? String(error);
      const code = error?.code ?? 'onbekend';
      console.error('[Subscription] offerings laden mislukt — code:', code, 'message:', msg);
      setLoadError(msg);
      Alert.alert(
        t('subscription.loadFailed'),
        t('subscription.purchaseError', { code: '', message: msg }),
        [{ text: t('subscription.retry'), onPress: loadOfferings }, { text: t('subscription.ok') }]
      );
    } finally {
      setLoadingProducts(false);
    }
  }

  async function grantAccessIfEntitlementActive(source: string): Promise<boolean> {
    try {
      const info = await Purchases.getCustomerInfo();
      const activeKeys = Object.keys(info.entitlements.active);
      console.log('[Subscription] getCustomerInfo (' + source + ') — actieve rechten:', activeKeys.join(', ') || 'geen');

      const hasEntitlement = info.entitlements.active[ENTITLEMENT_ID] !== undefined;
      console.log('[Subscription] entitlement "' + ENTITLEMENT_ID + '" actief:', hasEntitlement);

      if (hasEntitlement) {
        await logPurchaseSuccess();
        navigation.navigate('SoundPicker', { fromOnboarding: true });
        return true;
      }
      return false;
    } catch (e: any) {
      console.error('[Subscription] getCustomerInfo mislukt (' + source + '):', e?.message ?? e);
      return false;
    }
  }

  async function logPurchaseSuccess(): Promise<void> {
    try {
      const affiliateRef = await AsyncStorage.getItem('affiliate_ref');
      const rcUserId = await Purchases.getAppUserID();
      console.log('[Subscription] Purchase success');
      console.log('[Subscription] affiliate_ref:', affiliateRef ?? 'geen');
      console.log('[Subscription] RevenueCat user ID:', rcUserId ?? 'geen');

      if (!affiliateRef) {
        console.log('[Subscription] geen affiliate_ref aanwezig, sla geen affiliate subscription op');
        return;
      }
      if (!rcUserId) {
        console.log('[Subscription] geen RevenueCat user ID beschikbaar, sla geen affiliate subscription op');
        return;
      }

      const { data: existing, error: fetchError } = await supabase
        .from('affiliate_subscriptions')
        .select('revenuecat_user_id')
        .eq('revenuecat_user_id', rcUserId)
        .limit(1)
        .maybeSingle();

      if (fetchError) {
        throw fetchError;
      }

      if (existing) {
        console.log('[Subscription] affiliate subscription bestaat al voor RevenueCat user ID:', rcUserId);
        return;
      }

      const { error: insertError } = await supabase.from('affiliate_subscriptions').insert({
        affiliate_ref: affiliateRef,
        revenuecat_user_id: rcUserId,
        subscription_status: 'active',
      });

      if (insertError) {
        throw insertError;
      }

      console.log('[Subscription] affiliate subscription succesvol opgeslagen voor RevenueCat user ID:', rcUserId);
    } catch (e: any) {
      console.error('[Subscription] affiliate subscription insert error:', e?.message ?? e);
    }
  }

  async function handleSubscribe() {
    if (!monthlyPackage) {
      Alert.alert(t('subscription.notAvailable'), t('subscription.noProduct'));
      return;
    }
    if (purchaseInProgress) return;

    console.log('[Subscription] aankoop starten voor product:', monthlyPackage.product.identifier);
    console.log('[Subscription] pakket identifier:', monthlyPackage.identifier);
    setPurchaseInProgress(true);

    try {
      const result = await Purchases.purchasePackage(monthlyPackage);

      // Controleer entitlement in het directe purchase resultaat
      const activeFromResult = Object.keys(result.customerInfo.entitlements.active);
      console.log('[Subscription] purchasePackage geslaagd — actieve rechten in result:', activeFromResult.join(', ') || 'geen');
      console.log('[Subscription] entitlement "' + ENTITLEMENT_ID + '" in result:', result.customerInfo.entitlements.active[ENTITLEMENT_ID] !== undefined);

      const hasFromResult = result.customerInfo.entitlements.active[ENTITLEMENT_ID] !== undefined;

      if (hasFromResult) {
        console.log('[Subscription] toegang verleend via purchase result');
        await logPurchaseSuccess();
        navigation.navigate('SoundPicker', { fromOnboarding: true });
        return;
      }

      // Sandbox kan entitlement soms vertraagd activeren — haal fresh customer info op
      console.log('[Subscription] entitlement niet direct actief, fresh getCustomerInfo ophalen...');
      const granted = await grantAccessIfEntitlementActive('na-purchase');
      if (!granted) {
        console.warn('[Subscription] entitlement nog niet actief na aankoop — toegang toch verlenen');
        await logPurchaseSuccess();
        // Aankoop is geslaagd bij StoreKit, geef toegang ook zonder actieve entitlement
        navigation.navigate('SoundPicker', { fromOnboarding: true });
      }
    } catch (error: any) {
      const code: string = error?.code ?? '';
      const msg: string = error?.message ?? String(error);
      console.log('[Subscription] catch — code:', code, 'message:', msg, 'userCancelled:', error?.userCancelled);

      // Geannuleerd door gebruiker — geen fout tonen
      if (
        error?.userCancelled === true ||
        code === PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR
      ) {
        console.log('[Subscription] aankoop geannuleerd door gebruiker');
        return;
      }

      // Al geabonneerd (bestaand abonnement of receipt al in gebruik)
      if (
        code === PURCHASES_ERROR_CODE.PRODUCT_ALREADY_PURCHASED_ERROR ||
        code === PURCHASES_ERROR_CODE.RECEIPT_ALREADY_IN_USE_ERROR
      ) {
        console.log('[Subscription] al geabonneerd (code ' + code + ') — entitlement controleren...');
        const granted = await grantAccessIfEntitlementActive('already-purchased');
        if (!granted) {
          Alert.alert(
            t('subscription.alreadySubscribed'),
            t('subscription.alreadySubscribedMessage'),
            [{ text: t('subscription.ok') }]
          );
        }
        return;
      }

      // Betaling in behandeling (bijv. Ask to Buy) — geen fout, informatief bericht
      if (code === PURCHASES_ERROR_CODE.PAYMENT_PENDING_ERROR) {
        console.log('[Subscription] betaling in behandeling (Ask to Buy of andere goedkeuring)');
        Alert.alert(
          t('subscription.pendingPayment'),
          t('subscription.pendingMessage'),
          [{ text: t('subscription.ok') }]
        );
        return;
      }

      // Al in voortgang — negeer stil
      if (code === PURCHASES_ERROR_CODE.OPERATION_ALREADY_IN_PROGRESS_ERROR) {
        console.log('[Subscription] aankoop al in voortgang, negeren');
        return;
      }

      // Sandbox gesimuleerde aankoop — behandel als succes
      if (code === PURCHASES_ERROR_CODE.TEST_STORE_SIMULATED_PURCHASE_ERROR) {
        console.log('[Subscription] sandbox gesimuleerde aankoop — als succes behandelen');
        const granted = await grantAccessIfEntitlementActive('sandbox-simulated');
        if (!granted) {
          navigation.navigate('SoundPicker', { fromOnboarding: true });
        }
        return;
      }

      // Alle andere fouten — toon Alert met volledige details
      console.error('[Subscription] aankoop mislukt — code:', code, 'message:', msg);
      Alert.alert(
        t('subscription.purchaseFailed'),
        t('subscription.purchaseError', { code: code || 'unknown', message: msg }),
        [{ text: t('subscription.ok') }]
      );
    } finally {
      setPurchaseInProgress(false);
    }
  }

  async function handleRestore() {
    setRestoring(true);
    try {
      const info = await restorePurchases();
      const active = info.entitlements.active[ENTITLEMENT_ID] !== undefined;
      if (active) {
        navigation.navigate('SoundPicker', { fromOnboarding: true });
      } else {
        Alert.alert(t('subscription.noRestores'), t('subscription.noRestoresMessage'));
      }
    } catch (error: any) {
      const msg = error?.message ?? String(error);
      Alert.alert(t('subscription.restoreFailed'), t('subscription.restoreError', { message: msg }));
    } finally {
      setRestoring(false);
    }
  }

  async function handleCustomerCenter() {
    await RevenueCatUI.presentCustomerCenter();
  }

  // Wacht op customer info check
  if (loadingCustomer) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator color={Colors.goldAccent} />
      </View>
    );
  }

  if (isPremium) {
    return (
      <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <View style={styles.top}>
          <Text style={styles.moon}>☽</Text>
          <Text style={styles.proLabel}>{t('subscription.pro')}</Text>
          <Text style={styles.title}>{t('subscription.activeSubscription')}</Text>
          <Text style={styles.premiumSub}>{t('subscription.accessAll')}</Text>
        </View>

        <View style={styles.bottom}>
          <TouchableOpacity style={styles.button} activeOpacity={0.8} onPress={() => navigation.navigate('SoundPicker', { fromOnboarding: true })}>
            <Text style={styles.buttonText}>{t('subscription.goToApp')}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={handleCustomerCenter}>
            <Text style={styles.restore}>{t('subscription.manageSubscription')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const buttonReady = !loadingProducts && !purchaseInProgress && monthlyPackage !== null;
  const buttonDisabled = !buttonReady;

  function renderButtonContent() {
    if (loadingProducts) {
      return (
        <View style={styles.buttonInner}>
          <ActivityIndicator color={Colors.primaryDark} size="small" />
          <Text style={styles.buttonText}>  {t('subscription.loadingProducts')}</Text>
        </View>
      );
    }
    if (purchaseInProgress) {
      return (
        <View style={styles.buttonInner}>
          <ActivityIndicator color={Colors.primaryDark} size="small" />
          <Text style={styles.buttonText}>  {t('subscription.processing')}</Text>
        </View>
      );
    }
    if (!monthlyPackage) {
      return <Text style={styles.buttonTextMuted}>{t('subscription.notAvailable')}</Text>;
    }
    return <Text style={styles.buttonText}>{t('subscription.startNow')}</Text>;
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      {/* Bovenaan */}
      <View style={styles.top}>
        <Text style={styles.moon}>☽</Text>
        <Text style={styles.proLabel}>{t('subscription.pro')}</Text>
        <Text style={styles.title}>{t('subscription.startToday')}</Text>
      </View>

      {/* Voordelen */}
      <View style={styles.benefits}>
        {BENEFITS.map((benefit, index) => (
          <View key={index} style={styles.benefitRow}>
            <Text style={styles.benefitCheck}>✓</Text>
            <Text style={styles.benefitText}>{t(benefit)}</Text>
          </View>
        ))}
      </View>

      {/* Prijs kaart */}
      <View style={styles.priceCard}>
        <Text style={styles.productName}>{t('subscription.productName')}</Text>
        <Text style={styles.price}>{t('subscription.price')}</Text>
        <Text style={styles.priceSub}>{t('subscription.priceInfo')}</Text>
      </View>

      {/* Onderaan */}
      <View style={styles.bottom}>
        <TouchableOpacity
          style={[styles.button, buttonDisabled && styles.buttonDisabled]}
          activeOpacity={buttonReady ? 0.8 : 1}
          onPress={handleSubscribe}
          disabled={buttonDisabled}
        >
          {renderButtonContent()}
        </TouchableOpacity>

        {/* Retry bij load fout */}
        {!loadingProducts && !monthlyPackage && (
          <TouchableOpacity style={styles.retryButton} onPress={loadOfferings}>
            <Text style={styles.retryText}>{t('subscription.retry')}</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity onPress={handleRestore} disabled={restoring}>
          {restoring
            ? <ActivityIndicator color={Colors.goldAccent} size="small" />
            : <Text style={styles.restore}>{t('subscription.restore')}</Text>
          }
        </TouchableOpacity>

        {loadError ? (
          <Text style={styles.errorText} numberOfLines={3}>{loadError}</Text>
        ) : null}

        {/* Compliance links */}
        <View style={styles.legalRow}>
          <TouchableOpacity onPress={() => Linking.openURL(PRIVACY_URL)}>
            <Text style={styles.legalLink}>{t('subscription.privacy')}</Text>
          </TouchableOpacity>
          <Text style={styles.legalDivider}>·</Text>
          <TouchableOpacity onPress={() => Linking.openURL(TERMS_URL)}>
            <Text style={styles.legalLink}>{t('subscription.terms')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: Colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: {
    flex: 1,
    backgroundColor: Colors.primaryDark,
    paddingHorizontal: 24,
    justifyContent: 'space-between',
  },

  // Top
  top: {
    alignItems: 'center',
    paddingTop: 32,
  },
  moon: {
    fontSize: 48,
    color: Colors.goldAccent,
    marginBottom: 12,
  },
  proLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.goldAccent,
    letterSpacing: 2,
    marginBottom: 12,
  },
  title: {
    fontSize: 36,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: -1,
  },
  premiumSub: {
    fontSize: 14,
    color: '#8e8e93',
    marginTop: 8,
  },

  // Voordelen
  benefits: {
    gap: 16,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  benefitCheck: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.goldAccent,
    width: 20,
  },
  benefitText: {
    fontSize: 16,
    color: '#ffffff',
    flex: 1,
  },

  // Prijs kaart
  priceCard: {
    borderWidth: 1.5,
    borderColor: Colors.goldAccent,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
  },
  productName: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.goldAccent,
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  price: {
    fontSize: 28,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: -0.5,
    marginBottom: 6,
  },
  priceSub: {
    fontSize: 13,
    color: '#8e8e93',
    textAlign: 'center',
  },

  // Bottom
  bottom: {
    gap: 14,
    paddingBottom: 8,
  },
  button: {
    backgroundColor: Colors.goldAccent,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    minHeight: 52,
    justifyContent: 'center',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonInner: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.primaryDark,
    letterSpacing: 0.2,
  },
  buttonTextMuted: {
    fontSize: 15,
    fontWeight: '500',
    color: Colors.primaryDark,
    opacity: 0.6,
  },
  retryButton: {
    alignItems: 'center',
  },
  retryText: {
    fontSize: 14,
    color: Colors.goldAccent,
    textDecorationLine: 'underline',
  },
  restore: {
    fontSize: 13,
    color: '#8e8e93',
    textAlign: 'center',
  },
  errorText: {
    fontSize: 11,
    color: '#ff453a',
    textAlign: 'center',
  },
  legalRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  legalLink: {
    fontSize: 12,
    color: '#8e8e93',
    textDecorationLine: 'underline',
  },
  legalDivider: {
    fontSize: 12,
    color: '#8e8e93',
  },
});
