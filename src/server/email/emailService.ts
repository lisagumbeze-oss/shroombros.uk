import { render } from '@react-email/render';
import { eq, inArray } from 'drizzle-orm';
import * as React from 'react';
import { getDb } from '../../db/client.ts';
import { emailOutbox } from '../../db/schema.ts';
import { getEmailConfigStatus, getResendClient } from './resendClient.ts';
import {
  AdminAccountNotificationEmail,
  type AdminAccountNotificationEmailProps,
} from './templates/AdminAccountNotificationEmail.tsx';
import {
  AdminProductReviewEmail,
  type AdminProductReviewEmailProps,
} from './templates/AdminProductReviewEmail.tsx';
import {
  ContactCustomerAcknowledgementEmail,
  type ContactCustomerAcknowledgementProps,
} from './templates/ContactCustomerAcknowledgementEmail.tsx';
import {
  ContactSupportNotificationEmail,
  type ContactSupportNotificationProps,
} from './templates/ContactSupportNotificationEmail.tsx';
import {
  EmailVerificationEmail,
  type EmailVerificationProps,
} from './templates/EmailVerificationEmail.tsx';
import {
  NewsletterAdminNotificationEmail,
  type NewsletterAdminNotificationProps,
} from './templates/NewsletterAdminNotificationEmail.tsx';
import {
  NewsletterConfirmationEmail,
  type NewsletterConfirmationProps,
} from './templates/NewsletterConfirmationEmail.tsx';
import {
  OrderAdminNotificationEmail,
  type OrderAdminNotificationProps,
} from './templates/OrderAdminNotificationEmail.tsx';
import {
  OrderCustomerConfirmationEmail,
  type OrderCustomerConfirmationProps,
  type OrderEmailLineItem,
} from './templates/OrderCustomerConfirmationEmail.tsx';
import {
  OrderStatusUpdateEmail,
  type OrderStatusEmailCode,
  type OrderStatusUpdateEmailProps,
} from './templates/OrderStatusUpdateEmail.tsx';
import {
  PasswordResetEmail,
  type PasswordResetEmailProps,
} from './templates/PasswordResetEmail.tsx';
import {
  WholesaleProformaInvoiceEmail,
  type WholesaleProformaInvoiceEmailProps,
} from './templates/WholesaleProformaInvoiceEmail.tsx';

export type EmailDeliveryStatus = 'QUEUED' | 'SENT' | 'FAILED' | 'SKIPPED_UNCONFIGURED';

export type EmailTemplateId =
  | 'contact-support-notification'
  | 'contact-customer-acknowledgement'
  | 'order-customer-confirmation'
  | 'order-admin-notification'
  | 'order-status-update'
  | 'wholesale-proforma-invoice'
  | 'newsletter-confirmation'
  | 'newsletter-admin-notification'
  | 'password-reset'
  | 'email-verification'
  | 'admin-product-review'
  | 'admin-account-notification';

export interface ResendSendPayload {
  from: string;
  to: string | string[];
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  attachments?: Array<{ filename: string; content: Buffer }>;
}

export interface ResendSendOptions {
  idempotencyKey?: string;
}

export interface ResendSendResponse {
  data?: { id?: string } | null;
  error?: { message?: string; name?: string } | null;
}

export interface ResendSenderLike {
  emails: {
    send(payload: ResendSendPayload, options?: ResendSendOptions): Promise<ResendSendResponse>;
  };
}

export interface OutboxRecordSnapshot {
  eventId: string;
  recipient: string;
  sender: string;
  subject: string;
  templateId: EmailTemplateId;
  deliveryStatus: EmailDeliveryStatus;
  resendMessageId: string | null;
  retryCount: number;
  failureReason: string | null;
  payload: Record<string, unknown>;
  persistedToDatabase: boolean;
  lastAttemptAt: string | null;
}

export interface DispatchEmailResult {
  eventId: string;
  deliveryStatus: EmailDeliveryStatus;
  resendMessageId: string | null;
  deduplicated: boolean;
  persistedToDatabase: boolean;
  failureReason: string | null;
}

