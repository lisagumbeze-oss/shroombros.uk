import crypto from 'crypto';
import { and, desc, eq, inArray } from 'drizzle-orm';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { getDb, isDatabaseConfigured } from '../../db/client.ts';
import {
  productCategories,
  products,
  productVariants,
  wholesaleInvoices,
  type WholesaleInvoiceLineItem,
} from '../../db/schema.ts';
import { getLineTotalGbp, WHOLESALE_CONFIG } from '../../shared/wholesale.ts';

export interface InvoiceSelectionInput {
  productId: string;
  variantId?: string;
  quantity: number;
}

export interface ProformaInvoiceRecord {
  id: string;
  invoiceNumber: string;
  resumeToken: string;
  status: string;
  buyerName: string;
  buyerCompany: string;
  buyerEmail: string;
  buyerPhone: string;
  buyerNotes: string;
  copyToStore: boolean;
  totalUnits: number;
  retailSubtotalGbp: number;
  tierSavingsGbp: number;
  subtotalGbp: number;
  shippingLabel: string;
  grandTotalGbp: number;
  currency: string;
  items: WholesaleInvoiceLineItem[];
  expiresAt: string;
  createdAt: string;
}

function assertDb() {
  const db = getDb();
  if (!db || !isDatabaseConfigured()) {
    throw new Error('DATABASE_NOT_CONFIGURED');
  }
  return db;
}

function sanitizePdfText(input: string): string {
  // Standard Helvetica / WinAnsi encoding supports £ (\u00A3) cleanly; strip unsupported glyphs safely
  return input
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/[^\x20-\x7E\xA3\xA0-\xFF]/g, '');
}

function wrapText(text: string, maxChars: number): string[] {
  const clean = sanitizePdfText(text).trim();
  if (clean.length <= maxChars) return [clean];
  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    if ((current + ' ' + word).trim().length <= maxChars) {
      current = (current + ' ' + word).trim();
    } else {
      if (current) lines.push(current);
      current = word.slice(0, maxChars);
    }
  }
  if (current) lines.push(current);
  return lines;
}

function toRecord(row: typeof wholesaleInvoices.$inferSelect): ProformaInvoiceRecord {
  return {
    id: row.id,
    invoiceNumber: row.invoiceNumber,
    resumeToken: row.resumeToken,
    status: row.status,
    buyerName: row.buyerName,
    buyerCompany: row.buyerCompany,
    buyerEmail: row.buyerEmail,
    buyerPhone: row.buyerPhone,
    buyerNotes: row.buyerNotes,
    copyToStore: row.copyToStore,
    totalUnits: row.totalUnits,
    retailSubtotalGbp: Number(row.retailSubtotalGbp),
    tierSavingsGbp: Number(row.tierSavingsGbp),
    subtotalGbp: Number(row.subtotalGbp),
    shippingLabel: row.shippingLabel,
    grandTotalGbp: Number(row.grandTotalGbp),
    currency: row.currency,
    items: Array.isArray(row.items) ? row.items : [],
    expiresAt: row.expiresAt.toISOString(),
    createdAt: row.createdAt.toISOString(),
  };
}

/**
 * Recomputes all prices strictly on the server from Neon PostgreSQL.
 * Ignores any client-supplied prices and enforces MOQ & mix-and-match whole-cart tiering.
 */
