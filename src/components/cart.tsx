"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export type CartItem = {
  variantId: number;
  qty: number;
  productName: string;
  variantLabel: string;
  price: number;
  photoUrl: string;
  minQty: number;
  category?: string;
};

type CartContextValue = {
  items: CartItem[];
  count: number;
  subtotal: number;
  ready: boolean;
  open: boolean;
  setOpen: (v: boolean) => void;
  add: (item: CartItem) => void;
  setQty: (variantId: number, qty: number) => void;
  remove: (variantId: number) => void;
  clear: () => void;
};

const KEY = "sb_cart_v1";
const TTL_MS = 7 * 24 * 3600 * 1000;
const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const saved = JSON.parse(raw) as { at: number; items: CartItem[] };
        if (Date.now() - saved.at < TTL_MS && Array.isArray(saved.items)) setItems(saved.items);
      }
    } catch {
      /* storage blocked (private mode): keep the cart in memory */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), items }));
    } catch {
      /* storage blocked: nothing to remember */
    }
  }, [items, ready]);

  const add = useCallback((item: CartItem) => {
    setItems((prev) => {
      const found = prev.find((i) => i.variantId === item.variantId);
      if (found) return prev.map((i) => (i.variantId === item.variantId ? { ...i, qty: Math.min(999, i.qty + item.qty) } : i));
      return [...prev, item];
    });
    setOpen(true);
  }, []);
  const setQty = useCallback((variantId: number, qty: number) => {
    setItems((prev) => prev.map((i) => (i.variantId === variantId ? { ...i, qty: Math.max(1, Math.min(999, qty)) } : i)));
  }, []);
  const remove = useCallback((variantId: number) => setItems((prev) => prev.filter((i) => i.variantId !== variantId)), []);
  const clear = useCallback(() => setItems([]), []);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      count: items.reduce((a, i) => a + i.qty, 0),
      subtotal: items.reduce((a, i) => a + i.qty * i.price, 0),
      ready,
      open,
      setOpen,
      add,
      setQty,
      remove,
      clear,
    }),
    [items, ready, open, add, setQty, remove, clear]
  );
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}

/** Orders placed from this browser, so the order page can open without retyping the WhatsApp number. */
const ORDERS_KEY = "sb_orders_v1";
export function rememberOrder(code: string, wa: string) {
  try {
    const list = JSON.parse(localStorage.getItem(ORDERS_KEY) ?? "[]") as { code: string; wa: string }[];
    const next = [{ code, wa }, ...list.filter((o) => o.code !== code)].slice(0, 20);
    localStorage.setItem(ORDERS_KEY, JSON.stringify(next));
  } catch {
    /* storage blocked: nothing to remember */
  }
}
export function recallOrderWa(code: string): string | null {
  try {
    const list = JSON.parse(localStorage.getItem(ORDERS_KEY) ?? "[]") as { code: string; wa: string }[];
    return list.find((o) => o.code === code)?.wa ?? null;
  } catch {
    return null;
  }
}