export interface EmailSendTransportOptions {
  senderOverride?: ResendSenderLike;
  useMemoryOutboxForTest?: boolean;
}

// Used solely for isolated unit tests or local inspection when Neon DATABASE_URL is absent.
const memoryOutboxStore = new Map<string, OutboxRecordSnapshot>();

export function clearMemoryOutboxForTest(): void {
  memoryOutboxStore.clear();
}

export async function renderTemplateToHtmlAndText(
  templateId: EmailTemplateId,
  props: Record<string, unknown>
): Promise<{ html: string; text: string }> {
  let element: React.ReactElement;

  switch (templateId) {
    case 'contact-support-notification':
      element = React.createElement(
        ContactSupportNotificationEmail,
        props as unknown as ContactSupportNotificationProps
      );
      break;
    case 'contact-customer-acknowledgement':
      element = React.createElement(
        ContactCustomerAcknowledgementEmail,
        props as unknown as ContactCustomerAcknowledgementProps
      );
      break;
    case 'order-customer-confirmation':
      element = React.createElement(
        OrderCustomerConfirmationEmail,
        props as unknown as OrderCustomerConfirmationProps
      );
      break;
    case 'order-admin-notification':
      element = React.createElement(
        OrderAdminNotificationEmail,
        props as unknown as OrderAdminNotificationProps
      );
      break;
    case 'order-status-update':
      element = React.createElement(
        OrderStatusUpdateEmail,
        props as unknown as OrderStatusUpdateEmailProps
      );
      break;
    case 'wholesale-proforma-invoice':
      element = React.createElement(
        WholesaleProformaInvoiceEmail,
        props as unknown as WholesaleProformaInvoiceEmailProps
      );
      break;
    case 'newsletter-confirmation':
      element = React.createElement(
        NewsletterConfirmationEmail,
        props as unknown as NewsletterConfirmationProps
      );
      break;
    case 'newsletter-admin-notification':
      element = React.createElement(
        NewsletterAdminNotificationEmail,
        props as unknown as NewsletterAdminNotificationProps
      );
      break;
    case 'password-reset':
      element = React.createElement(
        PasswordResetEmail,
        props as unknown as PasswordResetEmailProps
      );
      break;
    case 'email-verification':
      element = React.createElement(
        EmailVerificationEmail,
        props as unknown as EmailVerificationProps
      );
      break;
    case 'admin-product-review':
      element = React.createElement(
        AdminProductReviewEmail,
        props as unknown as AdminProductReviewEmailProps
      );
      break;
    case 'admin-account-notification':
      element = React.createElement(
        AdminAccountNotificationEmail,
        props as unknown as AdminAccountNotificationEmailProps
      );
      break;
  }

  const [html, text] = await Promise.all([
    render(element),
    render(element, { plainText: true }),
  ]);

  return { html, text };
}

async function findOutboxByEventId(
  eventId: string,
  useMemoryOnly: boolean
): Promise<OutboxRecordSnapshot | null> {
  const db = useMemoryOnly ? null : getDb();
  if (!db) {
    return memoryOutboxStore.get(eventId) ?? null;
  }

  const rows = await db
    .select()
    .from(emailOutbox)
    .where(eq(emailOutbox.eventId, eventId))
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  return {
    eventId: row.eventId,
    recipient: row.recipient,
    sender: row.sender,
    subject: row.subject,
    templateId: row.templateId as EmailTemplateId,
    deliveryStatus: row.deliveryStatus as EmailDeliveryStatus,
    resendMessageId: row.resendMessageId ?? null,
    retryCount: row.retryCount,
    failureReason: row.failureReason ?? null,
    payload: row.payload,
    persistedToDatabase: true,
    lastAttemptAt: row.lastAttemptAt ? row.lastAttemptAt.toISOString() : null,
  };
}

