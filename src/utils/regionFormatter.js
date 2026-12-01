import { useRegionStore } from '../store/useRegionStore';

export const formatCurrency = (amount, overrideCurrency) => {
  const { currency, country } = useRegionStore.getState();
  if (amount == null || amount === '') return 'Not stated';

  return new Intl.NumberFormat(`en-${country}`, {
    style: 'currency',
    currency: overrideCurrency || currency,
    maximumFractionDigits: 0,
  }).format(Number(amount));
};

export const formatRegionDate = (isoDate, includeTime = false) => {
  const { timezone } = useRegionStore.getState();
  if (!isoDate) return 'Not stated';

  return new Intl.DateTimeFormat('en', {
    dateStyle: 'medium',
    ...(includeTime ? { timeStyle: 'short' } : {}),
    timeZone: timezone,
  }).format(new Date(isoDate));
};