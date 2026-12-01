import { create } from 'zustand';

export const useRegionStore = create((set) => ({
  language: 'en',
  languageLabel: 'English',
  country: 'NG',
  countryName: 'Nigeria',
  currency: 'NGN',
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Lagos',

  setRegion: (region) => set((state) => ({ ...state, ...region })),
}));