async function upsertOutboxRecord(
  record: Omit<OutboxRecordSnapshot, 'persistedToDatabase' | 'lastAttemptAt'> & {
    lastAttemptAt: Date | null;
  },
  useMemoryOnly: boolean
): Promise<boolean> {
  const db = useMemoryOnly ? null : getDb();
  if (!db) {
    memoryOutboxStore.set(record.eventId, {
      ...record,
      persistedToDatabase: false,
      lastAttemptAt: record.lastAttemptAt ? record.lastAttemptAt.toISOString() : null,
    });
    return false;
  }

  await db
    .insert(emailOutbox)
    .values({
      eventId: record.eventId,
      recipient: record.recipient,
      sender: record.sender,
      subject: record.subject,
      templateId: record.templateId,
      deliveryStatus: record.deliveryStatus,
      resendMessageId: record.resendMessageId,
      retryCount: record.retryCount,
      failureReason: record.failureReason,
      payload: record.payload,
      lastAttemptAt: record.lastAttemptAt,
    })
    .onConflictDoUpdate({
      target: emailOutbox.eventId,
      set: {
        deliveryStatus: record.deliveryStatus,
        resendMessageId: record.resendMessageId,
        retryCount: record.retryCount,
        failureReason: record.failureReason,
        lastAttemptAt: record.lastAttemptAt,
      },
    });

  return true;
}

