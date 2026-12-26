import { useEffect, useState } from "react";

type Scope = "localStorage" | "sessionStorage";

/** The in-memory value still works when the browser disables storage. */
export function usePreference<T>(
  name: string,
  fallback: T,
  scope: Scope = "sessionStorage",
  validate?: (value: unknown) => boolean,
) {
  const key = "ayyan:" + name;
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = window[scope].getItem(key);
      if (!raw) return fallback;
      const v: unknown = JSON.parse(raw);
      if (validate ? validate(v) : v !== null && typeof v === typeof fallback && Array.isArray(v) === Array.isArray(fallback)) return v as T;
    } catch { /* Private browsing or stale data. */ }
    return fallback;
  });
  useEffect(() => {
    try { window[scope].setItem(key, JSON.stringify(value)); } catch { /* Optional persistence. */ }
  }, [scope, key, value]);
  return [value, setValue] as const;
}
