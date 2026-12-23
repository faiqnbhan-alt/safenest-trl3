"use client";
import { useSyncExternalStore } from "react";

/** A tiny value store backed by browser storage. Falls back to memory when storage is blocked. */
export function createStore<T>(key: string, area: "local" | "session", initial: T) {
  let value: T | undefined;
  const listeners = new Set<() => void>();
  const storage = () => (area === "local" ? window.localStorage : window.sessionStorage);

  function get(): T {
    if (value !== undefined) return value;
    try {
      const raw = storage().getItem(key);
      value = raw === null ? initial : (JSON.parse(raw) as T);
    } catch {
      value = initial;
    }
    return value;
  }
  function set(next: T | ((prev: T) => T)) {
    value = typeof next === "function" ? (next as (prev: T) => T)(get()) : next;
    try {
      storage().setItem(key, JSON.stringify(value));
    } catch { /* storage blocked: keep the in-memory value */ }
    listeners.forEach((l) => l());
  }
  function clear() {
    value = initial;
    try { storage().removeItem(key); } catch { /* nothing stored */ }
    listeners.forEach((l) => l());
  }
  const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
  const use = () => useSyncExternalStore(subscribe, get, () => initial);
  return { get, set, clear, use };
}

/** Used by the error pages. A damaged chat in this tab is the likeliest cause of a crash, so it is cleared first. */
export function reloadClean() {
  try { window.sessionStorage.clear(); } catch { /* storage blocked */ }
  window.location.reload();
}

const noop = () => () => {};
/** False during server rendering and the first paint, true afterwards. */
export const useHydrated = () => useSyncExternalStore(noop, () => true, () => false);