export async function createServerProformaInvoice(input: {
  selections: InvoiceSelectionInput[];
  buyerName?: string;
  buyerCompany?: string;
  buyerEmail?: string;
  buyerPhone?: string;
  buyerNotes?: string;
  copyToStore?: boolean;
  status?: 'GENERATED' | 'EMAILED';
}): Promise<ProformaInvoiceRecord> {
  const db = assertDb();

  const validSelections = input.selections
    .map((s) => ({
      productId: String(s.productId || '').trim(),
      variantId: s.variantId ? String(s.variantId).trim() : undefined,
      quantity: Math.min(WHOLESALE_CONFIG.maxLineQty, Math.max(0, Math.floor(Number(s.quantity || 0)))),
    }))
    .filter((s) => s.productId.length > 0 && s.quantity > 0);

  if (validSelections.length === 0) {
    throw new Error('Select at least one product with a quantity above zero.');
  }

  const productIds = Array.from(new Set(validSelections.map((s) => s.productId)));

  const [productRows, variantRows, categoryRows] = await Promise.all([
    db
      .select()
      .from(products)
      .where(
        and(
          inArray(products.id, productIds),
          eq(products.workflowState, 'PUBLISHED'),
          eq(products.archived, false)
        )
      ),
    db
      .select()
      .from(productVariants)
      .where(and(inArray(productVariants.productId, productIds), eq(productVariants.active, true))),
    db.select({ id: productCategories.id, name: productCategories.name }).from(productCategories),
  ]);

  const productMap = new Map(productRows.map((p) => [p.id, p]));
  const categoryMap = new Map(categoryRows.map((c) => [c.id, c.name]));
  const variantsByProduct = new Map<string, Array<typeof productVariants.$inferSelect>>();
  for (const v of variantRows) {
    const arr = variantsByProduct.get(v.productId) ?? [];
    arr.push(v);
    variantsByProduct.set(v.productId, arr);
  }

  // Merge duplicates and compute whole-cart unit count
  const resolvedRaw: Array<{
    product: typeof products.$inferSelect;
    variant: typeof productVariants.$inferSelect;
    quantity: number;
  }> = [];

  for (const sel of validSelections) {
    const product = productMap.get(sel.productId);
    if (!product || product.enquiryOnly) continue;
    const pVariants = variantsByProduct.get(product.id) ?? [];
    const variant =
      (sel.variantId ? pVariants.find((v) => v.id === sel.variantId) : undefined) ?? pVariants[0];
    if (!variant) continue;
    resolvedRaw.push({ product, variant, quantity: sel.quantity });
  }

  if (resolvedRaw.length === 0) {
    throw new Error('No eligible published products found in selection.');
  }

  const totalUnits = resolvedRaw.reduce((sum, r) => sum + r.quantity, 0);
  if (totalUnits < WHOLESALE_CONFIG.moq) {
    throw new Error(
      `Minimum wholesale quantity is ${WHOLESALE_CONFIG.moq} total units (mix & match allowed).`
    );
  }

  const effectiveTierQty =
    WHOLESALE_CONFIG.tierCountingMode === 'wholeCart' ? totalUnits : undefined;

  let retailSubtotalGbp = 0;
  let subtotalGbp = 0;
  let tierSavingsGbp = 0;

  const lineItems: WholesaleInvoiceLineItem[] = [];
  for (const entry of resolvedRaw) {
    const basePrice =
      Number(entry.variant.priceGbp ?? entry.product.priceGbp ?? 0);
    const salePrice =
      entry.variant.salePriceGbp !== null
        ? Number(entry.variant.salePriceGbp)
        : entry.product.salePriceGbp !== null
          ? Number(entry.product.salePriceGbp)
          : null;
    if (!Number.isFinite(basePrice) || basePrice <= 0) continue;

    const calc = getLineTotalGbp(basePrice, salePrice, entry.quantity, effectiveTierQty);
    retailSubtotalGbp += calc.regularLineTotalGbp;
    subtotalGbp += calc.lineTotalGbp;
    tierSavingsGbp += calc.savingsGbp;

    lineItems.push({
      productId: entry.product.id,
      slug: entry.product.slug,
      sku: entry.variant.sku || entry.product.sku,
      name: entry.product.name,
      category: categoryMap.get(entry.product.categoryId) ?? 'Catalogue',
      variantId: entry.variant.id,
      variantLabel: entry.variant.label || 'Standard',
      optionName: entry.variant.optionName || 'Size',
      optionValue: entry.variant.optionValue || entry.variant.label || 'Standard',
      quantity: calc.quantity,
      retailUnitPriceGbp: calc.regularUnitPriceGbp,
      unitPriceGbp: calc.unitPriceGbp,
      discountPercent: calc.discountPercent,
      tierLabel: calc.tierLabel,
      unitSavingsGbp: Math.round((calc.regularUnitPriceGbp - calc.unitPriceGbp) * 100) / 100,
      lineTotalGbp: calc.lineTotalGbp,
    });
  }

  retailSubtotalGbp = Math.round(retailSubtotalGbp * 100) / 100;
  subtotalGbp = Math.round(subtotalGbp * 100) / 100;
  tierSavingsGbp = Math.round(tierSavingsGbp * 100) / 100;

  const shippingLabel =
    subtotalGbp > 500 ? 'Free Tracked UK Priority (orders over £500)' : 'Calculated at checkout';
  const grandTotalGbp = subtotalGbp;

  const now = new Date();
  const ymd = now.toISOString().slice(0, 10).replace(/-/g, '');
  const randCode = crypto.randomBytes(2).toString('hex').toUpperCase();
  const invoiceNumber = `${WHOLESALE_CONFIG.invoicePrefix}-${ymd}-${randCode}`;
  const resumeToken = crypto.randomBytes(18).toString('base64url');
  const expiresAt = new Date(
    now.getTime() + WHOLESALE_CONFIG.invoiceValidityDays * 24 * 60 * 60 * 1000
  );

  const [created] = await db
    .insert(wholesaleInvoices)
    .values({
      invoiceNumber,
      resumeToken,
      status: input.status ?? 'GENERATED',
      buyerName: (input.buyerName ?? '').trim(),
      buyerCompany: (input.buyerCompany ?? '').trim(),
      buyerEmail: (input.buyerEmail ?? '').trim().toLowerCase(),
      buyerPhone: (input.buyerPhone ?? '').trim(),
      buyerNotes: (input.buyerNotes ?? '').trim(),
      copyToStore: Boolean(input.copyToStore),
      totalUnits,
      retailSubtotalGbp: retailSubtotalGbp.toFixed(2),
      tierSavingsGbp: tierSavingsGbp.toFixed(2),
      subtotalGbp: subtotalGbp.toFixed(2),
      shippingLabel,
      grandTotalGbp: grandTotalGbp.toFixed(2),
      currency: 'GBP',
      items: lineItems,
      expiresAt,
    })
    .returning();

  return toRecord(created);
}

