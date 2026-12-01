import { PixelRatio } from 'react-native';

export const MIN_TOUCH_TARGET = 44;

export function getAccessibleTouchStyle(minSize = MIN_TOUCH_TARGET) {
  return {
    minWidth: minSize,
    minHeight: minSize,
    justifyContent: 'center',
  };
}

export function formatA11yLabel(parts = []) {
  return parts
    .filter((part) => typeof part === 'string' && part.trim().length > 0)
    .map((part) => part.trim())
    .join(', ');
}

export function getStatusIndicator(status) {
  switch (status) {
    case 'success':
    case 'satisfied':
    case 'completed':
      return { prefix: '[Passed]', label: 'Completed' };
    case 'warning':
    case 'gap':
    case 'needs_preparation':
      return { prefix: '[Action Needed]', label: 'Needs attention' };
    case 'error':
    case 'failed':
    case 'not_satisfied':
      return { prefix: '[Issue]', label: 'Requires review' };
    case 'unread':
      return { prefix: '[Unread]', label: 'Unread' };
    default:
      return { prefix: '[Info]', label: 'Information' };
  }
}

export function isLargeFontScale() {
  return PixelRatio.getFontScale() >= 1.3;
}