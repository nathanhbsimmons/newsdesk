import { useState, useEffect } from "react";

// localStorage can be full, blocked or hold something unreadable. None of that
// should stop the app, so reads fall back and writes are best effort.
export function load(key, fallback, revive = (v) => v) {
  try {
    const raw = localStorage.getItem(key);
    return raw == null ? fallback : revive(JSON.parse(raw));
  } catch {
    return fallback;
  }
}

export function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

export function useStoredState(key, fallback, revive) {
  const [value, setValue] = useState(() => load(key, fallback, revive));
  useEffect(() => save(key, value), [key, value]);
  return [value, setValue];
}