/**
 * Generates a clean, multi-page A4 Proforma Invoice PDF using pdf-lib.
 * Lists ONLY the selected products with SKU, variant/size, quantity, tier, and totals.
 */
export async function buildProformaInvoicePdf(record: ProformaInvoiceRecord): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(`Proforma Invoice ${record.invoiceNumber} - Shroom Bros UK`);
  pdfDoc.setAuthor('Shroom Bros UK (shroombros.uk)');
  pdfDoc.setSubject('Wholesale Proforma Invoice');

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const PAGE_W = 595.28; // A4 width in pt
  const PAGE_H = 841.89; // A4 height in pt
  const MARGIN = 42;
  const PRIMARY = rgb(0.784, 0.071, 0.518); // #c81284
  const INK = rgb(0.098, 0.098, 0.098);
  const MUTED = rgb(0.36, 0.38, 0.41);
  const BORDER = rgb(0.88, 0.88, 0.9);
  const SURFACE = rgb(0.973, 0.969, 0.98);
  const EMERALD = rgb(0.016, 0.471, 0.341);

  const issueDateStr = new Date(record.createdAt).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const validUntilStr = new Date(record.expiresAt).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const resumeUrl = `https://shroombros.uk/wholesale?invoice=${record.resumeToken}`;

  const addTableHeader = (page: ReturnType<typeof pdfDoc.addPage>, y: number): number => {
    page.drawRectangle({
      x: MARGIN,
      y: y - 18,
      width: PAGE_W - MARGIN * 2,
      height: 22,
      color: SURFACE,
      borderColor: BORDER,
      borderWidth: 0.75,
    });
    const cols = [
      { label: '#', x: MARGIN + 6 },
      { label: 'PRODUCT / SKU / SIZE', x: MARGIN + 26 },
      { label: 'QTY', x: 325 },
      { label: 'TIER UNIT', x: 368 },
      { label: 'SAVINGS', x: 432 },
      { label: 'LINE TOTAL', x: 492 },
    ];
    for (const col of cols) {
      page.drawText(col.label, {
        x: col.x,
        y: y - 11,
        size: 7.5,
        font: fontBold,
        color: MUTED,
      });
    }
    return y - 28;
  };

  let page = pdfDoc.addPage([PAGE_W, PAGE_H]);
  let y = PAGE_H - MARGIN;

  // Top magenta brand accent bar
  page.drawRectangle({
    x: 0,
    y: PAGE_H - 6,
    width: PAGE_W,
    height: 6,
    color: PRIMARY,
  });

  // Seller Header
  page.drawText('SHROOM BROS UK', {
    x: MARGIN,
    y: y - 14,
    size: 18,
    font: fontBold,
    color: PRIMARY,
  });
  page.drawText('https://shroombros.uk  |  support@shroombros.uk  |  United Kingdom', {
    x: MARGIN,
    y: y - 28,
    size: 8.5,
    font: fontRegular,
    color: MUTED,
  });

  // Document Title Right
  page.drawText('PROFORMA INVOICE', {
    x: PAGE_W - MARGIN - 165,
    y: y - 14,
    size: 14,
    font: fontBold,
    color: INK,
  });
  page.drawText(sanitizePdfText(`Invoice No: ${record.invoiceNumber}`), {
    x: PAGE_W - MARGIN - 165,
    y: y - 28,
    size: 8.5,
    font: fontBold,
    color: INK,
  });
  page.drawText(sanitizePdfText(`Issued: ${issueDateStr}  |  Valid until: ${validUntilStr}`), {
    x: PAGE_W - MARGIN - 165,
    y: y - 40,
    size: 8,
    font: fontRegular,
    color: MUTED,
  });

  y -= 58;
  page.drawLine({
    start: { x: MARGIN, y },
    end: { x: PAGE_W - MARGIN, y },
    thickness: 0.75,
    color: BORDER,
  });
  y -= 18;

  // Buyer & Summary Strip
  if (record.buyerName || record.buyerEmail || record.buyerCompany) {
    page.drawText('PREPARED FOR:', { x: MARGIN, y, size: 7.5, font: fontBold, color: PRIMARY });
    const buyerLine = [record.buyerName, record.buyerCompany, record.buyerEmail, record.buyerPhone]
      .filter(Boolean)
      .join('  |  ');
    page.drawText(sanitizePdfText(buyerLine).slice(0, 95), {
      x: MARGIN,
      y: y - 13,
      size: 9,
      font: fontRegular,
      color: INK,
    });
    y -= 30;
  }

  // Table Header
  y = addTableHeader(page, y);

  // Line Items
  for (let i = 0; i < record.items.length; i++) {
    const item = record.items[i];
    const nameLines = wrapText(item.name, 44);
    const metaLine = sanitizePdfText(
      `SKU: ${item.sku} | ${item.optionName}: ${item.variantLabel} | ${item.category}`
    ).slice(0, 56);
    const rowHeight = Math.max(26, nameLines.length * 11 + 14);

    if (y - rowHeight < 120) {
      page = pdfDoc.addPage([PAGE_W, PAGE_H]);
      y = PAGE_H - MARGIN;
      y = addTableHeader(page, y);
    }

    page.drawText(String(i + 1), {
      x: MARGIN + 6,
      y: y - 4,
      size: 8.5,
      font: fontRegular,
      color: MUTED,
    });

    nameLines.forEach((line, lineIdx) => {
      page.drawText(line, {
        x: MARGIN + 26,
        y: y - 4 - lineIdx * 11,
        size: 8.5,
        font: fontBold,
        color: INK,
      });
    });

    page.drawText(metaLine, {
      x: MARGIN + 26,
      y: y - 4 - nameLines.length * 11,
      size: 7.2,
      font: fontRegular,
      color: MUTED,
    });

    page.drawText(String(item.quantity), {
      x: 325,
      y: y - 4,
      size: 8.5,
      font: fontBold,
      color: INK,
    });

    page.drawText(sanitizePdfText(`£${item.unitPriceGbp.toFixed(2)}`), {
      x: 368,
      y: y - 4,
      size: 8.5,
      font: fontRegular,
      color: INK,
    });

    page.drawText(
      item.discountPercent > 0 ? `${item.discountPercent}% OFF` : 'Retail',
      {
        x: 432,
        y: y - 4,
        size: 8,
        font: fontBold,
        color: item.discountPercent > 0 ? EMERALD : MUTED,
      }
    );

    page.drawText(sanitizePdfText(`£${item.lineTotalGbp.toFixed(2)}`), {
      x: 492,
      y: y - 4,
      size: 8.5,
      font: fontBold,
      color: INK,
    });

    y -= rowHeight;
    page.drawLine({
      start: { x: MARGIN, y: y + 4 },
      end: { x: PAGE_W - MARGIN, y: y + 4 },
      thickness: 0.5,
      color: BORDER,
    });
  }

  // Totals Box
  if (y < 185) {
    page = pdfDoc.addPage([PAGE_W, PAGE_H]);
    y = PAGE_H - MARGIN - 20;
  }

  y -= 14;
  const boxX = 320;
  const boxW = PAGE_W - MARGIN - boxX;
  page.drawRectangle({
    x: boxX,
    y: y - 82,
    width: boxW,
    height: 92,
    color: SURFACE,
    borderColor: BORDER,
    borderWidth: 0.75,
  });

  const drawTotalRow = (label: string, val: string, rowY: number, bold = false, color = INK) => {
    page.drawText(label, {
      x: boxX + 10,
      y: rowY,
      size: bold ? 10 : 8.5,
      font: bold ? fontBold : fontRegular,
      color: bold ? INK : MUTED,
    });
    page.drawText(sanitizePdfText(val), {
      x: PAGE_W - MARGIN - 72,
      y: rowY,
      size: bold ? 10.5 : 8.5,
      font: fontBold,
      color,
    });
  };

  drawTotalRow(`Retail Subtotal (${record.totalUnits} units)`, `£${record.retailSubtotalGbp.toFixed(2)}`, y - 8);
  drawTotalRow(
    'Wholesale Tier Savings',
    record.tierSavingsGbp > 0 ? `-£${record.tierSavingsGbp.toFixed(2)}` : '£0.00',
    y - 25,
    false,
    EMERALD
  );
  drawTotalRow(
    'Shipping',
    record.grandTotalGbp > 500 ? 'Free UK' : 'At checkout',
    y - 42
  );
  page.drawLine({
    start: { x: boxX + 10, y: y - 54 },
    end: { x: PAGE_W - MARGIN - 10, y: y - 54 },
    thickness: 0.75,
    color: BORDER,
  });
  drawTotalRow('Estimated Total (GBP)', `£${record.grandTotalGbp.toFixed(2)}`, y - 70, true, PRIMARY);

  // Terms & Resume Link on left
  page.drawText('TERMS & RESUME YOUR ORDER', {
    x: MARGIN,
    y: y - 8,
    size: 8,
    font: fontBold,
    color: PRIMARY,
  });
  const termLines = [
    'This is a Proforma Invoice (quote only, not a receipt).',
    `Valid until ${validUntilStr}; stock subject to availability.`,
    'Pay via UK Bank Transfer or Crypto (extra 5% OFF).',
    'Resume this exact selection online:',
    resumeUrl,
  ];
  termLines.forEach((line, idx) => {
    page.drawText(sanitizePdfText(line).slice(0, 56), {
      x: MARGIN,
      y: y - 22 - idx * 11,
      size: idx === 4 ? 7 : 7.5,
      font: idx === 4 ? fontBold : fontRegular,
      color: idx === 4 ? PRIMARY : MUTED,
    });
  });

  // Page numbers & footer on every page
  const pages = pdfDoc.getPages();
  pages.forEach((p, idx) => {
    p.drawText(
      `Shroom Bros UK (shroombros.uk)  |  Support: support@shroombros.uk  |  Page ${idx + 1} of ${pages.length}`,
      {
        x: MARGIN,
        y: 22,
        size: 7.5,
        font: fontRegular,
        color: MUTED,
      }
    );
  });

  return pdfDoc.save();
}

