import * as React from 'react';
import { Button, Section, Text } from '@react-email/components';
import { EMAIL_BRAND, EMAIL_STYLES, EmailLayout } from './EmailLayout.tsx';
import type { OrderEmailLineItem } from './OrderCustomerConfirmationEmail.tsx';

export interface OrderAdminNotificationProps {
  orderReference: string;
  customerName: string;
  customerEmail: string;
  addressLine1: string;
  city: string;
  postcode: string;
  country: string;
  shippingMethod: 'uk' | 'europe' | 'international';
  shippingLabel: string;
  shippingGbp: number;
  subtotalGbp: number;
  cryptoDiscountGbp?: number;
  totalGbp: number;
  paymentMethod: 'bank_transfer' | 'crypto';
  items: OrderEmailLineItem[];
  customerNotes?: string;
}

function fmt(amount: number): string {
  return `£${Number(amount).toFixed(2)}`;
}

export function OrderAdminNotificationEmail({
  orderReference,
  customerName,
  customerEmail,
  addressLine1,
  city,
  postcode,
  country,
  shippingLabel,
  shippingGbp,
  subtotalGbp,
  cryptoDiscountGbp = 0,
  totalGbp,
  paymentMethod,
  items,
  customerNotes,
}: OrderAdminNotificationProps) {
  const paymentLabel =
    paymentMethod === 'crypto'
      ? 'Cryptocurrency (BTC / ETH / LTC / Monero)'
      : 'UK Bank Transfer (Faster Payments)';

  return (
    <EmailLayout
      previewText={`[New Order] ${orderReference} — ${fmt(totalGbp)} (${customerName})`}
      badge="Admin Copy · New Order"
      heading={`New Order Received · ${orderReference}`}
      subheading={`Total: ${fmt(totalGbp)} · ${shippingLabel} · ${paymentLabel}`}
      audience="admin"
    >
      <Text style={EMAIL_STYLES.paragraph}>
        A new customer order has been placed on <strong>shroombros.uk</strong> and recorded in Neon
        PostgreSQL under status <strong>PENDING_PAYMENT</strong>.
      </Text>

      {/* Customer & Shipping Box */}
      <Section style={EMAIL_STYLES.card}>
        <Text style={EMAIL_STYLES.sectionLabel}>Customer &amp; Delivery Details</Text>
        <Text style={{ fontSize: '13px', lineHeight: '1.7', margin: 0, color: EMAIL_BRAND.body }}>
          <strong>Order Reference:</strong> {orderReference}
          <br />
          <strong>Customer:</strong> {customerName} ({customerEmail})
          <br />
          <strong>Shipping Method:</strong> {shippingLabel} (
          {shippingGbp === 0 ? 'Free' : fmt(shippingGbp)})
          <br />
          <strong>Payment Method:</strong> {paymentLabel}
          <br />
          <strong>Address:</strong> {addressLine1}, {city}, {postcode}, {country}
        </Text>
        {customerNotes ? (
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
            <strong>Customer Notes:</strong> {customerNotes}
          </Text>
        ) : null}
      </Section>

      {/* Line Items */}
      <Section style={EMAIL_STYLES.card}>
        <Text style={EMAIL_STYLES.sectionLabel}>Ordered Items ({items.length})</Text>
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
            lineHeight: '1.6',
            margin: '12px 0 0',
            color: EMAIL_BRAND.ink,
          }}
        >
          Subtotal: <strong>{fmt(subtotalGbp)}</strong>
          {cryptoDiscountGbp > 0 ? (
            <>
              {' '}
              · 5% Crypto Discount: <strong style={{ color: '#047857' }}>-{fmt(cryptoDiscountGbp)}</strong>
            </>
          ) : null}{' '}
          · Shipping: <strong>{shippingGbp === 0 ? 'Free' : fmt(shippingGbp)}</strong> · Grand Total:{' '}
          <strong style={{ color: EMAIL_BRAND.primary }}>{fmt(totalGbp)}</strong>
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