export async function dispatchTransactionalEmail(
  params: {
    eventId: string;
    recipient: string;
    subject: string;
    templateId: EmailTemplateId;
    templateProps: Record<string, unknown>;
    replyTo?: string;
    attachments?: Array<{ filename: string; content: Buffer }>;
  },
  transportOptions?: EmailSendTransportOptions
): Promise<DispatchEmailResult> {
  const useMemoryOnly = Boolean(transportOptions?.useMemoryOutboxForTest);
  const existing = await findOutboxByEventId(params.eventId, useMemoryOnly);

  if (existing && existing.deliveryStatus === 'SENT') {
    return {
      eventId: existing.eventId,
      deliveryStatus: 'SENT',
      resendMessageId: existing.resendMessageId,
      deduplicated: true,
      persistedToDatabase: existing.persistedToDatabase,
      failureReason: null,
    };
  }

  const config = getEmailConfigStatus();
  const senderAddress = config.emailFrom;
  const senderClient = transportOptions?.senderOverride ?? getResendClient();
  const priorRetries = existing?.retryCount ?? 0;

  let rendered: { html: string; text: string };
  try {
    rendered = await renderTemplateToHtmlAndText(params.templateId, params.templateProps);
  } catch (renderErr) {
    const reason =
      renderErr instanceof Error ? renderErr.message : 'Email template rendering failed.';
    const persisted = await upsertOutboxRecord(
      {
        eventId: params.eventId,
        recipient: params.recipient,
        sender: senderAddress,
        subject: params.subject,
        templateId: params.templateId,
        deliveryStatus: 'FAILED',
        resendMessageId: null,
        retryCount: priorRetries + 1,
        failureReason: reason,
        payload: params.templateProps,
        lastAttemptAt: new Date(),
      },
      useMemoryOnly
    );
    return {
      eventId: params.eventId,
      deliveryStatus: 'FAILED',
      resendMessageId: null,
      deduplicated: false,
      persistedToDatabase: persisted,
      failureReason: reason,
    };
  }

  // Record QUEUED before attempting external HTTP dispatch so transient failures never lose state
  let persisted = await upsertOutboxRecord(
    {
      eventId: params.eventId,
      recipient: params.recipient,
      sender: senderAddress,
      subject: params.subject,
      templateId: params.templateId,
      deliveryStatus: 'QUEUED',
      resendMessageId: existing?.resendMessageId ?? null,
      retryCount: priorRetries,
      failureReason: null,
      payload: params.templateProps,
      lastAttemptAt: new Date(),
    },
    useMemoryOnly
  );

  // If Resend is not configured or domain is unverified (and no test sender override was supplied),
  // explicitly record SKIPPED_UNCONFIGURED — never claim delivery succeeded.
  if (!senderClient) {
    const reason = config.reasonIfDisabled ?? 'Resend email transport is not configured.';
    persisted = await upsertOutboxRecord(
      {
        eventId: params.eventId,
        recipient: params.recipient,
        sender: senderAddress,
        subject: params.subject,
        templateId: params.templateId,
        deliveryStatus: 'SKIPPED_UNCONFIGURED',
        resendMessageId: null,
        retryCount: priorRetries,
        failureReason: reason,
        payload: params.templateProps,
        lastAttemptAt: new Date(),
      },
      useMemoryOnly
    );
    return {
      eventId: params.eventId,
      deliveryStatus: 'SKIPPED_UNCONFIGURED',
      resendMessageId: null,
      deduplicated: false,
      persistedToDatabase: persisted,
      failureReason: reason,
    };
  }

  try {
    const response = await senderClient.emails.send(
      {
        from: senderAddress,
        to: params.recipient,
        subject: params.subject,
        html: rendered.html,
        text: rendered.text,
        replyTo: params.replyTo,
        attachments: params.attachments,
      },
      { idempotencyKey: params.eventId }
    );

    if (response.error) {
      const failureReason = response.error.message || 'Resend API rejected delivery request.';
      persisted = await upsertOutboxRecord(
        {
          eventId: params.eventId,
          recipient: params.recipient,
          sender: senderAddress,
          subject: params.subject,
          templateId: params.templateId,
          deliveryStatus: 'FAILED',
          resendMessageId: null,
          retryCount: priorRetries + 1,
          failureReason,
          payload: params.templateProps,
          lastAttemptAt: new Date(),
        },
        useMemoryOnly
      );

      return {
        eventId: params.eventId,
        deliveryStatus: 'FAILED',
        resendMessageId: null,
        deduplicated: false,
        persistedToDatabase: persisted,
        failureReason,
      };
    }

    const messageId = response.data?.id ?? null;
    persisted = await upsertOutboxRecord(
      {
        eventId: params.eventId,
        recipient: params.recipient,
        sender: senderAddress,
        subject: params.subject,
        templateId: params.templateId,
        deliveryStatus: 'SENT',
        resendMessageId: messageId,
        retryCount: priorRetries,
        failureReason: null,
        payload: params.templateProps,
        lastAttemptAt: new Date(),
      },
      useMemoryOnly
    );

    return {
      eventId: params.eventId,
      deliveryStatus: 'SENT',
      resendMessageId: messageId,
      deduplicated: false,
      persistedToDatabase: persisted,
      failureReason: null,
    };
  } catch (err) {
    const failureReason =
      err instanceof Error ? err.message : 'Unexpected Resend transport error.';
    persisted = await upsertOutboxRecord(
      {
        eventId: params.eventId,
        recipient: params.recipient,
        sender: senderAddress,
        subject: params.subject,
        templateId: params.templateId,
        deliveryStatus: 'FAILED',
        resendMessageId: null,
        retryCount: priorRetries + 1,
        failureReason,
        payload: params.templateProps,
        lastAttemptAt: new Date(),
      },
      useMemoryOnly
    );

    return {
      eventId: params.eventId,
      deliveryStatus: 'FAILED',
      resendMessageId: null,
      deduplicated: false,
      persistedToDatabase: persisted,
      failureReason,
    };
  }
}

