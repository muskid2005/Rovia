import { useEffect, useState } from 'react';

const DEFAULT_ACCESSIBILITY_SETTINGS = {
  screenReaderHints: true,
  highContrastIndicators: true,
  reduceMotion: false,
  showPracticeTimer: false,
  largeTouchTargets: true,
};

let currentSettings = { ...DEFAULT_ACCESSIBILITY_SETTINGS };
const listeners = new Set();

function notifyListeners() {
  listeners.forEach((listener) => listener(currentSettings));
}

export function getAccessibilitySettings() {
  return currentSettings;
}

export function updateAccessibilitySetting(key, value) {
  currentSettings = {
    ...currentSettings,
    [key]: value,
  };
  notifyListeners();
}

export function resetAccessibilitySettings() {
  currentSettings = { ...DEFAULT_ACCESSIBILITY_SETTINGS };
  notifyListeners();
}

export function useAccessibilityStore() {
  const [settings, setSettings] = useState(currentSettings);

  useEffect(() => {
    listeners.add(setSettings);
    return () => {
      listeners.delete(setSettings);
    };
  }, []);

  return {
    settings,
    setSetting: updateAccessibilitySetting,
    resetSettings: resetAccessibilitySettings,
  };
}