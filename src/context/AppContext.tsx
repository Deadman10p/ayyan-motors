import { usePreference } from "../preferences";
import React, { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState } from "react";
import { api, messageOf } from "../api";
import { clearAdminState, refreshContent } from "../adminStore";

export type Currency = { code: string; symbol: string; rate: number };
export const CURRENCIES: Currency[] = [
  { code: "USD", symbol: "$", rate: 1 },
  { code: "EUR", symbol: "€", rate: 0.92 },
  { code: "GBP", symbol: "£", rate: 0.79 },
  { code: "AED", symbol: "AED ", rate: 3.67 },
  { code: "KES", symbol: "KSh ", rate: 129 },
];

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: "customer" | "admin";
  status: string;
  createdAt: string;
};

type SignUpInput = { name: string; email: string; password: string; phone?: string };

type AppState = {
  dark: boolean;
  toggleDark: () => void;
  currency: Currency;
  setCurrency: (c: Currency) => void;
  fmtPrice: (usd: number) => string;
  user: AuthUser | null;
  authLoading: boolean;
  signedIn: boolean;
  name: string;
  signIn: (email: string, password: string) => Promise<AuthUser>;
  signUp: (input: SignUpInput) => Promise<AuthUser>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<AuthUser | null>;
  cart: Record<number, number>;
  setQuantity: (id: number, quantity: number) => void;
  showToast: (msg: string) => void;
};

const Ctx = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [dark, setDark] = usePreference("dark", true, "localStorage");
  const [code, setCode] = usePreference("currency", "USD", "localStorage");
  const currency = CURRENCIES.find(c => c.code === code) ?? CURRENCIES[0];
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [cart, setCart] = usePreference<Record<number,number>>("basket", {}, "localStorage",
    v => !!v && typeof v === "object" && !Array.isArray(v) &&
      Object.entries(v).every(([k,q]) => /^\d+$/.test(k) && Number.isSafeInteger(q) && q > 0));
  const [toast, setToast] = useState<string | null>(null);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3400);
  }, []);

  const refreshUser = useCallback(async (): Promise<AuthUser | null> => {
    try {
      const data = await api<{ user: AuthUser | null }>("/api/auth/me");
      setUser(data.user);
      return data.user;
    } catch {
      setUser(null);
      return null;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  /* Load the session and the public catalogue once when the app starts. */
  useEffect(() => {
    void refreshUser();
    void refreshContent().catch(() => undefined);
  }, [refreshUser]);

  /* Server session expired or was removed: drop the user and any admin data. */
  useEffect(() => {
    const onUnauthorized = () => {
      clearAdminState();
      setUser(null);
    };
    const onApiError = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail;
      if (detail) showToast(detail);
    };
    window.addEventListener("ayan:unauthorized", onUnauthorized);
    window.addEventListener("ayan:api-error", onApiError);
    return () => {
      window.removeEventListener("ayan:unauthorized", onUnauthorized);
      window.removeEventListener("ayan:api-error", onApiError);
    };
  }, [showToast]);

  const signIn = useCallback(async (email: string, password: string) => {
    const data = await api<{ user: AuthUser }>("/api/auth/login", {
      method: "POST",
      body: { email, password },
    });
    setUser(data.user);
    return data.user;
  }, []);

  const signUp = useCallback(async (input: SignUpInput) => {
    const data = await api<{ user: AuthUser }>("/api/auth/signup", {
      method: "POST",
      body: input,
    });
    setUser(data.user);
    return data.user;
  }, []);

  const signOut = useCallback(async () => {
    try {
      await api<{ ok: boolean }>("/api/auth/logout", { method: "POST" });
    } catch (error) {
      showToast(messageOf(error, "Sign out failed. Try again."));
    } finally {
      setUser(null);
      clearAdminState();
    }
  }, [showToast]);

  const fmtPrice = useCallback(
    (usd: number) => currency.symbol + Math.round(usd * currency.rate).toLocaleString("en-US"),
    [currency]
  );

  const value = useMemo<AppState>(
    () => ({
      dark,
      toggleDark: () => setDark((d) => !d),
      currency,
      setCurrency: c => setCode(c.code),
      fmtPrice,
      user,
      authLoading,
      signedIn: Boolean(user),
      name: user ? user.name.split(" ")[0] : "",
      signIn,
      signUp,
      signOut,
      refreshUser,
      cart,
      setQuantity: (id, quantity) => setCart(prev => {
        const next = { ...prev };
        if (quantity > 0) next[id] = quantity;
        else delete next[id];
        return next;
      }),
      showToast,
    }),
    [dark, currency, fmtPrice, user, authLoading, signIn, signUp, signOut, refreshUser, cart, setCart, setCode, setDark, showToast]
  );

  return (
    <Ctx.Provider value={value}>
      {children}
      {toast ? (
        <div role="status" style={{ position: "fixed", bottom: 20, left: "50%", transform: "translateX(-50%)", zIndex: 90, background: "#14161a", color: "#fff", padding: "12px 22px", borderRadius: 999, fontSize: 14, boxShadow: "0 18px 40px rgba(0,0,0,.35)", maxWidth: "90vw", textAlign: "center" }}>
          {toast}
        </div>
      ) : null}
    </Ctx.Provider>
  );
}

export function useApp(): AppState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp outside provider");
  return v;
}
