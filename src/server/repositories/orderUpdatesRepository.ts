import crypto from 'crypto';
import * as React from 'react';
import { render } from '@react-email/render';
import { and, desc, eq, gte, sql } from 'drizzle-orm';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { getDb, isDatabaseConfigured } from '../../db/client.ts';
import {
  emailOutbox,
  governanceAuditLog,
  orders,
  orderUpdates,
  type OrderUpdateAttachmentMeta,
} from '../../db/schema.ts';
import { getEmailConfigStatus, getResendClient } from '../email/resendClient.ts';
import {
  OrderManualUpdateEmail,
  type OrderManualUpdateEmailProps,
  type OrderUpdateType,
} from '../email/templates/OrderManualUpdateEmail.tsx';
import type { AdminActor } from './adminRepository.ts';
import { updateAdminOrder, VALID_ORDER_STATUSES, type OrderStatus } from './ordersRepository.ts';

export const CARRIER_CONFIGS = [
  { id: 'royal-mail', name: 'Royal Mail', urlTemplate: 'https://www.royalmail.com/track-your-item#/tracking-results/{tracking}' },
  { id: 'dpd-uk', name: 'DPD UK', urlTemplate: 'https://track.dpd.co.uk/parcels/{tracking}' },
  { id: 'dhl', name: 'DHL Express', urlTemplate: 'https://www.dhl.com/gb-en/home/tracking.html?tracking-id={tracking}' },
  { id: 'evri', name: 'Evri', urlTemplate: 'https://www.evri.com/track-a-parcel/{tracking}' },
  { id: 'ups', name: 'UPS', urlTemplate: 'https://www.ups.com/track?tracknum={tracking}' },
  { id: 'other', name: 'Other Carrier', urlTemplate: '' },
] as const;

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB per file
const MAX_TOTAL_BYTES = 10 * 1024 * 1024; // 10 MB total
const PER_ORDER_HOURLY_LIMIT = 10;
const PER_ADMIN_HOURLY_LIMIT = 60;
const PREVIEW_TTL_MS = 15 * 60 * 1000;

export interface RawAttachmentInput {
  name: string;
  contentType: string;
  base64: string;
}

export interface OrderUpdateDraftInput {
  type: OrderUpdateType;
  subtype: string;
  subject?: string;
  note?: string;
  linkedStatusChange?: OrderStatus | null;
  copyToAdmin?: boolean;
  attachOrderReceiptPdf?: boolean;
  attachments?: RawAttachmentInput[];
  structuredFields: Record<string, unknown>;
}

interface StoredPreviewRecord {
  previewId: string;
  orderId: string;
  orderReference: string;
  adminUserId: string;
  adminEmail: string;
  recipient: string;
  type: OrderUpdateType;
  subtype: string;
  subject: string;
  note: string;
  structuredFields: Record<string, unknown>;
  linkedStatusChange: OrderStatus | null;
  copyToAdmin: boolean;
  renderedHtml: string;
  renderedText: string;
  renderedHtmlHash: string;
  attachmentsMeta: OrderUpdateAttachmentMeta[];
  attachmentPayloads: Array<{ filename: string; content: Buffer; contentType: string }>;
  warnings: string[];
  expiresAt: number;
}

const previewStore = new Map<string, StoredPreviewRecord>();

function assertDb() {
  const db = getDb();
  if (!db || !isDatabaseConfigured()) {
    throw new Error('DATABASE_NOT_CONFIGURED');
  }
  return db;
}

/**
 * Strict server-side HTML allowlist sanitizer for custom message rich-text body.
 * Permits only <p>, <br>, <strong>, <b>, <em>, <i>, <ul>, <ol>, <li>, and safe HTTPS <a href="...">.
 */
