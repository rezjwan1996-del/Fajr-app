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
import Purchases, { PurchasesPackage } from 'react-native-purchases';
import RevenueCatUI from 'react-native-purchases-ui';
import { RootStackParamList } from '../App';
import { Colors } from '../constants/colors';
import { ENTITLEMENT_ID, restorePurchases } from '../constants/purchases';
import { useSubscription } from '../hooks/useSubscription';

type Props = NativeStackScreenProps<RootStackParamList, 'Subscription'>;

const PRODUCT_ID = 'com.rezjwanaziz.fajr.premium.monthly';
const TERMS_URL = 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';
const PRIVACY_URL = 'https://docs.google.com/document/d/e/2PACX-1vT6-9r5Ysr_pCh0KfAzHWp96GS9YHzd-EvgXxjEX-oyTG2OT5XWVMsonOW8Z4O4CV60_yVBU9jHmY9_/pub';

const BENEFITS = [
  'Fajr wekker met foto scan',
  'Begeleide ochtendroutine',
  'Fajr streak bijhouding',
  'Dagelijks Koranvers + Ibn Kathir tafseer',
];

export default function SubscriptionScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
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
          'Producten niet beschikbaar',
          'Er zijn geen abonnementen beschikbaar. Controleer je internetverbinding en probeer opnieuw.',
          [{ text: 'Opnieuw', onPress: loadOfferings }, { text: 'OK' }]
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
          'Producten niet beschikbaar',
          'Er zijn geen abonnementen gevonden. Probeer het opnieuw.',
          [{ text: 'Opnieuw', onPress: loadOfferings }, { text: 'OK' }]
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
          'Product niet gevonden',
          `Het abonnement kon niet worden geladen.\n\nVerwacht: ${PRODUCT_ID}\nGevonden: ${foundIds || 'geen'}`,
          [{ text: 'Opnieuw', onPress: loadOfferings }, { text: 'OK' }]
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
        'Laden mislukt',
        `Abonnementen konden niet worden geladen.\n\nFout: ${msg}`,
        [{ text: 'Opnieuw', onPress: loadOfferings }, { text: 'OK' }]
      );
    } finally {
      setLoadingProducts(false);
    }
  }

  async function handleSubscribe() {
    if (!monthlyPackage) {
      Alert.alert('Niet beschikbaar', 'Product is nog niet geladen. Probeer de pagina te herladen.');
      return;
    }
    if (purchaseInProgress) return;

    console.log('[Subscription] aankoop starten voor:', monthlyPackage.product.identifier);
    setPurchaseInProgress(true);

    try {
      const result = await Purchases.purchasePackage(monthlyPackage);
      const activeIds = Object.keys(result.customerInfo.entitlements.active);
      console.log('[Subscription] aankoop geslaagd. Actieve rechten:', activeIds.join(', '));
      navigation.navigate('SoundPicker', { fromOnboarding: true });
    } catch (error: any) {
      if (error?.userCancelled === true) {
        console.log('[Subscription] gebruiker heeft aankoop geannuleerd');
        return;
      }
      const msg = error?.message ?? String(error);
      const code = error?.code ?? 'onbekend';
      console.error('[Subscription] aankoop mislukt — code:', code, 'message:', msg);
      Alert.alert(
        'Aankoop mislukt',
        `De aankoop kon niet worden voltooid.\n\nFout (${code}): ${msg}`,
        [{ text: 'OK' }]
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
        Alert.alert('Geen aankopen gevonden', 'Er zijn geen eerdere aankopen gevonden voor dit account.');
      }
    } catch (error: any) {
      const msg = error?.message ?? String(error);
      Alert.alert('Herstel mislukt', `Probeer het opnieuw.\n\nFout: ${msg}`);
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
          <Text style={styles.proLabel}>FAJR PRO</Text>
          <Text style={styles.title}>Actief abonnement</Text>
          <Text style={styles.premiumSub}>Je hebt toegang tot alle functies</Text>
        </View>

        <View style={styles.bottom}>
          <TouchableOpacity style={styles.button} activeOpacity={0.8} onPress={() => navigation.navigate('SoundPicker', { fromOnboarding: true })}>
            <Text style={styles.buttonText}>Ga naar de app</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={handleCustomerCenter}>
            <Text style={styles.restore}>Beheer abonnement</Text>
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
          <Text style={styles.buttonText}>  Product laden...</Text>
        </View>
      );
    }
    if (purchaseInProgress) {
      return (
        <View style={styles.buttonInner}>
          <ActivityIndicator color={Colors.primaryDark} size="small" />
          <Text style={styles.buttonText}>  Verwerken...</Text>
        </View>
      );
    }
    if (!monthlyPackage) {
      return <Text style={styles.buttonTextMuted}>Product niet beschikbaar</Text>;
    }
    return <Text style={styles.buttonText}>Start nu — €4,99/maand</Text>;
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      {/* Bovenaan */}
      <View style={styles.top}>
        <Text style={styles.moon}>☽</Text>
        <Text style={styles.proLabel}>FAJR PRO</Text>
        <Text style={styles.title}>Start vandaag</Text>
      </View>

      {/* Voordelen */}
      <View style={styles.benefits}>
        {BENEFITS.map((benefit, index) => (
          <View key={index} style={styles.benefitRow}>
            <Text style={styles.benefitCheck}>✓</Text>
            <Text style={styles.benefitText}>{benefit}</Text>
          </View>
        ))}
      </View>

      {/* Prijs kaart */}
      <View style={styles.priceCard}>
        <Text style={styles.productName}>Fajr Premium Monthly</Text>
        <Text style={styles.price}>€4,99 / maand</Text>
        <Text style={styles.priceSub}>Automatisch verlengbaar · Maandelijks opzegbaar</Text>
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
            <Text style={styles.retryText}>Opnieuw laden</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity onPress={handleRestore} disabled={restoring}>
          {restoring
            ? <ActivityIndicator color={Colors.goldAccent} size="small" />
            : <Text style={styles.restore}>Restore purchases</Text>
          }
        </TouchableOpacity>

        {loadError ? (
          <Text style={styles.errorText} numberOfLines={3}>{loadError}</Text>
        ) : null}

        {/* Compliance links */}
        <View style={styles.legalRow}>
          <TouchableOpacity onPress={() => Linking.openURL(PRIVACY_URL)}>
            <Text style={styles.legalLink}>Privacybeleid</Text>
          </TouchableOpacity>
          <Text style={styles.legalDivider}>·</Text>
          <TouchableOpacity onPress={() => Linking.openURL(TERMS_URL)}>
            <Text style={styles.legalLink}>Gebruiksvoorwaarden</Text>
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