export async function retryFailedOutboxEmails(
  transportOptions?: EmailSendTransportOptions & { maxRetries?: number; eventId?: string }
): Promise<DispatchEmailResult[]> {
  const maxRetries = transportOptions?.maxRetries ?? 3;
  const targetEventId = transportOptions?.eventId?.trim();
  const useMemoryOnly = Boolean(transportOptions?.useMemoryOutboxForTest);
  const db = useMemoryOnly ? null : getDb();

  let candidates: OutboxRecordSnapshot[] = [];

  if (!db) {
    candidates = Array.from(memoryOutboxStore.values()).filter(
      (item) =>
        (item.deliveryStatus === 'FAILED' || item.deliveryStatus === 'QUEUED') &&
        item.retryCount < maxRetries &&
        (!targetEventId || item.eventId === targetEventId)
    );
  } else {
    const rows = await db
      .select()
      .from(emailOutbox)
      .where(inArray(emailOutbox.deliveryStatus, ['FAILED', 'QUEUED']));
    candidates = rows
      .filter(
        (row) =>
          row.retryCount < maxRetries && (!targetEventId || row.eventId === targetEventId)
      )
      .map((row) => ({
        eventId: row.eventId,
        recipient: row.recipient,
        sender: row.sender,
        subject: row.subject,
        templateId: row.templateId as EmailTemplateId,
        deliveryStatus: row.deliveryStatus as EmailDeliveryStatus,
        resendMessageId: row.resendMessageId ?? null,
        retryCount: row.retryCount,
        failureReason: row.failureReason ?? null,
        payload: row.payload,
        persistedToDatabase: true,
        lastAttemptAt: row.lastAttemptAt ? row.lastAttemptAt.toISOString() : null,
      }));
  }

  const results: DispatchEmailResult[] = [];
  for (const candidate of candidates) {
    const outcome = await dispatchTransactionalEmail(
      {
        eventId: candidate.eventId,
        recipient: candidate.recipient,
        subject: candidate.subject,
        templateId: candidate.templateId,
        templateProps: candidate.payload,
      },
      transportOptions
    );
    results.push(outcome);
  }
  return results;
}

export async function listOutboxRecords(options?: {
  useMemoryOutboxForTest?: boolean;
  limit?: number;
}): Promise<OutboxRecordSnapshot[]> {
  const limit = Math.min(Math.max(options?.limit ?? 50, 1), 200);
  const useMemoryOnly = Boolean(options?.useMemoryOutboxForTest);
  const db = useMemoryOnly ? null : getDb();

  if (!db) {
    return Array.from(memoryOutboxStore.values()).slice(0, limit);
  }

  const rows = await db.select().from(emailOutbox).limit(limit);
  return rows.map((row) => ({
    eventId: row.eventId,
    recipient: row.recipient,
    sender: row.sender,
    subject: row.subject,
    templateId: row.templateId as EmailTemplateId,
    deliveryStatus: row.deliveryStatus as EmailDeliveryStatus,
    resendMessageId: row.resendMessageId ?? null,
    retryCount: row.retryCount,
    failureReason: row.failureReason ?? null,
    payload: row.payload,
    persistedToDatabase: true,
    lastAttemptAt: row.lastAttemptAt ? row.lastAttemptAt.toISOString() : null,
  }));
}

// --- High-Level Domain Email Helpers ---

export async function sendContactFormEmails(
  params: {
    referenceCode: string;
    name: string;
    email: string;
    topic: string;
    message: string;
  },
  transportOptions?: EmailSendTransportOptions
): Promise<{
  supportNotification: DispatchEmailResult;
  customerAcknowledgement: DispatchEmailResult;
}> {
  const { supportEmail } = getEmailConfigStatus();

  const [supportNotification, customerAcknowledgement] = await Promise.all([
    dispatchTransactionalEmail(
      {
        eventId: `contact-support:${params.referenceCode}`,
        recipient: supportEmail,
        subject: `[Shroom Bros UK Inquiry] ${params.topic} (${params.referenceCode})`,
        templateId: 'contact-support-notification',
        replyTo: params.email,
        templateProps: {
          referenceCode: params.referenceCode,
          senderName: params.name,
          senderEmail: params.email,
          topic: params.topic,
          message: params.message,
        },
      },
      transportOptions
    ),
    dispatchTransactionalEmail(
      {
        eventId: `contact-ack:${params.referenceCode}`,
        recipient: params.email,
        subject: `We received your Shroom Bros UK inquiry (${params.referenceCode})`,
        templateId: 'contact-customer-acknowledgement',
        replyTo: supportEmail,
        templateProps: {
          referenceCode: params.referenceCode,
          customerName: params.name,
          topic: params.topic,
          message: params.message,
          supportEmail,
        },
      },
      transportOptions
    ),
  ]);

  return { supportNotification, customerAcknowledgement };
}

