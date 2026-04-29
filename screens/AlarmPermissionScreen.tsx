import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../App';
import { Colors } from '../constants/colors';
import { saveAlarmPermissionShown } from '../constants/storage';

type Props = NativeStackScreenProps<RootStackParamList, 'AlarmPermission'>;

export default function AlarmPermissionScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <View style={styles.top}>
        <Text style={styles.icon}>🔔</Text>
        <Text style={styles.title}>Koppel je wekker</Text>
        <Text style={styles.subtitle}>
          Om je te wekken voor Fajr — ook als je telefoon op stil staat of vergrendeld is — heeft de app toestemming nodig voor alarmen.
        </Text>
      </View>

      <View style={styles.bottom}>
        <TouchableOpacity style={styles.button} activeOpacity={0.8} onPress={async () => {
          try {
            await saveAlarmPermissionShown();
            navigation.navigate('Home');
          } catch {
            navigation.navigate('Home');
          }
        }}>
          <Text style={styles.buttonText}>Geef toestemming</Text>
        </TouchableOpacity>
        <Text style={styles.hint}>Je kunt dit later altijd aanpassen in je instellingen</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.primaryDark,
    paddingHorizontal: 32,
    justifyContent: 'space-between',
  },
  top: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
  },
  icon: {
    fontSize: 64,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#ffffff',
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 15,
    color: '#8e8e93',
    textAlign: 'center',
    lineHeight: 22,
  },
  bottom: {
    gap: 16,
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
  },
  hint: {
    fontSize: 13,
    color: '#636366',
    textAlign: 'center',
  },
});
