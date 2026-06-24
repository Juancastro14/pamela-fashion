"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
  type ReactNode,
} from "react";

const STORAGE_KEY = "pamela_cart_v1";

export type CartItem = {
  productId: string;
  productName: string;
  productSlug: string;
  variantId: string;
  size: string;
  color: string;
  unitPrice: number;
  quantity: number;
  imageUrl: string | null;
  stockAvailable: number;
};

type CartContextValue = {
  items: CartItem[];
  ready: boolean;
  itemCount: number;
  subtotal: number;
  addItem: (item: CartItem) => void;
  updateQuantity: (variantId: string, quantity: number) => void;
  removeItem: (variantId: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);

  // Cargar de localStorage al montar
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch {
      // ignorar localStorage corrupto
    }
    setReady(true);
  }, []);

  // Persistir cambios
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // localStorage lleno o deshabilitado
    }
  }, [items, ready]);

  const addItem = useCallback((item: CartItem) => {
    setItems((current) => {
      const existing = current.find((c) => c.variantId === item.variantId);
      if (existing) {
        const newQty = Math.min(
          existing.quantity + item.quantity,
          item.stockAvailable
        );
        return current.map((c) =>
          c.variantId === item.variantId
            ? { ...c, quantity: newQty, stockAvailable: item.stockAvailable }
            : c
        );
      }
      return [...current, { ...item, quantity: Math.min(item.quantity, item.stockAvailable) }];
    });
  }, []);

  const updateQuantity = useCallback((variantId: string, quantity: number) => {
    setItems((current) => {
      if (quantity <= 0) return current.filter((c) => c.variantId !== variantId);
      return current.map((c) =>
        c.variantId === variantId
          ? { ...c, quantity: Math.min(quantity, c.stockAvailable) }
          : c
      );
    });
  }, []);

  const removeItem = useCallback((variantId: string) => {
    setItems((current) => current.filter((c) => c.variantId !== variantId));
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const value = useMemo<CartContextValue>(() => {
    const itemCount = items.reduce((s, i) => s + i.quantity, 0);
    const subtotal = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
    return {
      items,
      ready,
      itemCount,
      subtotal,
      addItem,
      updateQuantity,
      removeItem,
      clear,
    };
  }, [items, ready, addItem, updateQuantity, removeItem, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart debe usarse dentro de CartProvider");
  return ctx;
}