export async function sendOrderEmails(
  params: {
    orderReference: string;
    orderCreatedAt?: string;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    addressLine1: string;
    city: string;
    postcode: string;
    country: string;
    shippingMethod: 'uk' | 'europe' | 'international';
    shippingLabel: string;
    shippingGbp: number;
    subtotalGbp: number;
    bulkSavingsGbp?: number;
    seasonalDiscountGbp?: number;
    seasonalPromoLabel?: string | null;
    cryptoDiscountGbp?: number;
    totalGbp: number;
    paymentMethod: 'bank_transfer' | 'crypto';
    items: OrderEmailLineItem[];
    customerNotes?: string;
    excludeFromSocialProof?: boolean;
  },
  transportOptions?: EmailSendTransportOptions
): Promise<{
  adminNotification: DispatchEmailResult;
  customerConfirmation: DispatchEmailResult;
}> {
  const { supportEmail } = getEmailConfigStatus();

  const [adminNotification, customerConfirmation] = await Promise.all([
    dispatchTransactionalEmail(
      {
        eventId: `order-admin:${params.orderReference}`,
        recipient: supportEmail,
        subject: `[New Order] ${params.orderReference} — £${params.totalGbp.toFixed(2)} (${params.customerName})`,
        templateId: 'order-admin-notification',
        replyTo: params.customerEmail,
        templateProps: {
          orderReference: params.orderReference,
          orderCreatedAt: params.orderCreatedAt ?? new Date().toISOString(),
          customerName: params.customerName,
          customerEmail: params.customerEmail,
          customerPhone: params.customerPhone,
          addressLine1: params.addressLine1,
          city: params.city,
          postcode: params.postcode,
          country: params.country,
          shippingMethod: params.shippingMethod,
          shippingLabel: params.shippingLabel,
          shippingGbp: params.shippingGbp,
          subtotalGbp: params.subtotalGbp,
          bulkSavingsGbp: params.bulkSavingsGbp ?? 0,
          seasonalDiscountGbp: params.seasonalDiscountGbp ?? 0,
          seasonalPromoLabel: params.seasonalPromoLabel ?? null,
          cryptoDiscountGbp: params.cryptoDiscountGbp ?? 0,
          totalGbp: params.totalGbp,
          paymentMethod: params.paymentMethod,
          items: params.items,
          customerNotes: params.customerNotes ?? '',
          excludeFromSocialProof: Boolean(params.excludeFromSocialProof),
        },
      },
      transportOptions
    ),
    dispatchTransactionalEmail(
      {
        eventId: `order-customer:${params.orderReference}`,
        recipient: params.customerEmail,
        subject: `Order Confirmation · ${params.orderReference} — Shroom Bros UK`,
        templateId: 'order-customer-confirmation',
        replyTo: supportEmail,
        templateProps: {
          orderReference: params.orderReference,
          customerName: params.customerName,
          customerEmail: params.customerEmail,
          addressLine1: params.addressLine1,
          city: params.city,
          postcode: params.postcode,
          country: params.country,
          shippingLabel: params.shippingLabel,
          shippingGbp: params.shippingGbp,
          subtotalGbp: params.subtotalGbp,
          cryptoDiscountGbp: params.cryptoDiscountGbp ?? 0,
          totalGbp: params.totalGbp,
          paymentMethod: params.paymentMethod,
          items: params.items,
          customerNotes: params.customerNotes ?? '',
          supportEmail,
        },
      },
      transportOptions
    ),
  ]);

  return { adminNotification, customerConfirmation };
}

const ORDER_STATUS_SUBJECT_LABELS: Record<OrderStatusEmailCode, string> = {
  PENDING_PAYMENT: 'Pending Payment',
  PAID: 'Payment Confirmed',
  PROCESSING: 'Processing & Packing',
  SHIPPED: 'Shipped / Dispatched',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
};

