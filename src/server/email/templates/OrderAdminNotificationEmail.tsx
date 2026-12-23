import * as React from 'react';
import { Button, Section, Text } from '@react-email/components';
import { EMAIL_BRAND, EMAIL_STYLES, EmailLayout } from './EmailLayout.tsx';
import type { OrderEmailLineItem } from './OrderCustomerConfirmationEmail.tsx';

export interface OrderAdminNotificationProps {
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
}

function fmt(amount: number): string {
  return `£${Number(amount).toFixed(2)}`;
}

export function OrderAdminNotificationEmail({
  orderReference,
  orderCreatedAt,
  customerName,
  customerEmail,
  customerPhone,
  addressLine1,
  city,
  postcode,
  country,
  shippingMethod,
  shippingLabel,
  shippingGbp,
  subtotalGbp,
  bulkSavingsGbp = 0,
  seasonalDiscountGbp = 0,
  seasonalPromoLabel,
  cryptoDiscountGbp = 0,
  totalGbp,
  paymentMethod,
  items,
  customerNotes,
  excludeFromSocialProof = false,
}: OrderAdminNotificationProps) {
  const paymentLabel =
    paymentMethod === 'crypto'
      ? 'Cryptocurrency (BTC / ETH / LTC / Monero — 5% OFF)'
      : 'UK Bank Transfer (Faster Payments)';

  const totalUnits = items.reduce((sum, it) => sum + Number(it.quantity || 0), 0);

  return (
    <EmailLayout
      previewText={`[New Order] ${orderReference} — ${fmt(totalGbp)} (${customerName})`}
      badge="Admin Copy · New Order"
      heading={`New Order Received · ${orderReference}`}
      subheading={`Total: ${fmt(totalGbp)} · ${totalUnits} unit${totalUnits === 1 ? '' : 's'} · ${shippingLabel} · ${paymentLabel}`}
      audience="admin"
    >
      <Text style={EMAIL_STYLES.paragraph}>
        A new customer order has been placed on <strong>shroombros.uk</strong> and recorded in Neon
        PostgreSQL under status <strong>PENDING_PAYMENT</strong>. Complete checkout submission
        details are listed below.
      </Text>

      {/* Complete Customer & Contact Details */}
      <Section style={EMAIL_STYLES.card}>
        <Text style={EMAIL_STYLES.sectionLabel}>Customer &amp; Contact Information</Text>
        <Text style={{ fontSize: '13px', lineHeight: '1.75', margin: 0, color: EMAIL_BRAND.body }}>
          <strong>Order Reference:</strong> {orderReference}
          <br />
          {orderCreatedAt ? (
            <>
              <strong>Placed At (UTC):</strong> {orderCreatedAt}
              <br />
            </>
          ) : null}
          <strong>Full Name:</strong> {customerName}
          <br />
          <strong>Email Address:</strong>{' '}
          <a href={`mailto:${customerEmail}`} style={{ color: EMAIL_BRAND.primary }}>
            {customerEmail}
          </a>
          <br />
          <strong>Phone Number:</strong>{' '}
          {customerPhone ? (
            <a href={`tel:${customerPhone.replace(/\s+/g, '')}`} style={{ color: EMAIL_BRAND.primary }}>
              {customerPhone}
            </a>
          ) : (
            'Not provided'
          )}
        </Text>
      </Section>

      {/* Complete Shipping & Payment Details */}
      <Section style={EMAIL_STYLES.card}>
        <Text style={EMAIL_STYLES.sectionLabel}>Delivery Address, Shipping &amp; Payment</Text>
        <Text style={{ fontSize: '13px', lineHeight: '1.75', margin: 0, color: EMAIL_BRAND.body }}>
          <strong>Street Address:</strong> {addressLine1}
          <br />
          <strong>Town / City:</strong> {city}
          <br />
          <strong>Postcode / ZIP:</strong> {postcode}
          <br />
          <strong>Country / Region:</strong> {country}
          <br />
          <strong>Shipping Method:</strong> {shippingLabel} ({shippingMethod.toUpperCase()}) —{' '}
          {shippingGbp === 0 ? 'Free' : fmt(shippingGbp)}
          <br />
          <strong>Payment Method:</strong> {paymentLabel}
          <br />
          <strong>Social Proof Preference:</strong>{' '}
          {excludeFromSocialProof
            ? 'Customer opted OUT of anonymous recent-purchase notifications'
            : 'Allowed (default)'}
        </Text>

        <Text
          style={{
            backgroundColor: '#ffffff',
            border: `1px solid ${EMAIL_BRAND.border}`,
            borderRadius: '6px',
            color: EMAIL_BRAND.body,
            fontSize: '12px',
            lineHeight: '1.55',
            margin: '12px 0 0',
            padding: '10px 12px',
          }}
        >
          <strong>Delivery / Order Notes:</strong>{' '}
          {customerNotes && customerNotes.trim().length > 0 ? customerNotes : 'None provided'}
        </Text>
      </Section>

      {/* Complete Line Items & Pricing Breakdown */}
      <Section style={EMAIL_STYLES.card}>
        <Text style={EMAIL_STYLES.sectionLabel}>
          Ordered Items ({items.length} line{items.length === 1 ? '' : 's'} · {totalUnits} total unit
          {totalUnits === 1 ? '' : 's'})
        </Text>
        <table
          width="100%"
          cellPadding={0}
          cellSpacing={0}
          style={{ borderCollapse: 'collapse', fontSize: '13px', color: EMAIL_BRAND.body }}
        >
          <tbody>
            {items.map((item, idx) => (
              <tr key={`${item.sku}-${idx}`}>
                <td
                  style={{
                    borderBottom: `1px solid ${EMAIL_BRAND.border}`,
                    padding: '8px 8px 8px 0',
                  }}
                >
                  <strong style={{ color: EMAIL_BRAND.ink }}>{item.name}</strong>
                  <br />
                  <span style={{ fontSize: '12px', color: EMAIL_BRAND.muted }}>
                    SKU: {item.sku} · {item.variantLabel} · Qty {item.quantity} ×{' '}
                    {fmt(item.unitPriceGbp)}
                  </span>
                </td>
                <td
                  align="right"
                  style={{
                    borderBottom: `1px solid ${EMAIL_BRAND.border}`,
                    padding: '8px 0',
                    fontWeight: 700,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {fmt(item.unitPriceGbp * item.quantity)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <Text
          style={{
            fontSize: '13px',
            lineHeight: '1.8',
            margin: '12px 0 0',
            color: EMAIL_BRAND.ink,
          }}
        >
          <strong>Order Subtotal:</strong> {fmt(subtotalGbp)}
          {bulkSavingsGbp > 0 ? (
            <>
              <br />
              <strong style={{ color: '#047857' }}>Bulk Wholesale Savings Applied:</strong>{' '}
              <span style={{ color: '#047857', fontWeight: 700 }}>-{fmt(bulkSavingsGbp)}</span>
            </>
          ) : null}
          {seasonalDiscountGbp > 0 ? (
            <>
              <br />
              <strong style={{ color: '#047857' }}>
                {seasonalPromoLabel || 'Seasonal Promo Discount'}:
              </strong>{' '}
              <span style={{ color: '#047857', fontWeight: 700 }}>-{fmt(seasonalDiscountGbp)}</span>
            </>
          ) : null}
          {cryptoDiscountGbp > 0 ? (
            <>
              <br />
              <strong style={{ color: '#047857' }}>5% Crypto Payment Discount:</strong>{' '}
              <span style={{ color: '#047857', fontWeight: 700 }}>-{fmt(cryptoDiscountGbp)}</span>
            </>
          ) : null}
          <br />
          <strong>Shipping ({shippingLabel}):</strong>{' '}
          {shippingGbp === 0 ? 'Free' : fmt(shippingGbp)}
          <br />
          <strong>Grand Total (GBP):</strong>{' '}
          <strong style={{ color: EMAIL_BRAND.primary, fontSize: '15px' }}>{fmt(totalGbp)}</strong>
        </Text>
      </Section>

      <Section style={{ marginTop: '18px' }}>
        <Button href={`${EMAIL_BRAND.siteUrl}/admin/orders`} style={EMAIL_STYLES.primaryButton}>
          Manage Order in Admin Dashboard
        </Button>
      </Section>
    </EmailLayout>
  );
}
