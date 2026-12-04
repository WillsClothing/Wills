import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { fetchLivePromotions, isLive, offerWindow, fetchSettings, fetchShopProducts, subscribeToCatalog } from './api';
import { demoSettings } from './demo';
import type { Product, Promotion, StoreSettings } from './types';

interface StoreState {
  products: Product[];
  promotions: Promotion[];
  settings: StoreSettings;
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
}

const StoreContext = createContext<StoreState | null>(null);

/** Loads the catalogue and settings, and refreshes them live when an admin changes anything. */
export function StoreProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [allPromotions, setPromotions] = useState<Promotion[]>([]);
  // Bumped whenever an offer's start or end time passes, so it appears or vanishes on the second.
  const [tick, setTick] = useState(0);
  const [settings, setSettings] = useState<StoreSettings>(demoSettings);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const [p, s, promos] = await Promise.all([fetchShopProducts(), fetchSettings(), fetchLivePromotions()]);
      setProducts(p);
      setPromotions(promos);
      setSettings(s);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load products');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsubscribe = subscribeToCatalog(() => {
      clearTimeout(timer);
      timer = setTimeout(reload, 300);
    });
    const onFocus = () => reload();
    window.addEventListener('focus', onFocus);
    return () => {
      clearTimeout(timer);
      unsubscribe();
      window.removeEventListener('focus', onFocus);
    };
  }, [reload]);

  // Wake at the next offer start/end so the shop updates exactly on time, and check for newly started
  // offers once a minute (the database only hands shoppers offers that have already started).
  useEffect(() => {
    const now = Date.now();
    const next = allPromotions
      .flatMap((p) => Object.values(offerWindow(p)))
      .filter((t): t is number => t != null && t > now)
      .sort((a, b) => a - b)[0];
    const t = next != null ? window.setTimeout(() => setTick((n) => n + 1), Math.min(next - now + 50, 2 ** 31 - 1)) : undefined;
    return () => window.clearTimeout(t);
  }, [allPromotions, tick]);

  useEffect(() => {
    const t = window.setInterval(async () => setPromotions(await fetchLivePromotions()), 60_000);
    return () => window.clearInterval(t);
  }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const promotions = useMemo(() => allPromotions.filter((p) => isLive(p)), [allPromotions, tick]);

  return (
    <StoreContext.Provider value={{ products, promotions, settings, loading, error, reload }}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): StoreState {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
