import * as React from 'react';
import { Button, Section, Text } from '@react-email/components';
import { createSignedOrderContactToken } from '../../contactRedirect.ts';
import { EMAIL_BRAND, EMAIL_STYLES, EmailLayout } from './EmailLayout.tsx';

export type OrderStatusEmailCode =
  | 'PENDING_PAYMENT'
  | 'PAID'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED';

export interface OrderStatusUpdateEmailProps {
  orderReference: string;
  customerName: string;
  previousStatus: OrderStatusEmailCode;
  newStatus: OrderStatusEmailCode;
  shippingLabel: string;
  trackingNumber?: string;
  addressSummary: string;
  totalGbp: number;
  supportEmail?: string;
}

const STATUS_COPY: Record<
  OrderStatusEmailCode,
  { label: string; headline: string; message: string; pillBg: string; pillColor: string }
> = {
  PENDING_PAYMENT: {
    label: 'Pending Payment',
    headline: 'Your order is awaiting payment',
    message:
      'Your order is currently marked as Pending Payment. If you need payment instructions for UK Bank Transfer or Cryptocurrency, please reply to this email or message us on WhatsApp.',
    pillBg: '#fef3c7',
    pillColor: '#92400e',
  },
  PAID: {
    label: 'Payment Confirmed',
    headline: 'We have received your payment!',
    message:
      'Thank you — your payment has been confirmed. Your order is now queued with our dispatch team for discreet preparation and packing.',
    pillBg: '#d1fae5',
    pillColor: '#065f46',
  },
  PROCESSING: {
    label: 'Processing & Packing',
    headline: 'Your order is being prepared',
    message:
      'Our team is currently packing your items in discreet, smell-proof packaging. You will receive another update as soon as your parcel is handed to the courier.',
    pillBg: '#e0f2fe',
    pillColor: '#075985',
  },
  SHIPPED: {
    label: 'Shipped / Dispatched',
    headline: 'Your order is on its way!',
    message:
      'Great news — your Shroom Bros UK parcel has been dispatched via tracked delivery. You can follow your parcel using the tracking details below.',
    pillBg: '#e0e7ff',
    pillColor: '#3730a3',
  },
  DELIVERED: {
    label: 'Delivered',
    headline: 'Your order has been delivered',
    message:
      'Your order has been marked as delivered. Thank you for shopping with Shroom Bros UK — we appreciate your trust and look forward to serving you again.',
    pillBg: '#dcfce7',
    pillColor: '#166534',
  },
  CANCELLED: {
    label: 'Cancelled',
    headline: 'Your order has been cancelled',
    message:
      'This order has been marked as cancelled. If you believe this was in error or would like to place a new order, please reply to this email or message us on WhatsApp.',
    pillBg: '#fee2e2',
    pillColor: '#991b1b',
  },
};

export function OrderStatusUpdateEmail({
  orderReference,
  customerName,
  newStatus,
  shippingLabel,
  trackingNumber,
  addressSummary,
  totalGbp,
  supportEmail = EMAIL_BRAND.supportEmail,
}: OrderStatusUpdateEmailProps) {
  const meta = STATUS_COPY[newStatus] ?? STATUS_COPY.PROCESSING;
  const whatsappText = encodeURIComponent(
    `Hi Shroom Bros UK, I have a question regarding my order ${orderReference} (Status: ${meta.label}).`
  );

  return (
    <EmailLayout
      previewText={`Order ${orderReference} status updated: ${meta.label}`}
      badge="Customer Copy · Order Update"
      heading={meta.headline}
      subheading={`Order Reference: ${orderReference}`}
      audience="customer"
      supportEmail={supportEmail}
    >
      <Text style={EMAIL_STYLES.paragraph}>Hello {customerName},</Text>
      <Text style={EMAIL_STYLES.paragraph}>{meta.message}</Text>

      <Section style={EMAIL_STYLES.card}>
        <Text style={EMAIL_STYLES.sectionLabel}>Current Order Status</Text>
        <Text
          style={{
            backgroundColor: meta.pillBg,
            color: meta.pillColor,
            borderRadius: '999px',
            display: 'inline-block',
            fontSize: '12px',
            fontWeight: 700,
            margin: '0 0 14px',
            padding: '5px 12px',
          }}
        >
          {meta.label}
        </Text>

        <Text style={{ fontSize: '13px', lineHeight: '1.7', margin: 0, color: EMAIL_BRAND.body }}>
          <strong>Order Reference:</strong> {orderReference}
          <br />
          <strong>Shipping Method:</strong> {shippingLabel}
          <br />
          <strong>Destination:</strong> {addressSummary}
          <br />
          <strong>Order Total:</strong> £{Number(totalGbp).toFixed(2)}
        </Text>

        {trackingNumber ? (
          <Text
            style={{
              backgroundColor: '#eef2ff',
              border: '1px solid #c7d2fe',
              borderRadius: '8px',
              color: '#312e81',
              fontSize: '13px',
              lineHeight: '1.6',
              margin: '14px 0 0',
              padding: '10px 14px',
            }}
          >
            <strong>Courier Tracking Number:</strong>{' '}
            <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>{trackingNumber}</span>
          </Text>
        ) : null}
      </Section>

      <Section style={{ marginTop: '18px' }}>
        {(() => {
          const orderToken = encodeURIComponent(createSignedOrderContactToken(orderReference));
          const waHref = `${EMAIL_BRAND.siteUrl}/contact/whatsapp?ctx=order&ot=${orderToken}&loc=email`;
          const tgHref = `${EMAIL_BRAND.siteUrl}/contact/telegram?ctx=order&ot=${orderToken}&loc=email`;
          return (
            <>
              <Button
                href={`${EMAIL_BRAND.siteUrl}/track-your-order`}
                style={{ ...EMAIL_STYLES.primaryButton, marginRight: '10px', marginBottom: '8px' }}
              >
                Track Your Order
              </Button>
              <Button
                href={waHref}
                style={{ ...EMAIL_STYLES.whatsappButton, marginRight: '10px', marginBottom: '8px' }}
              >
                Chat on WhatsApp
              </Button>
              <Button href={tgHref} style={EMAIL_STYLES.telegramButton}>
                Message on Telegram
              </Button>
            </>
          );
        })()}
      </Section>
    </EmailLayout>
  );
}
