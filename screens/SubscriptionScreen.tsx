import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import RevenueCatUI, { PAYWALL_RESULT } from 'react-native-purchases-ui';
import { RootStackParamList } from '../App';
import { Colors } from '../constants/colors';
import { ENTITLEMENT_ID, restorePurchases } from '../constants/purchases';
import { useSubscription } from '../hooks/useSubscription';

type Props = NativeStackScreenProps<RootStackParamList, 'Subscription'>;

const BENEFITS = [
  'Fajr wekker met foto scan',
  'Begeleide ochtendroutine',
  'Fajr streak bijhouding',
  'Dagelijks Koranvers + Ibn Kathir tafseer',
];

export default function SubscriptionScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { isPremium, loading } = useSubscription();
  const [restoring, setRestoring] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string>('');

  async function handleSubscribe() {
    try {
      const result = await RevenueCatUI.presentPaywallIfNeeded({
        entitlement: ENTITLEMENT_ID,
      });

      if (
        result === PAYWALL_RESULT.PURCHASED ||
        result === PAYWALL_RESULT.RESTORED ||
        result === PAYWALL_RESULT.NOT_PRESENTED
      ) {
        navigation.navigate('SoundPicker', { fromOnboarding: true });
      }
    } catch (error) {
      // Bij elke fout ook doorgaan
      navigation.navigate('SoundPicker', { fromOnboarding: true });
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
    } catch {
      Alert.alert('Fout', 'Herstel mislukt. Probeer het opnieuw.');
    } finally {
      setRestoring(false);
    }
  }

  async function handleCustomerCenter() {
    await RevenueCatUI.presentCustomerCenter();
  }

  if (loading) {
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
        <Text style={styles.price}>€4,99 / maand</Text>
        <Text style={styles.priceSub}>Maandelijks opzegbaar</Text>
      </View>

      {/* Onderaan */}
      <View style={styles.bottom}>
        <TouchableOpacity style={styles.button} activeOpacity={0.8} onPress={handleSubscribe}>
          <Text style={styles.buttonText}>Start nu — €4,99/maand</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={handleRestore} disabled={restoring}>
          {restoring
            ? <ActivityIndicator color={Colors.goldAccent} size="small" />
            : <Text style={styles.restore}>Restore purchases</Text>
          }
        </TouchableOpacity>
        {errorMsg ? (
          <Text style={{ color: 'red', textAlign: 'center', marginTop: 8 }}>
            {errorMsg}
          </Text>
        ) : null}
        <TouchableOpacity onPress={() => {
          try {
            setErrorMsg('Navigatie gestart...');
            navigation.navigate('SoundPicker', { fromOnboarding: true });
          } catch (error) {
            setErrorMsg('FOUT: ' + String(error));
          }
        }}>
          <Text style={{ color: '#888', marginTop: 12, textAlign: 'center' }}>
            Heb je al een abonnement? Ga verder
          </Text>
        </TouchableOpacity>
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
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.primaryDark,
    letterSpacing: 0.2,
  },
  restore: {
    fontSize: 13,
    color: '#8e8e93',
    textAlign: 'center',
  },
});
