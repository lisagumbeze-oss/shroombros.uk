import * as React from 'react';
import { Button, Section, Text } from '@react-email/components';
import { createSignedOrderContactToken } from '../../contactRedirect.ts';
import { EMAIL_BRAND, EMAIL_STYLES, EmailLayout } from './EmailLayout.tsx';

export interface OrderEmailLineItem {
  sku: string;
  name: string;
  variantLabel: string;
  quantity: number;
  unitPriceGbp: number;
}

export interface OrderCustomerConfirmationProps {
  orderReference: string;
  customerName: string;
  customerEmail: string;
  addressLine1: string;
  city: string;
  postcode: string;
  country: string;
  shippingLabel: string;
  shippingGbp: number;
  subtotalGbp: number;
  cryptoDiscountGbp?: number;
  totalGbp: number;
  paymentMethod: 'bank_transfer' | 'crypto';
  items: OrderEmailLineItem[];
  customerNotes?: string;
  supportEmail?: string;
}

function fmt(amount: number): string {
  return `£${Number(amount).toFixed(2)}`;
}

export function OrderCustomerConfirmationEmail({
  orderReference,
  customerName,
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
  supportEmail = EMAIL_BRAND.supportEmail,
}: OrderCustomerConfirmationProps) {
  const paymentLabel =
    paymentMethod === 'crypto'
      ? 'Cryptocurrency (BTC / ETH / LTC / Monero)'
      : 'UK Bank Transfer (Faster Payments)';
  const whatsappText = encodeURIComponent(
    `Hi Shroom Bros UK, I just placed order ${orderReference} (${fmt(totalGbp)}). Please share payment instructions.`
  );

  return (
    <EmailLayout
      previewText={`Order ${orderReference} received — Total ${fmt(totalGbp)}`}
      badge="Customer Order Confirmation"
      heading={`Thank you for your order, ${customerName}!`}
      subheading={`Order Reference: ${orderReference}`}
      audience="customer"
      supportEmail={supportEmail}
    >
      <Text style={EMAIL_STYLES.paragraph}>
        We have received your order on <strong>Shroom Bros UK</strong>. Below is your order summary
        and next steps to complete payment for fast, discreet dispatch.
      </Text>

      {/* Order Items Table */}
      <Section style={EMAIL_STYLES.card}>
        <Text style={EMAIL_STYLES.sectionLabel}>Order Summary</Text>
        <table
          width="100%"
          cellPadding={0}
          cellSpacing={0}
          style={{ borderCollapse: 'collapse', fontSize: '13px', color: EMAIL_BRAND.body }}
        >
          <thead>
            <tr>
              <th
                align="left"
                style={{
                  borderBottom: `1px solid ${EMAIL_BRAND.border}`,
                  padding: '0 0 8px',
                  fontSize: '11px',
                  color: EMAIL_BRAND.muted,
                  textTransform: 'uppercase',
                }}
              >
                Item
              </th>
              <th
                align="right"
                style={{
                  borderBottom: `1px solid ${EMAIL_BRAND.border}`,
                  padding: '0 0 8px',
                  fontSize: '11px',
                  color: EMAIL_BRAND.muted,
                  textTransform: 'uppercase',
                }}
              >
                Total
              </th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, idx) => (
              <tr key={`${item.sku}-${idx}`}>
                <td
                  style={{
                    borderBottom: `1px solid ${EMAIL_BRAND.border}`,
                    padding: '10px 8px 10px 0',
                  }}
                >
                  <strong style={{ color: EMAIL_BRAND.ink }}>{item.name}</strong>
                  <br />
                  <span style={{ fontSize: '12px', color: EMAIL_BRAND.muted }}>
                    {item.variantLabel} × {item.quantity} ({fmt(item.unitPriceGbp)} each)
                  </span>
                </td>
                <td
                  align="right"
                  style={{
                    borderBottom: `1px solid ${EMAIL_BRAND.border}`,
                    padding: '10px 0',
                    fontWeight: 700,
                    color: EMAIL_BRAND.ink,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {fmt(item.unitPriceGbp * item.quantity)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <table
          width="100%"
          cellPadding={0}
          cellSpacing={0}
          style={{ marginTop: '12px', fontSize: '13px', color: EMAIL_BRAND.body }}
        >
          <tbody>
            <tr>
              <td style={{ padding: '4px 0', color: EMAIL_BRAND.muted }}>Subtotal</td>
              <td align="right" style={{ padding: '4px 0', fontWeight: 600 }}>
                {fmt(subtotalGbp)}
              </td>
            </tr>
            {cryptoDiscountGbp > 0 ? (
              <tr>
                <td style={{ padding: '4px 0', color: '#047857', fontWeight: 600 }}>
                  5% Crypto Payment Discount
                </td>
                <td align="right" style={{ padding: '4px 0', color: '#047857', fontWeight: 700 }}>
                  -{fmt(cryptoDiscountGbp)}
                </td>
              </tr>
            ) : null}
            <tr>
              <td style={{ padding: '4px 0', color: EMAIL_BRAND.muted }}>{shippingLabel}</td>
              <td align="right" style={{ padding: '4px 0', fontWeight: 600 }}>
                {shippingGbp === 0 ? 'Free' : fmt(shippingGbp)}
              </td>
            </tr>
            <tr>
              <td
                style={{
                  padding: '10px 0 0',
                  borderTop: `1px solid ${EMAIL_BRAND.border}`,
                  fontSize: '15px',
                  fontWeight: 700,
                  color: EMAIL_BRAND.ink,
                }}
              >
                Order Total (GBP)
              </td>
              <td
                align="right"
                style={{
                  padding: '10px 0 0',
                  borderTop: `1px solid ${EMAIL_BRAND.border}`,
                  fontSize: '16px',
                  fontWeight: 700,
                  color: EMAIL_BRAND.primary,
                }}
              >
                {fmt(totalGbp)}
              </td>
            </tr>
          </tbody>
        </table>
      </Section>

      {/* Delivery & Payment Details */}
      <Section style={EMAIL_STYLES.card}>
        <Text style={EMAIL_STYLES.sectionLabel}>Delivery &amp; Payment</Text>
        <Text style={{ fontSize: '13px', lineHeight: '1.65', margin: '0 0 8px', color: EMAIL_BRAND.body }}>
          <strong>Shipping Method:</strong> {shippingLabel}
          <br />
          <strong>Delivery Address:</strong> {addressLine1}, {city}, {postcode}, {country}
          <br />
          <strong>Payment Method:</strong> {paymentLabel}
        </Text>
        {customerNotes ? (
          <Text style={{ fontSize: '12px', lineHeight: '1.5', margin: '8px 0 0', color: EMAIL_BRAND.muted }}>
            <strong>Delivery Notes:</strong> {customerNotes}
          </Text>
        ) : null}
      </Section>

      <Text style={EMAIL_STYLES.paragraph}>
        <strong>Next Step:</strong> Our dispatch team will send your{' '}
        {paymentMethod === 'crypto' ? 'cryptocurrency wallet details' : 'UK bank transfer details'}{' '}
        shortly. For instant payment instructions and same-day dispatch, tap WhatsApp below and
        quote <strong>{orderReference}</strong>.
      </Text>

      <Section style={{ marginTop: '18px' }}>
        {(() => {
          const orderToken = encodeURIComponent(createSignedOrderContactToken(orderReference));
          const waHref = `${EMAIL_BRAND.siteUrl}/contact/whatsapp?ctx=order&ot=${orderToken}&loc=email`;
          const tgHref = `${EMAIL_BRAND.siteUrl}/contact/telegram?ctx=order&ot=${orderToken}&loc=email`;
          return (
            <>
              <Button
                href={waHref}
                style={{ ...EMAIL_STYLES.whatsappButton, marginRight: '10px', marginBottom: '8px' }}
              >
                Complete Payment via WhatsApp
              </Button>
              <Button
                href={tgHref}
                style={{ ...EMAIL_STYLES.telegramButton, marginRight: '10px', marginBottom: '8px' }}
              >
                Message on Telegram
              </Button>
              <Button
                href={`${EMAIL_BRAND.siteUrl}/track-your-order`}
                style={EMAIL_STYLES.secondaryButton}
              >
                Track Your Order
              </Button>
            </>
          );
        })()}
      </Section>
    </EmailLayout>
  );
}
