import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { RootStackParamList } from '../App';
import { Colors } from '../constants/colors';
import { saveAlarmPermissionShown } from '../constants/storage';

type Props = NativeStackScreenProps<RootStackParamList, 'AlarmPermission'>;

export default function AlarmPermissionScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <View style={styles.top}>
        <Text style={styles.icon}>🔔</Text>
        <Text style={styles.title}>{t('alarmPermission.title')}</Text>
        <Text style={styles.subtitle}>
          {t('alarmPermission.subtitle')}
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
          <Text style={styles.buttonText}>{t('alarmPermission.button')}</Text>
        </TouchableOpacity>
        <Text style={styles.hint}>{t('alarmPermission.hint')}</Text>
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
