import { useCallback, useEffect, useState } from 'react';

export type ThemePreference = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'docflow-theme-preference';

const listeners = new Set<() => void>();

function readStoredPreference(): ThemePreference {
  if (typeof window === 'undefined') return 'light';
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === 'light' || raw === 'dark' || raw === 'system') {
      return raw;
    }
  } catch {
    // Ignore storage access restrictions
  }
  return 'light';
}

function getSystemTheme(): ResolvedTheme {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function resolveTheme(pref: ThemePreference): ResolvedTheme {
  return pref === 'system' ? getSystemTheme() : pref;
}

let currentPreference: ThemePreference = readStoredPreference();
let currentResolved: ResolvedTheme = resolveTheme(currentPreference);

function syncDocumentTheme(resolved: ResolvedTheme): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (resolved === 'dark') {
    root.classList.add('dark');
    root.style.colorScheme = 'dark';
  } else {
    root.classList.remove('dark');
    root.style.colorScheme = 'light';
  }

  const themeMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (themeMeta) {
    themeMeta.content = resolved === 'dark' ? '#0b1120' : '#f8fafc';
  }
}

export function initTheme(): void {
  currentPreference = readStoredPreference();
  currentResolved = resolveTheme(currentPreference);
  syncDocumentTheme(currentResolved);
}

export function setThemePreference(next: ThemePreference): void {
  currentPreference = next;
  currentResolved = resolveTheme(next);
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch {
    // Ignore storage errors
  }
  syncDocumentTheme(currentResolved);
  listeners.forEach((fn) => fn());
}

let mediaListenerAttached = false;
function ensureSystemMediaListener(): void {
  if (mediaListenerAttached || typeof window === 'undefined' || !window.matchMedia) return;
  mediaListenerAttached = true;
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  const onChange = () => {
    if (currentPreference === 'system') {
      currentResolved = getSystemTheme();
      syncDocumentTheme(currentResolved);
      listeners.forEach((fn) => fn());
    }
  };
  if (mq.addEventListener) {
    mq.addEventListener('change', onChange);
  } else if (mq.addListener) {
    mq.addListener(onChange);
  }
}

export function useTheme(): {
  preference: ThemePreference;
  resolvedTheme: ResolvedTheme;
  isDark: boolean;
  setTheme: (next: ThemePreference) => void;
} {
  const [state, setState] = useState<{ preference: ThemePreference; resolvedTheme: ResolvedTheme }>(() => ({
    preference: currentPreference,
    resolvedTheme: currentResolved,
  }));

  useEffect(() => {
    ensureSystemMediaListener();
    syncDocumentTheme(currentResolved);
    const update = () => {
      setState({ preference: currentPreference, resolvedTheme: currentResolved });
    };
    listeners.add(update);
    update();
    return () => {
      listeners.delete(update);
    };
  }, []);

  const setTheme = useCallback((next: ThemePreference) => {
    setThemePreference(next);
  }, []);

  return {
    preference: state.preference,
    resolvedTheme: state.resolvedTheme,
    isDark: state.resolvedTheme === 'dark',
    setTheme,
  };
}
