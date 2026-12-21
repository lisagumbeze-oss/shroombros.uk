import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { SITE_CONFIG } from '../services/config';
import type { ProductVariant, PublicProduct } from '../shared/types';
import { getLineTotalGbp, WHOLESALE_CONFIG } from '../shared/wholesale';

export interface BagLineItem {
  productId: string;
  slug: string;
  name: string;
  sku: string;
  variantLabel: string;
  basePriceGbp: number;
  salePriceGbp: number | null;
  unitPriceGbp: number;
  regularUnitPriceGbp: number;
  discountPercent: number;
  tierLabel: string;
  savingsGbp: number;
  imageUrl: string;
  imageAlt: string;
  quantity: number;
}

interface BagContextValue {
  items: BagLineItem[];
  totalCount: number;
  subtotalGbp: number;
  totalBulkSavingsGbp: number;
  minimumOrderGbp: number;
  meetsMinimumOrder: boolean;
  remainingForMinimumOrderGbp: number;
  isBagOpen: boolean;
  openBag: () => void;
  closeBag: () => void;
  addToBag: (product: PublicProduct, variant: ProductVariant, quantity?: number) => void;
  addBulkItems: (
    entries: Array<{ product: PublicProduct; variant: ProductVariant; quantity: number }>
  ) => void;
  updateQuantity: (sku: string, quantity: number) => void;
  removeItem: (sku: string) => void;
  clearBag: () => void;
}

const BagContext = createContext<BagContextValue | null>(null);

function computeLineItem(
  base: Omit<
    BagLineItem,
    'unitPriceGbp' | 'regularUnitPriceGbp' | 'discountPercent' | 'tierLabel' | 'savingsGbp'
  >
): BagLineItem {
  const safeQty = Math.min(WHOLESALE_CONFIG.maxLineQty, Math.max(1, Math.floor(base.quantity)));
  const calc = getLineTotalGbp(base.basePriceGbp, base.salePriceGbp, safeQty);
  return {
    ...base,
    quantity: safeQty,
    unitPriceGbp: calc.unitPriceGbp,
    regularUnitPriceGbp: calc.regularUnitPriceGbp,
    discountPercent: calc.discountPercent,
    tierLabel: calc.tierLabel,
    savingsGbp: calc.savingsGbp,
  };
}

export function BagProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<BagLineItem[]>([]);
  const [isBagOpen, setIsBagOpen] = useState(false);

  const openBag = useCallback(() => setIsBagOpen(true), []);
  const closeBag = useCallback(() => setIsBagOpen(false), []);

  const addToBag = useCallback(
    (product: PublicProduct, variant: ProductVariant, quantity = 1) => {
      const basePrice = variant.priceGbp ?? variant.salePriceGbp ?? product.priceGbp ?? product.salePriceGbp;
      const salePrice = variant.salePriceGbp ?? null;
      if (basePrice === null || !Number.isFinite(basePrice) || basePrice <= 0) {
        return;
      }
      const primaryImage = product.images[0];

      setItems((prev) => {
        const existingIndex = prev.findIndex((item) => item.sku === variant.sku);
        if (existingIndex >= 0) {
          return prev.map((item, idx) =>
            idx === existingIndex
              ? computeLineItem({
                  ...item,
                  quantity: Math.min(WHOLESALE_CONFIG.maxLineQty, item.quantity + quantity),
                })
              : item
          );
        }
        return [
          ...prev,
          computeLineItem({
            productId: product.id,
            slug: product.slug,
            name: product.name,
            sku: variant.sku,
            variantLabel: variant.label,
            basePriceGbp: basePrice,
            salePriceGbp: salePrice,
            imageUrl: primaryImage?.url ?? '',
            imageAlt: primaryImage?.alt ?? product.name,
            quantity,
          }),
        ];
      });
      setIsBagOpen(true);
    },
    []
  );

  const addBulkItems = useCallback(
    (entries: Array<{ product: PublicProduct; variant: ProductVariant; quantity: number }>) => {
      if (entries.length === 0) return;
      setItems((prev) => {
        let next = [...prev];
        for (const { product, variant, quantity } of entries) {
          if (quantity <= 0) continue;
          const basePrice =
            variant.priceGbp ?? variant.salePriceGbp ?? product.priceGbp ?? product.salePriceGbp;
          const salePrice = variant.salePriceGbp ?? null;
          if (basePrice === null || !Number.isFinite(basePrice) || basePrice <= 0) continue;
          const primaryImage = product.images[0];
          const existingIdx = next.findIndex((i) => i.sku === variant.sku);
          if (existingIdx >= 0) {
            const cur = next[existingIdx];
            next[existingIdx] = computeLineItem({
              ...cur,
              quantity: Math.min(WHOLESALE_CONFIG.maxLineQty, cur.quantity + quantity),
            });
          } else {
            next.push(
              computeLineItem({
                productId: product.id,
                slug: product.slug,
                name: product.name,
                sku: variant.sku,
                variantLabel: variant.label,
                basePriceGbp: basePrice,
                salePriceGbp: salePrice,
                imageUrl: primaryImage?.url ?? '',
                imageAlt: primaryImage?.alt ?? product.name,
                quantity,
              })
            );
          }
        }
        return next;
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
        item.sku === sku ? computeLineItem({ ...item, quantity }) : item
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
    () =>
      Math.round(
        items.reduce((sum, item) => sum + item.unitPriceGbp * item.quantity, 0) * 100
      ) / 100,
    [items]
  );

  const totalBulkSavingsGbp = useMemo(
    () =>
      Math.round(items.reduce((sum, item) => sum + item.savingsGbp, 0) * 100) / 100,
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
        totalBulkSavingsGbp,
        minimumOrderGbp,
        meetsMinimumOrder,
        remainingForMinimumOrderGbp,
        isBagOpen,
        openBag,
        closeBag,
        addToBag,
        addBulkItems,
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