export function sanitizeCustomMessageHtml(input: string): string {
  let clean = input
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
    .replace(/<form[\s\S]*?<\/form>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '');

  // Strip any tag not in allowlist
  clean = clean.replace(/<\/?([a-z0-9]+)([^>]*)>/gi, (full, tagName: string, attrs: string) => {
    const tag = tagName.toLowerCase();
    const isClose = full.startsWith('</');
    if (['p', 'br', 'strong', 'b', 'em', 'i', 'ul', 'ol', 'li'].includes(tag)) {
      return isClose ? `</${tag}>` : tag === 'br' ? '<br />' : `<${tag}>`;
    }
    if (tag === 'a') {
      if (isClose) return '</a>';
      const hrefMatch = attrs.match(/href\s*=\s*(?:"(https:\/\/[^"]+)"|'(https:\/\/[^']+)')/i);
      const safeHref = hrefMatch?.[1] || hrefMatch?.[2];
      if (!safeHref) return '';
      return `<a href="${safeHref.replace(/"/g, '&quot;')}" target="_blank" rel="noopener noreferrer">`;
    }
    return '';
  });

  // If plain text without <p> tags, convert newlines to paragraphs
  if (!/<p[\s>]/i.test(clean) && clean.trim().length > 0) {
    clean = clean
      .split(/\n{2,}/)
      .map((para) => `<p>${para.trim().replace(/\n/g, '<br />')}</p>`)
      .join('');
  }
  return clean.trim();
}

export function validateHttpsUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function validateAttachmentMagicBytes(
  buf: Buffer,
  filename: string
): { valid: boolean; detectedType: string; safeName: string; reason?: string } {
  const safeName = filename
    .replace(/[^a-zA-Z0-9._ -]/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120) || 'attachment';

  if (buf.length === 0) {
    return { valid: false, detectedType: '', safeName, reason: 'Empty file' };
  }
  if (buf.length > MAX_FILE_BYTES) {
    return { valid: false, detectedType: '', safeName, reason: 'Exceeds 5 MB file limit' };
  }
  // PDF: %PDF-
  if (buf.length >= 5 && buf.subarray(0, 5).toString('ascii') === '%PDF-') {
    return { valid: true, detectedType: 'application/pdf', safeName: safeName.endsWith('.pdf') ? safeName : `${safeName}.pdf` };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return { valid: true, detectedType: 'image/png', safeName: safeName.endsWith('.png') ? safeName : `${safeName}.png` };
  }
  // JPEG: FF D8 FF
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { valid: true, detectedType: 'image/jpeg', safeName: /\.(jpe?g)$/i.test(safeName) ? safeName : `${safeName}.jpg` };
  }
  return {
    valid: false,
    detectedType: '',
    safeName,
    reason: 'Unsupported file content (only verified PDF, PNG, and JPG files are allowed)',
  };
}

function sanitizePdfText(s: string): string {
  return s
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[^\x20-\x7E\xA3]/g, '');
}

async function generateOrderReceiptPdf(order: typeof orders.$inferSelect): Promise<Buffer> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595.28, 841.89]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  let y = 790;
  page.drawText('SHROOM BROS UK — ORDER RECEIPT', {
    x: 48,
    y,
    size: 16,
    font: bold,
    color: rgb(0.784, 0.071, 0.518),
  });
  y -= 24;
  page.drawText(sanitizePdfText(`Order Reference: ${order.orderReference}   |   Status: ${order.status}`), {
    x: 48,
    y,
    size: 10,
    font: bold,
    color: rgb(0.1, 0.1, 0.1),
  });
  y -= 16;
  page.drawText(sanitizePdfText(`Customer: ${order.customerName} (${order.customerEmail})`), {
    x: 48,
    y,
    size: 10,
    font,
  });
  y -= 14;
  page.drawText(
    sanitizePdfText(`Delivery: ${order.addressLine1}, ${order.city}, ${order.postcode}, ${order.country}`),
    { x: 48, y, size: 10, font }
  );
  y -= 28;
  page.drawText('Items:', { x: 48, y, size: 11, font: bold });
  y -= 16;

  const items = Array.isArray(order.items) ? order.items : [];
  for (const item of items) {
    const lineTotal = (Number(item.unitPriceGbp) * Number(item.quantity)).toFixed(2);
    page.drawText(
      sanitizePdfText(`${item.quantity}x ${item.name} (${item.variantLabel}) — £${lineTotal}`),
      { x: 48, y, size: 9.5, font }
    );
    y -= 14;
    if (y < 100) break;
  }

  y -= 14;
  page.drawText(sanitizePdfText(`Subtotal: £${Number(order.subtotalGbp).toFixed(2)}`), { x: 48, y, size: 10, font });
  y -= 14;
  page.drawText(sanitizePdfText(`Shipping (${order.shippingLabel}): £${Number(order.shippingGbp).toFixed(2)}`), {
    x: 48,
    y,
    size: 10,
    font,
  });
  y -= 16;
  page.drawText(sanitizePdfText(`Grand Total (GBP): £${Number(order.totalGbp).toFixed(2)}`), {
    x: 48,
    y,
    size: 12,
    font: bold,
    color: rgb(0.784, 0.071, 0.518),
  });

  const bytes = await doc.save();
  return Buffer.from(bytes);
}

