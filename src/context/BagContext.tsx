import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { SITE_CONFIG } from '../services/config';
import type { ProductVariant, PublicProduct } from '../shared/types';

export interface BagLineItem {
  productId: string;
  slug: string;
  name: string;
  sku: string;
  variantLabel: string;
  unitPriceGbp: number;
  imageUrl: string;
  imageAlt: string;
  quantity: number;
}

interface BagContextValue {
  items: BagLineItem[];
  totalCount: number;
  subtotalGbp: number;
  minimumOrderGbp: number;
  meetsMinimumOrder: boolean;
  remainingForMinimumOrderGbp: number;
  isBagOpen: boolean;
  openBag: () => void;
  closeBag: () => void;
  addToBag: (product: PublicProduct, variant: ProductVariant, quantity?: number) => void;
  updateQuantity: (sku: string, quantity: number) => void;
  removeItem: (sku: string) => void;
  clearBag: () => void;
}

const BagContext = createContext<BagContextValue | null>(null);

export function BagProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<BagLineItem[]>([]);
  const [isBagOpen, setIsBagOpen] = useState(false);

  const openBag = useCallback(() => setIsBagOpen(true), []);
  const closeBag = useCallback(() => setIsBagOpen(false), []);

  const addToBag = useCallback(
    (product: PublicProduct, variant: ProductVariant, quantity = 1) => {
      const effectivePrice = variant.salePriceGbp ?? variant.priceGbp;
      if (effectivePrice === null || !Number.isFinite(effectivePrice)) {
        return;
      }
      const primaryImage = product.images[0];

      setItems((prev) => {
        const existingIndex = prev.findIndex((item) => item.sku === variant.sku);
        if (existingIndex >= 0) {
          return prev.map((item, idx) =>
            idx === existingIndex
              ? { ...item, quantity: Math.min(20, item.quantity + quantity) }
              : item
          );
        }
        return [
          ...prev,
          {
            productId: product.id,
            slug: product.slug,
            name: product.name,
            sku: variant.sku,
            variantLabel: variant.label,
            unitPriceGbp: effectivePrice,
            imageUrl: primaryImage?.url ?? '',
            imageAlt: primaryImage?.alt ?? product.name,
            quantity: Math.min(20, Math.max(1, quantity)),
          },
        ];
      });
      setIsBagOpen(true);
    },
    []
  );

  const updateQuantity = useCallback((sku: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((item) => item.sku !== sku));
      return;
    }
    setItems((prev) =>
      prev.map((item) =>
        item.sku === sku ? { ...item, quantity: Math.min(20, quantity) } : item
      )
    );
  }, []);

  const removeItem = useCallback((sku: string) => {
    setItems((prev) => prev.filter((item) => item.sku !== sku));
  }, []);

  const clearBag = useCallback(() => setItems([]), []);

  const totalCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotalGbp = useMemo(
    () => items.reduce((sum, item) => sum + item.unitPriceGbp * item.quantity, 0),
    [items]
  );

  const minimumOrderGbp = SITE_CONFIG.minimumOrderGbp;
  const meetsMinimumOrder = subtotalGbp >= minimumOrderGbp;
  const remainingForMinimumOrderGbp = Math.max(0, minimumOrderGbp - subtotalGbp);

  return (
    <BagContext.Provider
      value={{
        items,
        totalCount,
        subtotalGbp,
        minimumOrderGbp,
        meetsMinimumOrder,
        remainingForMinimumOrderGbp,
        isBagOpen,
        openBag,
        closeBag,
        addToBag,
        updateQuantity,
        removeItem,
        clearBag,
      }}
    >
      {children}
    </BagContext.Provider>
  );
}

export function useBag(): BagContextValue {
  const ctx = useContext(BagContext);
  if (!ctx) {
    throw new Error('useBag must be used inside BagProvider');
  }
  return ctx;
}
