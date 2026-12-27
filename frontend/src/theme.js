import { useState, useCallback, useEffect } from 'react';

const KEY = 'learnova-theme';
const EVENT = 'learnova-theme-change';
const stored = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
export const currentTheme = () => stored() || (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
const apply = (t) => document.documentElement.setAttribute('data-theme', t);

apply(currentTheme()); // runs at import time, before first paint

/** Every component using this hook updates together when the theme changes. */
export function useTheme() {
  const [theme, setTheme] = useState(currentTheme);
  useEffect(() => {
    const on = (e) => setTheme(e.detail);
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);
  const toggle = useCallback(() => {
    const next = theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(KEY, next); } catch { /* private mode */ }
    apply(next);
    window.dispatchEvent(new CustomEvent(EVENT, { detail: next }));
  }, [theme]);
  return [theme, toggle];
}