function defaultSubjectFor(type: OrderUpdateType, orderReference: string): string {
  switch (type) {
    case 'payment':
      return `Payment details for your order ${orderReference}`;
    case 'tracking':
      return `Your order ${orderReference} has shipped: tracking inside`;
    case 'request':
      return `Action needed: please confirm your details for order ${orderReference}`;
    default:
      return `An update on your order ${orderReference}`;
  }
}

export async function previewOrderUpdate(
  orderId: string,
  input: OrderUpdateDraftInput,
  actor: AdminActor
) {
  const db = assertDb();
  const [order] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
  if (!order) {
    throw new Error('ORDER_NOT_FOUND');
  }

  const note = String(input.note ?? '').trim().slice(0, 1000);
  const rawSubject = String(input.subject ?? '').trim();
  if (/[\r\n]/.test(rawSubject)) {
    throw new Error('Subject contains invalid header characters.');
  }
  const subject = (rawSubject || defaultSubjectFor(input.type, order.orderReference)).slice(0, 160);
  const fields = input.structuredFields ?? {};
  const warnings: string[] = [];

  // Business-rule warnings
  if (input.type === 'payment' && order.status === 'PAID' && input.subtype !== 'payment_received') {
    warnings.push('This order is already marked PAID. Double-check before sending payment instructions or reminders.');
  }
  if (input.type === 'tracking' && (order.status === 'CANCELLED' || order.status === 'PENDING_PAYMENT')) {
    warnings.push(`This order is currently ${order.status}. Confirm dispatch status before sending tracking details.`);
  }

  // Duplicate send check (same type in last 10 mins)
  const tenMinsAgo = new Date(Date.now() - 10 * 60 * 1000);
  const recentSameType = await db
    .select({ createdAt: orderUpdates.createdAt })
    .from(orderUpdates)
    .where(
      and(
        eq(orderUpdates.orderId, orderId),
        eq(orderUpdates.type, input.type),
        eq(orderUpdates.isTest, false),
        gte(orderUpdates.createdAt, tenMinsAgo)
      )
    )
    .orderBy(desc(orderUpdates.createdAt))
    .limit(1);
  if (recentSameType.length > 0) {
    warnings.push(
      `You already sent a ${input.type} update for this order at ${recentSameType[0].createdAt.toISOString().slice(11, 16)} UTC.`
    );
  }

  // Anti-fraud bank-details diff check
  if (input.type === 'payment') {
    const accountNumber = String(fields.accountNumber ?? '').trim();
    const accountName = String(fields.accountName ?? '').trim();
    if (accountNumber || accountName) {
      const [lastPayment] = await db
        .select({ structuredFields: orderUpdates.structuredFields })
        .from(orderUpdates)
        .where(and(eq(orderUpdates.type, 'payment'), eq(orderUpdates.isTest, false)))
        .orderBy(desc(orderUpdates.createdAt))
        .limit(1);
      if (lastPayment) {
        const prevNum = String((lastPayment.structuredFields as Record<string, unknown>)?.accountNumber ?? '').trim();
        const prevName = String((lastPayment.structuredFields as Record<string, unknown>)?.accountName ?? '').trim();
        if ((prevNum && accountNumber && prevNum !== accountNumber) || (prevName && accountName && prevName !== accountName)) {
          warnings.push('Details differ from your usual payment details previously sent for this store. Verify carefully before sending.');
        }
      }
    }
  }

  // Attachments validation (magic bytes + size caps + optional generated Receipt PDF)
  const attachmentsMeta: OrderUpdateAttachmentMeta[] = [];
  const attachmentPayloads: Array<{ filename: string; content: Buffer; contentType: string }> = [];
  let totalBytes = 0;

  if (input.attachOrderReceiptPdf) {
    const pdfBuf = await generateOrderReceiptPdf(order);
    const filename = `Shroom-Bros-UK-Receipt-${order.orderReference}.pdf`;
    totalBytes += pdfBuf.length;
    attachmentsMeta.push({ name: filename, contentType: 'application/pdf', sizeBytes: pdfBuf.length });
    attachmentPayloads.push({ filename, content: pdfBuf, contentType: 'application/pdf' });
  }

  for (const att of input.attachments ?? []) {
    const buf = Buffer.from(String(att.base64 ?? ''), 'base64');
    const check = validateAttachmentMagicBytes(buf, String(att.name ?? 'attachment'));
    if (!check.valid) {
      throw new Error(`Invalid attachment "${att.name}": ${check.reason}`);
    }
    totalBytes += buf.length;
    if (totalBytes > MAX_TOTAL_BYTES) {
      throw new Error('Total attachment size exceeds 10 MB limit.');
    }
    attachmentsMeta.push({ name: check.safeName, contentType: check.detectedType, sizeBytes: buf.length });
    attachmentPayloads.push({ filename: check.safeName, content: buf, contentType: check.detectedType });
  }

  // Tracking URL validation / auto-build
  let safeTrackingUrl: string | undefined;
  if (input.type === 'tracking') {
    const rawTrackingUrl = String(fields.trackingUrl ?? '').trim();
    if (rawTrackingUrl) {
      const validated = validateHttpsUrl(rawTrackingUrl);
      if (!validated) {
        throw new Error('Tracking URL must be a valid HTTPS link.');
      }
      safeTrackingUrl = validated;
    }
  }

  // Custom message CTA & rich-text sanitization
  let safeCustomBodyHtml: string | undefined;
  let safeCtaUrl: string | undefined;
  if (input.type === 'message') {
    safeCustomBodyHtml = sanitizeCustomMessageHtml(String(fields.bodyHtml ?? fields.body ?? ''));
    const rawCta = String(fields.ctaUrl ?? '').trim();
    if (rawCta) {
      const validated = validateHttpsUrl(rawCta);
      if (!validated) throw new Error('CTA URL must be a valid HTTPS link.');
      safeCtaUrl = validated;
    }
  }

  const linkedStatusChange: OrderStatus | null =
    input.linkedStatusChange && VALID_ORDER_STATUSES.has(input.linkedStatusChange)
      ? input.linkedStatusChange
      : null;

  const templateProps: OrderManualUpdateEmailProps = {
    type: input.type,
    subtype: input.subtype || input.type,
    orderReference: order.orderReference,
    orderDate: order.createdAt.toISOString().slice(0, 10),
    customerName: order.customerName,
    addressSummary: `${order.addressLine1}, ${order.city}, ${order.postcode}, ${order.country}`,
    items: Array.isArray(order.items) ? order.items : [],
    totalGbp: Number(order.totalGbp),
    subject,
    note,
    attachmentNames: attachmentsMeta.map((a) => a.name),
    paymentMethodLabel: String(fields.paymentMethodLabel ?? ''),
    bankName: String(fields.bankName ?? ''),
    accountName: String(fields.accountName ?? ''),
    accountNumber: String(fields.accountNumber ?? ''),
    sortCodeOrIban: String(fields.sortCodeOrIban ?? ''),
    paymentReference: String(fields.paymentReference ?? order.orderReference),
    paymentDueDate: String(fields.paymentDueDate ?? ''),
    paymentInstructions: String(fields.paymentInstructions ?? ''),
    carrier: String(fields.carrier ?? ''),
    trackingNumber: String(fields.trackingNumber ?? ''),
    trackingUrl: safeTrackingUrl,
    shippedDate: String(fields.shippedDate ?? ''),
    estimatedDelivery: String(fields.estimatedDelivery ?? ''),
    shippedItemSkus: Array.isArray(fields.shippedItemSkus)
      ? fields.shippedItemSkus.map(String)
      : undefined,
    delayReason: String(fields.delayReason ?? ''),
    customHeadline: String(fields.headline ?? ''),
    customBodyHtml: safeCustomBodyHtml,
    ctaLabel: String(fields.ctaLabel ?? ''),
    ctaUrl: safeCtaUrl,
    requestTopic: String(fields.requestTopic ?? ''),
    requestQuestion: String(fields.requestQuestion ?? ''),
    responseDeadline: String(fields.responseDeadline ?? ''),
  };

  const element = React.createElement(OrderManualUpdateEmail, templateProps);
  const [renderedHtml, renderedText] = await Promise.all([
    render(element),
    render(element, { plainText: true }),
  ]);
  const renderedHtmlHash = crypto.createHash('sha256').update(renderedHtml).digest('hex');
  const previewId = crypto.randomBytes(16).toString('hex');

  // Evict expired previews
  const now = Date.now();
  for (const [k, v] of previewStore.entries()) {
    if (v.expiresAt < now) previewStore.delete(k);
  }

  previewStore.set(previewId, {
    previewId,
    orderId: order.id,
    orderReference: order.orderReference,
    adminUserId: actor.uid,
    adminEmail: actor.email,
    recipient: order.customerEmail,
    type: input.type,
    subtype: input.subtype || input.type,
    subject,
    note,
    structuredFields: fields,
    linkedStatusChange,
    copyToAdmin: Boolean(input.copyToAdmin),
    renderedHtml,
    renderedText,
    renderedHtmlHash,
    attachmentsMeta,
    attachmentPayloads,
    warnings,
    expiresAt: now + PREVIEW_TTL_MS,
  });

  return {
    previewId,
    orderReference: order.orderReference,
    customerName: order.customerName,
    recipient: order.customerEmail,
    subject,
    html: renderedHtml,
    text: renderedText,
    renderedHtmlHash,
    attachments: attachmentsMeta,
    warnings,
    linkedStatusChange,
  };
}