/**
 * Restores a wholesale selection by resume token without exposing buyer PII.
 */
export async function findProformaInvoiceByResumeToken(token: string): Promise<{
  invoiceNumber: string;
  expired: boolean;
  validUntil: string;
  items: Array<{ productId: string; variantId: string; quantity: number }>;
} | null> {
  const db = assertDb();
  const clean = token.trim();
  if (clean.length < 10 || clean.length > 80) return null;

  const [row] = await db
    .select({
      invoiceNumber: wholesaleInvoices.invoiceNumber,
      expiresAt: wholesaleInvoices.expiresAt,
      items: wholesaleInvoices.items,
    })
    .from(wholesaleInvoices)
    .where(eq(wholesaleInvoices.resumeToken, clean))
    .limit(1);

  if (!row) return null;
  const expired = row.expiresAt.getTime() < Date.now();
  return {
    invoiceNumber: row.invoiceNumber,
    expired,
    validUntil: row.expiresAt.toISOString(),
    items: (Array.isArray(row.items) ? row.items : []).map((i) => ({
      productId: i.productId,
      variantId: i.variantId,
      quantity: i.quantity,
    })),
  };
}

export async function listAdminWholesaleInvoices(): Promise<ProformaInvoiceRecord[]> {
  const db = assertDb();
  const rows = await db
    .select()
    .from(wholesaleInvoices)
    .orderBy(desc(wholesaleInvoices.createdAt))
    .limit(100);
  return rows.map(toRecord);
}
