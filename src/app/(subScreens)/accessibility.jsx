import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import CustomModal from '../../components/customModal';
import CustomSafeArea from '../../components/safeArea';
import { useAccessibilityStore } from '../../store/useAccessibilityStore';
import { formatA11yLabel, getAccessibleTouchStyle } from '../../utils/accessibility';

export default function AccessibilityScreen() {
  const router = useRouter();
  const { settings, setSetting, resetSettings } = useAccessibilityStore();

  const [modalVisible, setModalVisible] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [modalMessage, setModalMessage] = useState('');

  const showCustomModal = (title, message) => {
    setModalTitle(title);
    setModalMessage(message);
    setModalVisible(true);
  };

  const handleToggle = (key, label, nextValue) => {
    setSetting(key, nextValue);
    showCustomModal(
      'Accessibility Updated',
      `${label} is now ${nextValue ? 'enabled' : 'disabled'}.`
    );
  };

  const handleReset = () => {
    resetSettings();
    showCustomModal('Defaults Restored', 'Accessibility preferences have been reset.');
  };

  const rows = [
    {
      key: 'screenReaderHints',
      title: 'Screen Reader Hints',
      subtitle: 'Include extra context and role descriptions for assistive technologies.',
      value: settings.screenReaderHints,
    },
    {
      key: 'highContrastIndicators',
      title: 'Text & Icon Status Labels',
      subtitle: 'Pair status badges and states with clear text and symbols, never colour alone.',
      value: settings.highContrastIndicators,
    },
    {
      key: 'largeTouchTargets',
      title: 'Generous Touch Targets',
      subtitle: 'Maintain at least 44pt tap areas on interactive controls.',
      value: settings.largeTouchTargets,
    },
    {
      key: 'showPracticeTimer',
      title: 'Practice Session Timer',
      subtitle: 'Display a live countdown timer during practice sessions.',
      value: settings.showPracticeTimer,
    },
    {
      key: 'reduceMotion',
      title: 'Reduce Motion',
      subtitle: 'Minimize non-essential animations and transitions.',
      value: settings.reduceMotion,
    },
  ];

  return (
    <CustomSafeArea>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.headerRow}>
          <TouchableOpacity
            style={[styles.backButton, getAccessibleTouchStyle(44)]}
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Feather name="chevron-left" size={24} color="#16A34A" />
          </TouchableOpacity>
          <Text style={styles.headerTitle} accessibilityRole="header">
            Accessibility
          </Text>
          <View style={{ width: 44 }} />
        </View>

        <Text style={styles.subtitleText}>
          Configure screen reader support, clear status indicators, and practice controls.
        </Text>

        {/* Toggles */}
        <View style={styles.card}>
          {rows.map((row, index) => (
            <View
              key={row.key}
              style={[
                styles.rowItem,
                index === rows.length - 1 && { borderBottomWidth: 0 },
              ]}
            >
              <View style={styles.labelContainer}>
                <Text style={styles.rowTitle}>{row.title}</Text>
                <Text style={styles.rowSubtitle}>{row.subtitle}</Text>
              </View>

              <Switch
                value={!!row.value}
                onValueChange={(nextValue) => handleToggle(row.key, row.title, nextValue)}
                trackColor={{ false: '#E5E7EB', true: '#86EFAC' }}
                thumbColor={row.value ? '#16A34A' : '#9CA3AF'}
                accessibilityRole="switch"
                accessibilityState={{ checked: !!row.value }}
                accessibilityLabel={formatA11yLabel([row.title, row.subtitle])}
              />
            </View>
          ))}
        </View>

        <TouchableOpacity
          style={[styles.resetButton, getAccessibleTouchStyle(44)]}
          onPress={handleReset}
          accessibilityRole="button"
          accessibilityLabel="Reset accessibility settings to default"
        >
          <Text style={styles.resetText}>Reset to Default</Text>
        </TouchableOpacity>
      </ScrollView>

      <CustomModal
        visible={modalVisible}
        title={modalTitle}
        message={modalMessage}
        onClose={() => setModalVisible(false)}
      />
    </CustomSafeArea>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  backButton: {
    padding: 4,
    alignItems: 'flex-start',
  },
  headerTitle: {
    fontSize: 20,
    fontFamily: 'semiBold',
    color: '#111827',
    textAlign: 'center',
  },
  subtitleText: {
    fontSize: 14,
    fontFamily: 'regular',
    color: '#6B7280',
    marginBottom: 20,
    lineHeight: 20,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  rowItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  labelContainer: {
    flex: 1,
    marginRight: 12,
  },
  rowTitle: {
    fontSize: 15,
    fontFamily: 'semiBold',
    color: '#111827',
    marginBottom: 2,
  },
  rowSubtitle: {
    fontSize: 12,
    fontFamily: 'regular',
    color: '#6B7280',
    lineHeight: 17,
  },
  resetButton: {
    marginTop: 16,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },
  resetText: {
    fontSize: 14,
    fontFamily: 'semiBold',
    color: '#111827',
  },
});