export async function sendPreviewedOrderUpdate(
  orderId: string,
  params: {
    previewId: string;
    updateId: string;
    paymentDetailsChecked?: boolean;
    sendTestToMe?: boolean;
  },
  actor: AdminActor
) {
  const db = assertDb();
  const preview = previewStore.get(params.previewId);
  if (!preview || preview.expiresAt < Date.now()) {
    throw new Error('PREVIEW_EXPIRED: Preview expired or invalid. Please preview again before sending.');
  }
  if (preview.orderId !== orderId || preview.adminUserId !== actor.uid) {
    throw new Error('PREVIEW_MISMATCH: Preview does not match this order or admin user.');
  }
  if (preview.type === 'payment' && !params.sendTestToMe && !params.paymentDetailsChecked) {
    throw new Error('Please confirm you have checked the payment/account details before sending.');
  }

  // Idempotency check (for non-test customer sends)
  const effectiveUpdateId = params.sendTestToMe
    ? `test:${params.updateId}:${Date.now()}`
    : params.updateId;

  if (!params.sendTestToMe) {
    const [existing] = await db
      .select()
      .from(orderUpdates)
      .where(eq(orderUpdates.updateId, effectiveUpdateId))
      .limit(1);
    if (existing) {
      return {
        idempotentReplay: true,
        update: existing,
      };
    }
  }

  // Rate-limit checks (10/order/hr, 60/admin/hr)
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  const [[orderRate], [adminRate]] = await Promise.all([
    db
      .select({ cnt: sql<number>`count(*)::int` })
      .from(orderUpdates)
      .where(and(eq(orderUpdates.orderId, orderId), gte(orderUpdates.createdAt, oneHourAgo))),
    db
      .select({ cnt: sql<number>`count(*)::int` })
      .from(orderUpdates)
      .where(and(eq(orderUpdates.adminUserId, actor.uid), gte(orderUpdates.createdAt, oneHourAgo))),
  ]);
  if ((orderRate?.cnt ?? 0) >= PER_ORDER_HOURLY_LIMIT) {
    throw new Error(`Rate limit reached (${PER_ORDER_HOURLY_LIMIT} updates per order per hour).`);
  }
  if ((adminRate?.cnt ?? 0) >= PER_ADMIN_HOURLY_LIMIT) {
    throw new Error(`Rate limit reached (${PER_ADMIN_HOURLY_LIMIT} updates per admin per hour).`);
  }

  // Staging safety override
  const testRedirect = process.env.EMAIL_TEST_RECIPIENT?.trim();
  const actualRecipient = params.sendTestToMe
    ? actor.email
    : testRedirect && process.env.NODE_ENV !== 'production'
      ? testRedirect
      : preview.recipient;

  const actualSubject = params.sendTestToMe ? `[TEST] ${preview.subject}` : preview.subject;

  // Phase 5: Optional linked status change (suppresses automatic status email so ONLY 1 email is sent!)
  if (!params.sendTestToMe) {
    const orderPatch: Record<string, unknown> = {};
    if (preview.linkedStatusChange) {
      orderPatch.status = preview.linkedStatusChange;
    }
    if (preview.type === 'tracking') {
      const trk = String(preview.structuredFields.trackingNumber ?? '').trim();
      if (trk) orderPatch.trackingNumber = trk;
    }
    if (Object.keys(orderPatch).length > 0) {
      await updateAdminOrder(orderId, orderPatch, actor, { suppressStatusEmail: true });
    }
  }

  // Dispatch via Resend
  const config = getEmailConfigStatus();
  const resend = getResendClient();
  let status: 'SENT' | 'FAILED' | 'SKIPPED_UNCONFIGURED' = 'SKIPPED_UNCONFIGURED';
  let resendEmailId: string | null = null;
  let lastError: string | null = null;

  if (resend && config.canSend) {
    try {
      const response = await resend.emails.send({
        from: config.emailFrom,
        to: [actualRecipient],
        replyTo: config.supportEmail,
        subject: actualSubject,
        html: preview.renderedHtml,
        text: preview.renderedText,
        attachments: preview.attachmentPayloads.map((a) => ({
          filename: a.filename,
          content: a.content,
        })),
      });
      if (response.error) {
        status = 'FAILED';
        lastError = response.error.message;
      } else {
        status = 'SENT';
        resendEmailId = response.data?.id ?? null;
      }

      // Optional separate "[Copy]" email to logged-in admin (NEVER CC/BCC on customer email)
      if (!params.sendTestToMe && preview.copyToAdmin && status === 'SENT') {
        await resend.emails
          .send({
            from: config.emailFrom,
            to: [actor.email],
            subject: `[Copy] ${preview.subject}`,
            html: preview.renderedHtml,
            text: preview.renderedText,
          })
          .catch(() => {});
      }
    } catch (err) {
      status = 'FAILED';
      lastError = err instanceof Error ? err.message : 'Resend send failed';
    }
  } else {
    status = 'SKIPPED_UNCONFIGURED';
    lastError = 'Resend is not configured (set RESEND_API_KEY and RESEND_VERIFIED_DOMAIN=true).';
  }

  // Record immutable order_updates row
  const [saved] = await db
    .insert(orderUpdates)
    .values({
      updateId: effectiveUpdateId,
      orderId,
      orderReference: preview.orderReference,
      adminUserId: actor.uid,
      adminEmail: actor.email,
      type: preview.type,
      subtype: preview.subtype,
      structuredFields: preview.structuredFields,
      note: preview.note,
      subject: actualSubject,
      recipient: actualRecipient,
      attachments: preview.attachmentsMeta,
      linkedStatusChange: params.sendTestToMe ? null : preview.linkedStatusChange,
      copyToAdmin: params.sendTestToMe ? false : preview.copyToAdmin,
      isTest: Boolean(params.sendTestToMe),
      renderedHtmlHash: preview.renderedHtmlHash,
      renderedHtml: preview.renderedHtml,
      status,
      resendEmailId,
      lastError,
    })
    .returning();

  // Mirror into shared email_outbox + governance_audit_log
  await db.insert(emailOutbox).values({
    eventId: `order-manual-update:${effectiveUpdateId}`,
    recipient: actualRecipient,
    sender: config.emailFrom,
    subject: actualSubject,
    templateId: `order-manual-update:${preview.type}`,
    payload: { orderReference: preview.orderReference, type: preview.type, subtype: preview.subtype },
    deliveryStatus: status,
    resendMessageId: resendEmailId,
    failureReason: lastError,
    lastAttemptAt: new Date(),
  });

  await db.insert(governanceAuditLog).values({
    entityType: 'ORDER_UPDATE_EMAIL',
    entityLabel: preview.orderReference,
    actorUserId: actor.uid,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: params.sendTestToMe ? 'ORDER_EMAIL_TEST_SENT' : 'ORDER_EMAIL_SENT',
    reason: `Sent ${preview.type} (${preview.subtype}) email to ${actualRecipient} · status=${status}${
      preview.linkedStatusChange && !params.sendTestToMe ? ` · linkedStatus=${preview.linkedStatusChange}` : ''
    }`,
  });

  if (!params.sendTestToMe) {
    previewStore.delete(params.previewId);
  }

  return {
    idempotentReplay: false,
    update: saved,
  };
}

