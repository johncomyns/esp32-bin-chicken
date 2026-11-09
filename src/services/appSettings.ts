/**
 * Application Settings Service
 * Persists theme ('dark' | 'light' | 'system'), emulation toggle, and tips toggle
 */

export type AppTheme = 'dark' | 'light' | 'system';

export interface AppSettings {
  theme: AppTheme;
  enableEmulation: boolean;
  enableTips: boolean;
}

const SETTINGS_KEY = 'bin_chicken_app_settings_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  enableEmulation: true,
  enableTips: true,
};

export function loadAppSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      theme: parsed.theme === 'light' || parsed.theme === 'dark' || parsed.theme === 'system' ? parsed.theme : 'dark',
      enableEmulation: typeof parsed.enableEmulation === 'boolean' ? parsed.enableEmulation : true,
      enableTips: typeof parsed.enableTips === 'boolean' ? parsed.enableTips : true,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveAppSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    applyThemeToDocument(settings.theme);
  } catch (err) {
    console.warn('Failed to save settings to localStorage:', err);
  }
}

export function applyThemeToDocument(theme: AppTheme): void {
  const root = document.documentElement;

  if (theme === 'dark') {
    root.classList.add('dark');
  } else if (theme === 'light') {
    root.classList.remove('dark');
  } else {
    // System
    const isDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }
}