export async function sendOrderStatusUpdateEmail(
  params: {
    orderReference: string;
    customerName: string;
    customerEmail: string;
    previousStatus: OrderStatusEmailCode;
    newStatus: OrderStatusEmailCode;
    shippingLabel: string;
    trackingNumber?: string;
    addressSummary: string;
    totalGbp: number;
  },
  transportOptions?: EmailSendTransportOptions
): Promise<DispatchEmailResult> {
  const { supportEmail } = getEmailConfigStatus();
  const statusLabel = ORDER_STATUS_SUBJECT_LABELS[params.newStatus] ?? params.newStatus;

  return dispatchTransactionalEmail(
    {
      eventId: `order-status:${params.orderReference}:${params.newStatus}:${Date.now()}`,
      recipient: params.customerEmail,
      subject: `Order ${params.orderReference} Update: ${statusLabel} — Shroom Bros UK`,
      templateId: 'order-status-update',
      replyTo: supportEmail,
      templateProps: {
        orderReference: params.orderReference,
        customerName: params.customerName,
        previousStatus: params.previousStatus,
        newStatus: params.newStatus,
        shippingLabel: params.shippingLabel,
        trackingNumber: params.trackingNumber ?? '',
        addressSummary: params.addressSummary,
        totalGbp: params.totalGbp,
        supportEmail,
      },
    },
    transportOptions
  );
}

export async function sendWholesaleProformaInvoiceEmail(
  params: WholesaleProformaInvoiceEmailProps & {
    pdfBuffer?: Buffer;
    pdfFilename?: string;
    copyToStore?: boolean;
  },
  transportOptions?: EmailSendTransportOptions
): Promise<{
  buyerDispatch: DispatchEmailResult;
  adminDispatch?: DispatchEmailResult;
}> {
  const { supportEmail } = getEmailConfigStatus();
  const attachments =
    params.pdfBuffer && params.pdfFilename
      ? [{ filename: params.pdfFilename, content: params.pdfBuffer }]
      : undefined;

  const buyerDispatch = await dispatchTransactionalEmail(
    {
      eventId: `wholesale-invoice-buyer:${params.invoiceNumber}`,
      recipient: params.buyerEmail,
      subject: `Your proforma invoice ${params.invoiceNumber} from Shroom Bros UK`,
      templateId: 'wholesale-proforma-invoice',
      replyTo: supportEmail,
      attachments,
      templateProps: {
        ...params,
        pdfBuffer: undefined,
        audience: 'customer',
        supportEmail,
      },
    },
    transportOptions
  );

  let adminDispatch: DispatchEmailResult | undefined;
  if (params.copyToStore) {
    adminDispatch = await dispatchTransactionalEmail(
      {
        eventId: `wholesale-invoice-admin:${params.invoiceNumber}`,
        recipient: supportEmail,
        subject: `[Wholesale Invoice Lead] ${params.invoiceNumber} — £${params.grandTotalGbp.toFixed(2)}`,
        templateId: 'wholesale-proforma-invoice',
        replyTo: params.buyerEmail,
        attachments,
        templateProps: {
          ...params,
          pdfBuffer: undefined,
          audience: 'admin',
          supportEmail,
        },
      },
      transportOptions
    );
  }

  return { buyerDispatch, adminDispatch };
}

export async function sendNewsletterConfirmationEmail(
  params: {
    subscriberId: string;
    email: string;
    unsubscribeUrl: string;
    consentSource?: string;
  },
  transportOptions?: EmailSendTransportOptions
): Promise<DispatchEmailResult> {
  const { supportEmail } = getEmailConfigStatus();
  const [customerCopy] = await Promise.all([
    dispatchTransactionalEmail(
      {
        eventId: `newsletter-confirm:${params.subscriberId}`,
        recipient: params.email,
        subject: 'Shroom Bros UK — Newsletter Subscription Confirmed',
        templateId: 'newsletter-confirmation',
        replyTo: supportEmail,
        templateProps: {
          subscriberEmail: params.email,
          unsubscribeUrl: params.unsubscribeUrl,
          supportEmail,
        },
      },
      transportOptions
    ),
    dispatchTransactionalEmail(
      {
        eventId: `newsletter-admin:${params.subscriberId}`,
        recipient: supportEmail,
        subject: `[New Subscriber] ${params.email}`,
        templateId: 'newsletter-admin-notification',
        replyTo: params.email,
        templateProps: {
          subscriberEmail: params.email,
          consentSource: params.consentSource ?? 'storefront',
          subscribedAt: new Date().toISOString(),
        },
      },
      transportOptions
    ),
  ]);
  return customerCopy;
}