export async function listOrderCommunications(orderId: string) {
  const db = assertDb();
  const [order] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
  if (!order) return null;

  const manual = await db
    .select()
    .from(orderUpdates)
    .where(eq(orderUpdates.orderId, orderId))
    .orderBy(desc(orderUpdates.createdAt))
    .limit(50);

  const autoOutbox = await db
    .select()
    .from(emailOutbox)
    .where(sql`${emailOutbox.eventId} LIKE ${`%${order.orderReference}%`}`)
    .orderBy(desc(emailOutbox.createdAt))
    .limit(30);

  return {
    orderReference: order.orderReference,
    manualUpdates: manual.map((m) => ({
      id: m.id,
      updateId: m.updateId,
      type: m.type,
      subtype: m.subtype,
      subject: m.subject,
      recipient: m.recipient,
      adminEmail: m.adminEmail,
      note: m.note,
      attachments: m.attachments,
      linkedStatusChange: m.linkedStatusChange,
      copyToAdmin: m.copyToAdmin,
      isTest: m.isTest,
      status: m.status,
      resendEmailId: m.resendEmailId,
      lastError: m.lastError,
      renderedHtml: m.renderedHtml,
      createdAt: m.createdAt.toISOString(),
    })),
    automaticEmails: autoOutbox
      .filter((e) => !e.eventId.startsWith('order-manual-update:'))
      .map((e) => ({
        id: e.id,
        eventId: e.eventId,
        templateId: e.templateId,
        subject: e.subject,
        recipient: e.recipient,
        deliveryStatus: e.deliveryStatus,
        failureReason: e.failureReason,
        createdAt: e.createdAt.toISOString(),
      })),
  };
}
