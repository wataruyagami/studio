'use client';

import { useState } from 'react';

/**
 * Cookie management utilities for client-side storage and session persistence across devices.
 */

export function setCookie(name: string, value: string, days = 30) {
  if (typeof document === 'undefined') return;
  const expires = new Date(Date.now() + days * 864e5).toUTCString();
  document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
}

export function getCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const matches = document.cookie.match(
    new RegExp('(?:^|; )' + encodeURIComponent(name).replace(/[\-\.\+\*]/g, '\\$&') + '=([^;]*)')
  );
  return matches ? decodeURIComponent(matches[1]) : null;
}

export function deleteCookie(name: string) {
  setCookie(name, '', -1);
}

export function setJsonCookie<T>(name: string, value: T, days = 30) {
  try {
    setCookie(name, JSON.stringify(value), days);
  } catch (err) {
    console.error('Error setting JSON cookie:', err);
  }
}

export function getJsonCookie<T>(name: string, fallback: T): T {
  const val = getCookie(name);
  if (!val) return fallback;
  try {
    return JSON.parse(val) as T;
  } catch {
    return fallback;
  }
}

/**
 * React Hook for persisting state to client cookies automatically.
 */
export function useCookieState<T>(key: string, defaultValue: T, days = 30): [T, (val: T | ((prev: T) => T)) => void] {
  const [state, setState] = useState<T>(() => {
    if (typeof window === 'undefined') return defaultValue;
    const existing = getCookie(key);
    if (existing === null) return defaultValue;
    if (typeof defaultValue === 'boolean') {
      return (existing === 'true') as unknown as T;
    }
    if (typeof defaultValue === 'number') {
      const parsed = Number(existing);
      return (isNaN(parsed) ? defaultValue : parsed) as unknown as T;
    }
    if (typeof defaultValue === 'object' && defaultValue !== null) {
      try {
        return JSON.parse(existing) as T;
      } catch {
        return defaultValue;
      }
    }
    return existing as unknown as T;
  });

  const updateState = (val: T | ((prev: T) => T)) => {
    setState((prev) => {
      const nextValue = typeof val === 'function' ? (val as (prev: T) => T)(prev) : val;
      if (typeof nextValue === 'object' && nextValue !== null) {
        setJsonCookie(key, nextValue, days);
      } else {
        setCookie(key, String(nextValue), days);
      }
      return nextValue;
    });
  };

  return [state, updateState];
}
