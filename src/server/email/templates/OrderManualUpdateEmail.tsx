import * as React from 'react';
import { Button, Section, Text } from '@react-email/components';
import { EMAIL_BRAND, EMAIL_STYLES, EmailLayout } from './EmailLayout.tsx';
import type { OrderEmailLineItem } from './OrderCustomerConfirmationEmail.tsx';

export type OrderUpdateType = 'payment' | 'tracking' | 'message' | 'request';

export interface OrderManualUpdateEmailProps {
  type: OrderUpdateType;
  subtype: string;
  orderReference: string;
  orderDate: string;
  customerName: string;
  addressSummary: string;
  items: OrderEmailLineItem[];
  totalGbp: number;
  subject: string;
  note?: string;
  attachmentNames?: string[];
  // Payment fields
  paymentMethodLabel?: string;
  bankName?: string;
  accountName?: string;
  accountNumber?: string;
  sortCodeOrIban?: string;
  paymentReference?: string;
  paymentDueDate?: string;
  paymentInstructions?: string;
  // Tracking fields
  carrier?: string;
  trackingNumber?: string;
  trackingUrl?: string;
  shippedDate?: string;
  estimatedDelivery?: string;
  shippedItemSkus?: string[];
  delayReason?: string;
  // Custom message fields
  customHeadline?: string;
  customBodyHtml?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  // Request info fields
  requestTopic?: string;
  requestQuestion?: string;
  responseDeadline?: string;
}

function fmt(amount: number): string {
  return `£${Number(amount).toFixed(2)}`;
}

const BADGE_BY_TYPE: Record<OrderUpdateType, string> = {
  payment: 'Order Payment Details',
  tracking: 'Tracking & Delivery Update',
  message: 'Order Update',
  request: 'Action Needed · Order Confirmation',
};