export async function sendPasswordResetEmail(
  params: {
    userId: string;
    email: string;
    recipientName: string;
    resetUrl: string;
    tokenSuffix: string;
  },
  transportOptions?: EmailSendTransportOptions
): Promise<DispatchEmailResult> {
  const { supportEmail } = getEmailConfigStatus();
  return dispatchTransactionalEmail(
    {
      eventId: `password-reset:${params.userId}:${params.tokenSuffix}`,
      recipient: params.email,
      subject: 'Reset your Shroom Bros UK password',
      templateId: 'password-reset',
      replyTo: supportEmail,
      templateProps: {
        recipientName: params.recipientName,
        resetUrl: params.resetUrl,
        supportEmail,
      },
    },
    transportOptions
  );
}

export async function sendEmailVerificationEmail(
  params: {
    userId: string;
    email: string;
    recipientName: string;
    verificationUrl: string;
    tokenSuffix: string;
  },
  transportOptions?: EmailSendTransportOptions
): Promise<DispatchEmailResult> {
  const { supportEmail } = getEmailConfigStatus();
  return dispatchTransactionalEmail(
    {
      eventId: `email-verify:${params.userId}:${params.tokenSuffix}`,
      recipient: params.email,
      subject: 'Verify your Shroom Bros UK email address',
      templateId: 'email-verification',
      replyTo: supportEmail,
      templateProps: {
        recipientName: params.recipientName,
        verificationUrl: params.verificationUrl,
        supportEmail,
      },
    },
    transportOptions
  );
}

export async function sendAdminProductReviewNotification(
  params: {
    auditEventId: string;
    productId: string;
    productName: string;
    sku: string;
    action: string;
    fromState: string;
    toState: string;
    actorRole: string;
    reason: string;
    recipientEmail?: string;
  },
  transportOptions?: EmailSendTransportOptions
): Promise<DispatchEmailResult> {
  const { supportEmail } = getEmailConfigStatus();
  return dispatchTransactionalEmail(
    {
      eventId: `admin-review:${params.auditEventId}`,
      recipient: params.recipientEmail ?? supportEmail,
      subject: `[Governance] ${params.sku} transitioned to ${params.toState}`,
      templateId: 'admin-product-review',
      templateProps: {
        productId: params.productId,
        productName: params.productName,
        sku: params.sku,
        action: params.action,
        fromState: params.fromState,
        toState: params.toState,
        actorRole: params.actorRole,
        reason: params.reason,
      },
    },
    transportOptions
  );
}

export async function sendAdminAccountNotification(
  params: {
    eventKey: string;
    targetEmail: string;
    assignedRole: string;
    assignedByEmail: string;
    timestamp: string;
  },
  transportOptions?: EmailSendTransportOptions
): Promise<DispatchEmailResult> {
  const { supportEmail } = getEmailConfigStatus();
  return dispatchTransactionalEmail(
    {
      eventId: `admin-account:${params.eventKey}`,
      recipient: supportEmail,
      subject: `[RBAC] Staff role updated for ${params.targetEmail}`,
      templateId: 'admin-account-notification',
      templateProps: {
        targetEmail: params.targetEmail,
        assignedRole: params.assignedRole,
        assignedByEmail: params.assignedByEmail,
        timestamp: params.timestamp,
      },
    },
    transportOptions
  );
}
