'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';

export type CartItem = { slug: string; quantity: number };

type CartContextValue = {
  items: CartItem[];
  count: number;
  ready: boolean;
  add: (slug: string, quantity?: number) => void;
  setQuantity: (slug: string, quantity: number) => void;
  remove: (slug: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = 'behonush-cart';

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CartItem[];
        if (Array.isArray(parsed)) {
          setItems(parsed.filter((item) => item.slug && item.quantity > 0));
        }
      }
    } catch {
      setItems([]);
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, ready]);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      count: items.reduce((sum, item) => sum + item.quantity, 0),
      ready,
      add: (slug, quantity = 1) => {
        setItems((current) => {
          const existing = current.find((item) => item.slug === slug);
          if (!existing) return [...current, { slug, quantity: Math.min(20, quantity) }];
          return current.map((item) =>
            item.slug === slug ? { ...item, quantity: Math.min(20, item.quantity + quantity) } : item,
          );
        });
      },
      setQuantity: (slug, quantity) => {
        setItems((current) =>
          quantity < 1
            ? current.filter((item) => item.slug !== slug)
            : current.map((item) => (item.slug === slug ? { ...item, quantity: Math.min(20, quantity) } : item)),
        );
      },
      remove: (slug) => setItems((current) => current.filter((item) => item.slug !== slug)),
      clear: () => setItems([]),
    }),
    [items, ready],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error('useCart debe usarse dentro de CartProvider');
  return value;
}