export function OrderManualUpdateEmail(props: OrderManualUpdateEmailProps) {
  const {
    type,
    subtype,
    orderReference,
    orderDate,
    customerName,
    addressSummary,
    items,
    totalGbp,
    subject,
    note,
    attachmentNames = [],
    paymentMethodLabel,
    bankName,
    accountName,
    accountNumber,
    sortCodeOrIban,
    paymentReference,
    paymentDueDate,
    paymentInstructions,
    carrier,
    trackingNumber,
    trackingUrl,
    shippedDate,
    estimatedDelivery,
    shippedItemSkus,
    delayReason,
    customHeadline,
    customBodyHtml,
    ctaLabel,
    ctaUrl,
    requestTopic,
    requestQuestion,
    responseDeadline,
  } = props;

  const heading =
    type === 'message' && customHeadline
      ? customHeadline
      : type === 'payment'
        ? subtype === 'payment_received'
          ? `Payment Received · ${orderReference}`
          : subtype === 'payment_reminder'
            ? `Payment Reminder · ${orderReference}`
            : `Payment Details · ${orderReference}`
        : type === 'tracking'
          ? subtype === 'delay_notice'
            ? `Delivery Update · ${orderReference}`
            : subtype === 'delivered'
              ? `Order Delivered · ${orderReference}`
              : `Tracking Details · ${orderReference}`
          : `Action Needed · ${orderReference}`;

  const shippedSet =
    Array.isArray(shippedItemSkus) && shippedItemSkus.length > 0 ? new Set(shippedItemSkus) : null;

  return (
    <EmailLayout
      previewText={subject}
      badge={BADGE_BY_TYPE[type]}
      heading={heading}
      subheading={`Order ${orderReference} · ${fmt(totalGbp)} GBP`}
      audience="customer"
    >
      <Text style={EMAIL_STYLES.paragraph}>Hi {customerName},</Text>

      {/* TYPE A: PAYMENT DETAILS */}
      {type === 'payment' && (
        <Section style={EMAIL_STYLES.card}>
          <Text style={EMAIL_STYLES.sectionLabel}>
            {subtype === 'payment_received' ? 'Payment Confirmation' : 'Payment Instructions'}
          </Text>
          <Text style={{ fontSize: '13px', lineHeight: '1.75', margin: 0, color: EMAIL_BRAND.body }}>
            <strong>Order Reference:</strong> {orderReference}
            <br />
            <strong>Amount Due (GBP):</strong>{' '}
            <strong style={{ color: EMAIL_BRAND.primary }}>{fmt(totalGbp)}</strong>
            <br />
            {paymentMethodLabel ? (
              <>
                <strong>Payment Method:</strong> {paymentMethodLabel}
                <br />
              </>
            ) : null}
            {bankName ? (
              <>
                <strong>Bank / Provider:</strong> {bankName}
                <br />
              </>
            ) : null}
            {accountName ? (
              <>
                <strong>Account / Wallet Name:</strong> {accountName}
                <br />
              </>
            ) : null}
            {accountNumber ? (
              <>
                <strong>Account Number / Wallet Address:</strong>{' '}
                <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>{accountNumber}</span>
                <br />
              </>
            ) : null}
            {sortCodeOrIban ? (
              <>
                <strong>Sort Code / IBAN / Network:</strong> {sortCodeOrIban}
                <br />
              </>
            ) : null}
            {paymentReference ? (
              <>
                <strong>Reference to Quote:</strong>{' '}
                <strong style={{ color: EMAIL_BRAND.ink }}>{paymentReference}</strong>
                <br />
              </>
            ) : null}
            {paymentDueDate ? (
              <>
                <strong>Due Date:</strong> {paymentDueDate}
                <br />
              </>
            ) : null}
          </Text>
          {paymentInstructions ? (
            <Text style={{ ...EMAIL_STYLES.paragraph, marginTop: '12px', marginBottom: 0 }}>
              {paymentInstructions}
            </Text>
          ) : null}
          <Text style={{ fontSize: '12px', color: EMAIL_BRAND.muted, margin: '12px 0 0' }}>
            Reply directly to this email with your payment confirmation or screenshot so our team
            can dispatch your parcel promptly. Official payment methods are also listed at{' '}
            <a href={`${EMAIL_BRAND.siteUrl}/payment-policy`} style={{ color: EMAIL_BRAND.primary }}>
              shroombros.uk/payment-policy
            </a>
            .
          </Text>
        </Section>
      )}

      {/* TYPE B: TRACKING & DELIVERY */}
      {type === 'tracking' && (
        <Section style={EMAIL_STYLES.card}>
          <Text style={EMAIL_STYLES.sectionLabel}>Shipment &amp; Tracking Details</Text>
          <Text style={{ fontSize: '13px', lineHeight: '1.75', margin: 0, color: EMAIL_BRAND.body }}>
            {carrier ? (
              <>
                <strong>Carrier:</strong> {carrier}
                <br />
              </>
            ) : null}
            {trackingNumber ? (
              <>
                <strong>Tracking Number:</strong>{' '}
                <span style={{ fontFamily: 'monospace', fontWeight: 700, color: EMAIL_BRAND.ink }}>
                  {trackingNumber}
                </span>
                <br />
              </>
            ) : null}
            {shippedDate ? (
              <>
                <strong>Dispatch Date:</strong> {shippedDate}
                <br />
              </>
            ) : null}
            {estimatedDelivery ? (
              <>
                <strong>Estimated Delivery:</strong> {estimatedDelivery}
                <br />
              </>
            ) : null}
            <strong>Delivery Address:</strong> {addressSummary}
          </Text>
          {delayReason ? (
            <Text style={{ ...EMAIL_STYLES.paragraph, marginTop: '12px', marginBottom: 0 }}>
              <strong>Delivery Notice:</strong> {delayReason}
            </Text>
          ) : null}
          {trackingUrl ? (
            <Section style={{ marginTop: '14px' }}>
              <Button href={trackingUrl} style={EMAIL_STYLES.primaryButton}>
                Track Your Parcel
              </Button>
            </Section>
          ) : null}
        </Section>
      )}

      {/* TYPE C: CUSTOM MESSAGE */}
      {type === 'message' && (
        <Section style={EMAIL_STYLES.card}>
          {customBodyHtml ? (
            <div
              style={{ fontSize: '14px', lineHeight: '1.65', color: EMAIL_BRAND.body }}
              dangerouslySetInnerHTML={{ __html: customBodyHtml }}
            />
          ) : null}
          {ctaLabel && ctaUrl ? (
            <Section style={{ marginTop: '14px' }}>
              <Button href={ctaUrl} style={EMAIL_STYLES.primaryButton}>
                {ctaLabel}
              </Button>
            </Section>
          ) : null}
        </Section>
      )}

      {/* TYPE D: REQUEST FOR INFORMATION / CONFIRMATION */}
      {type === 'request' && (
        <Section style={EMAIL_STYLES.card}>
          <Text style={EMAIL_STYLES.sectionLabel}>
            {requestTopic || 'Information Needed for Your Order'}
          </Text>
          {requestQuestion ? (
            <Text style={{ ...EMAIL_STYLES.paragraph, marginBottom: '10px' }}>
              {requestQuestion}
            </Text>
          ) : null}
          {responseDeadline ? (
            <Text style={{ fontSize: '13px', margin: '0 0 8px', color: EMAIL_BRAND.ink }}>
              <strong>Please reply by:</strong> {responseDeadline}
            </Text>
          ) : null}
          <Text style={{ fontSize: '12px', lineHeight: '1.55', margin: 0, color: EMAIL_BRAND.muted }}>
            Simply reply directly to this email with your confirmation. For your security, Shroom
            Bros UK will never ask for your password or full payment card number.
          </Text>
        </Section>
      )}

      {/* Optional Personal Note from Admin */}
      {note && note.trim().length > 0 && (
        <Section
          style={{
            backgroundColor: '#fdf3f9',
            borderLeft: `4px solid ${EMAIL_BRAND.primary}`,
            borderRadius: '8px',
            padding: '12px 16px',
            margin: '16px 0',
          }}
        >
          <Text style={{ ...EMAIL_STYLES.sectionLabel, marginBottom: '4px' }}>
            Note from Shroom Bros UK Support
          </Text>
          <Text style={{ fontSize: '13px', lineHeight: '1.6', margin: 0, color: EMAIL_BRAND.body }}>
            {note}
          </Text>
        </Section>
      )}

      {/* Attachments notice */}
      {attachmentNames.length > 0 && (
        <Text style={{ fontSize: '12px', color: EMAIL_BRAND.muted, margin: '12px 0' }}>
          <strong>Attached files ({attachmentNames.length}):</strong> {attachmentNames.join(', ')}
        </Text>
      )}

      {/* Compact Locked Order Summary */}
      <Section style={EMAIL_STYLES.card}>
        <Text style={EMAIL_STYLES.sectionLabel}>
          Order Summary · {orderReference} ({orderDate})
        </Text>
        <table
          width="100%"
          cellPadding={0}
          cellSpacing={0}
          style={{ borderCollapse: 'collapse', fontSize: '12px', color: EMAIL_BRAND.body }}
        >
          <tbody>
            {items.map((item, idx) => {
              const isShipped = !shippedSet || shippedSet.has(item.sku);
              return (
                <tr key={`${item.sku}-${idx}`}>
                  <td
                    style={{
                      borderBottom: `1px solid ${EMAIL_BRAND.border}`,
                      padding: '6px 8px 6px 0',
                    }}
                  >
                    <strong style={{ color: EMAIL_BRAND.ink }}>{item.name}</strong> ({item.variantLabel}
                    ) × {item.quantity}
                    {shippedSet ? (
                      <span
                        style={{
                          marginLeft: '6px',
                          fontSize: '11px',
                          fontWeight: 700,
                          color: isShipped ? '#047857' : '#b45309',
                        }}
                      >
                        [{isShipped ? 'Included in this parcel' : 'Still to come'}]
                      </span>
                    ) : null}
                  </td>
                  <td
                    align="right"
                    style={{
                      borderBottom: `1px solid ${EMAIL_BRAND.border}`,
                      padding: '6px 0',
                      fontWeight: 700,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {fmt(item.unitPriceGbp * item.quantity)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <Text style={{ fontSize: '13px', fontWeight: 700, margin: '10px 0 0', color: EMAIL_BRAND.ink }}>
          Order Total: <span style={{ color: EMAIL_BRAND.primary }}>{fmt(totalGbp)}</span>
        </Text>
      </Section>

      <Section style={{ marginTop: '16px' }}>
        <Button href={`${EMAIL_BRAND.siteUrl}/track-your-order`} style={EMAIL_STYLES.primaryButton}>
          View &amp; Track Your Order
        </Button>
      </Section>
    </EmailLayout>
  );
}
