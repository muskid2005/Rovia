import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import CustomSafeArea from '../../components/safeArea';
import { useRegionStore } from '../../store/useRegionStore';

export default function LanguageRegionScreen() {
  const router = useRouter();
  const { setRegion } = useRegionStore();

  const [selectedCountry, setSelectedCountry] = useState('Nigeria');
  const [selectedCurrency, setSelectedCurrency] = useState('NGN (₦)');
  const [selectedTimezone, setSelectedTimezone] = useState('Africa/Lagos (WAT)');

  const handleApplyNigeria = () => {
    setRegion({
      language: 'en',
      languageLabel: 'English',
      country: 'NG',
      countryName: 'Nigeria',
      currency: 'NGN',
      timezone: 'Africa/Lagos',
    });
    setSelectedCountry('Nigeria');
    setSelectedCurrency('NGN (₦)');
    setSelectedTimezone('Africa/Lagos (WAT)');
  };

  return (
    <CustomSafeArea>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.headerRow}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Feather name="chevron-left" size={24} color="#16A34A" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Language & Region</Text>
          <View style={{ width: 24 }} />
        </View>

        <Text style={styles.subtitleText}>
          Choose your language and regional preferences for your career journey.
        </Text>

        {/* Language */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Language</Text>
          <View style={styles.activeBox}>
            <View style={styles.labelContainer}>
              <Text style={styles.itemTitle}>English</Text>
              <Text style={styles.itemSub}>Default language</Text>
            </View>
            <Text style={styles.activeTag}>✓ Active</Text>
          </View>
        </View>

        {/* Region */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Region</Text>

          <TouchableOpacity
            style={[styles.rowBox, styles.rowSelected]}
            onPress={handleApplyNigeria}
            accessibilityRole="radio"
            accessibilityState={{ checked: true }}
          >
            <View style={styles.labelContainer}>
              <Text style={styles.itemTitle}>{selectedCountry}</Text>
              <Text style={styles.itemSub}>
                {selectedCurrency} • {selectedTimezone}
              </Text>
            </View>
            <Text style={styles.activeTag}>✓ Selected</Text>
          </TouchableOpacity>

          <Text style={styles.noteText}>
            Countries, currencies, and time zones are selectable.
          </Text>
        </View>
      </ScrollView>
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
  },
  headerTitle: {
    fontSize: 20,
    fontFamily: 'semiBold',
    color: '#111827',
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
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontFamily: 'semiBold',
    color: '#111827',
    marginBottom: 10,
  },
  labelContainer: {
    flex: 1,
    marginRight: 12,
  },
  activeBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#16A34A',
  },
  rowBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  rowSelected: {
    backgroundColor: '#F0FDF4',
    borderColor: '#16A34A',
  },
  itemTitle: {
    fontSize: 15,
    fontFamily: 'semiBold',
    color: '#111827',
    marginBottom: 2,
  },
  itemSub: {
    fontSize: 12,
    fontFamily: 'regular',
    color: '#6B7280',
  },
  activeTag: {
    fontSize: 12,
    fontFamily: 'semiBold',
    color: '#16A34A',
  },
  noteText: {
    fontSize: 12,
    fontFamily: 'regular',
    color: '#6B7280',
    marginTop: 12,
  },
});