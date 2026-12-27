'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

/** Línea de la cesta guardada en el navegador. */
export type CartItem = { slug: string; quantity: number };

/** Estado y acciones de la cesta. */
type CartContextValue = {
  items: CartItem[];
  count: number;
  ready: boolean;
  add: (slug: string, quantity?: number) => void;
  setQuantity: (slug: string, quantity: number) => void;
  adjust: (slug: string, delta: number, max?: number) => void;
  remove: (slug: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = 'behonush-cart';
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Recupera la cesta guardada y descarta líneas no válidas. */
function storedItems(raw: string | null): CartItem[] {
  if (!raw) return [];
  const parsed = JSON.parse(raw) as CartItem[];
  if (!Array.isArray(parsed)) return [];
  return parsed.flatMap((item) => {
    const quantity = Math.floor(Number(item?.quantity));
    if (!item || !SLUG.test(item.slug) || !Number.isInteger(quantity) || quantity < 1) return [];
    return [{ slug: item.slug, quantity: Math.min(20, quantity) }];
  });
}

/** Cesta persistida en `localStorage`, con tope de 20 unidades por producto. */
export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const mutated = useRef(false);

  useEffect(() => {
    if (!mutated.current) {
      try {
        setItems(storedItems(localStorage.getItem(STORAGE_KEY)));
      } catch {
        setItems([]);
      }
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, ready]);

  const add = useCallback((slug: string, quantity = 1) => {
    mutated.current = true;
    const incoming = Math.min(20, Math.max(1, Math.floor(quantity)));
    setItems((current) => {
      const existing = current.find((item) => item.slug === slug);
      if (!existing) return [...current, { slug, quantity: incoming }];
      return current.map((item) =>
        item.slug === slug ? { ...item, quantity: Math.min(20, item.quantity + incoming) } : item,
      );
    });
  }, []);

  const setQuantity = useCallback((slug: string, quantity: number) => {
    mutated.current = true;
    const next = Math.floor(Number(quantity));
    setItems((current) => {
      if (!Number.isInteger(next) || next < 1) return current.filter((item) => item.slug !== slug);
      const capped = Math.min(20, next);
      if (!current.some((item) => item.slug === slug)) return [...current, { slug, quantity: capped }];
      return current.map((item) => (item.slug === slug ? { ...item, quantity: capped } : item));
    });
  }, []);

  const adjust = useCallback((slug: string, delta: number, max = 20) => {
    mutated.current = true;
    const ceiling = Math.min(20, Math.max(0, Math.floor(max)));
    setItems((current) => {
      const existing = current.find((item) => item.slug === slug);
      const currentQty = existing?.quantity ?? 0;
      const next = currentQty + delta;
      if (next < 1) return current.filter((item) => item.slug !== slug);
      if (delta > 0 && (ceiling < 1 || next > ceiling)) return current;
      const quantity = Math.min(20, delta > 0 ? Math.min(ceiling, next) : next);
      if (!existing) return [...current, { slug, quantity }];
      return current.map((item) => (item.slug === slug ? { ...item, quantity } : item));
    });
  }, []);

  const remove = useCallback((slug: string) => {
    mutated.current = true;
    setItems((current) => current.filter((item) => item.slug !== slug));
  }, []);

  const clear = useCallback(() => {
    mutated.current = true;
    setItems([]);
  }, []);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      count: items.reduce((sum, item) => sum + item.quantity, 0),
      ready,
      add,
      setQuantity,
      adjust,
      remove,
      clear,
    }),
    [items, ready, add, setQuantity, adjust, remove, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

/** Acceso a la cesta. Debe usarse dentro de {@link CartProvider}. */
export function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error('useCart debe usarse dentro de CartProvider');
  return value;
}

/** Cantidad de un producto en la cesta, o 0. */
export function quantityOf(items: CartItem[], slug: string) {
  return items.find((item) => item.slug === slug)?.quantity ?? 0;
}
