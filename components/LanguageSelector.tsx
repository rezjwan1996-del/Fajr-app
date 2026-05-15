import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform, ActionSheetIOS, Modal, FlatList } from 'react-native';
import { useTranslation } from 'react-i18next';
import { saveLanguage } from '../constants/storage';

interface LanguageSelectorProps {
  style?: any;
  compact?: boolean;
}

const LANGUAGES = [
  { code: 'nl', flag: '🇳🇱', nameKey: 'common.languageNL' },
  { code: 'en', flag: '🇬🇧', nameKey: 'common.languageEN' },
];

export default function LanguageSelector({ style, compact }: LanguageSelectorProps) {
  const { i18n, t } = useTranslation();
  const [modalVisible, setModalVisible] = useState(false);

  const currentLanguage = LANGUAGES.find(lang => i18n.language.startsWith(lang.code)) || LANGUAGES[0];

  async function handleLanguageChange(code: string) {
    await i18n.changeLanguage(code);
    await saveLanguage(code);
    console.log('[LanguageSelector] language changed to:', code);
    setModalVisible(false);
  }

  function showLanguagePicker() {
    if (Platform.OS === 'ios') {
      // iOS native ActionSheet
      ActionSheetIOS.showActionSheetWithOptions(
        {
          title: t('common.selectLanguage'),
          options: [...LANGUAGES.map(lang => `${lang.flag} ${t(lang.nameKey)}`), t('common.close')],
          cancelButtonIndex: LANGUAGES.length,
          destructiveButtonIndex: undefined,
        },
        (buttonIndex) => {
          if (buttonIndex < LANGUAGES.length) {
            handleLanguageChange(LANGUAGES[buttonIndex].code);
          }
        }
      );
    } else {
      // Android/other platforms - custom modal
      setModalVisible(true);
    }
  }

  function renderLanguageItem({ item }: { item: typeof LANGUAGES[0] }) {
    const isSelected = i18n.language.startsWith(item.code);
    return (
      <TouchableOpacity
        style={[styles.modalItem, isSelected && styles.modalItemSelected]}
        onPress={() => handleLanguageChange(item.code)}
      >
        <Text style={styles.modalFlag}>{item.flag}</Text>
        <Text style={[styles.modalText, isSelected && styles.modalTextSelected]}>
          {t(item.nameKey)}
        </Text>
        {isSelected && <Text style={styles.checkmark}>✓</Text>}
      </TouchableOpacity>
    );
  }

  return (
    <>
      <TouchableOpacity
        style={[styles.container, compact && styles.containerCompact, style]}
        activeOpacity={0.7}
        onPress={showLanguagePicker}
      >
        <Text style={[styles.flag, compact && styles.flagCompact]}>{currentLanguage.flag}</Text>
        {!compact && <Text style={styles.text}>{t(currentLanguage.nameKey)}</Text>}
        <Text style={[styles.arrow, compact && styles.arrowCompact]}>▼</Text>
      </TouchableOpacity>

      {/* Custom Modal for non-iOS platforms */}
      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setModalVisible(false)}
        >
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{t('common.selectLanguage')}</Text>
            <FlatList
              data={LANGUAGES}
              keyExtractor={(item) => item.code}
              renderItem={renderLanguageItem}
              showsVerticalScrollIndicator={false}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#c8a96e',
    backgroundColor: 'rgba(200, 169, 110, 0.1)',
    gap: 6,
  },
  flag: {
    fontSize: 16,
  },
  text: {
    fontSize: 14,
    fontWeight: '500',
    color: '#c8a96e',
    flex: 1,
  },
  arrow: {
    fontSize: 12,
    color: '#c8a96e',
    marginTop: 2,
  },
  containerCompact: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    minWidth: 48,
  },
  flagCompact: {
    fontSize: 18,
    marginRight: 0,
  },
  arrowCompact: {
    marginTop: 0,
  },

  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#1c1c1e',
    borderRadius: 12,
    padding: 20,
    width: '80%',
    maxWidth: 300,
    maxHeight: '60%',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#c8a96e',
    textAlign: 'center',
    marginBottom: 16,
  },
  modalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginVertical: 2,
    gap: 12,
  },
  modalItemSelected: {
    backgroundColor: 'rgba(200, 169, 110, 0.2)',
  },
  modalFlag: {
    fontSize: 20,
  },
  modalText: {
    fontSize: 16,
    color: '#ffffff',
    flex: 1,
  },
  modalTextSelected: {
    color: '#c8a96e',
    fontWeight: '600',
  },
  checkmark: {
    fontSize: 16,
    color: '#c8a96e',
    fontWeight: '600',
  },
});
