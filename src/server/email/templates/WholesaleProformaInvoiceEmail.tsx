import * as React from 'react';
import { Button, Section, Text } from '@react-email/components';
import { EMAIL_BRAND, EMAIL_STYLES, EmailLayout } from './EmailLayout.tsx';
import type { WholesaleInvoiceLineItem } from '../../../db/schema.ts';

export interface WholesaleProformaInvoiceEmailProps {
  invoiceNumber: string;
  buyerName?: string;
  buyerEmail: string;
  buyerNotes?: string;
  issuedAtFormatted: string;
  validUntilFormatted: string;
  totalUnits: number;
  retailSubtotalGbp: number;
  tierSavingsGbp: number;
  grandTotalGbp: number;
  resumeUrl: string;
  items: WholesaleInvoiceLineItem[];
  audience?: 'customer' | 'admin';
  supportEmail?: string;
}

function fmt(amount: number): string {
  return `£${Number(amount).toFixed(2)}`;
}

export function WholesaleProformaInvoiceEmail({
  invoiceNumber,
  buyerName,
  buyerEmail,
  buyerNotes,
  issuedAtFormatted,
  validUntilFormatted,
  totalUnits,
  retailSubtotalGbp,
  tierSavingsGbp,
  grandTotalGbp,
  resumeUrl,
  items,
  audience = 'customer',
  supportEmail = EMAIL_BRAND.supportEmail,
}: WholesaleProformaInvoiceEmailProps) {
  const isAdmin = audience === 'admin';
  return (
    <EmailLayout
      previewText={`Proforma Invoice ${invoiceNumber} — ${fmt(grandTotalGbp)} (${totalUnits} units)`}
      badge={isAdmin ? 'Admin Copy · Wholesale Invoice Lead' : 'Proforma Invoice'}
      heading={`Proforma Invoice · ${invoiceNumber}`}
      subheading={`Issued ${issuedAtFormatted} · Valid until ${validUntilFormatted}`}
      audience={audience}
      supportEmail={supportEmail}
    >
      <Text style={EMAIL_STYLES.paragraph}>
        {isAdmin
          ? `A buyer (${buyerName || 'Wholesale Customer'} · ${buyerEmail}) requested a copy of Proforma Invoice ${invoiceNumber} and asked Shroom Bros UK to follow up.`
          : `Hello ${buyerName || 'there'}, here is your Shroom Bros UK Proforma Invoice for your selected wholesale items. This is a price quote and order summary (not a payment receipt).`}
      </Text>

      <Section style={EMAIL_STYLES.card}>
        <Text style={EMAIL_STYLES.sectionLabel}>
          Selected Products ({items.length} line{items.length === 1 ? '' : 's'} · {totalUnits} units)
        </Text>
        <table
          width="100%"
          cellPadding={0}
          cellSpacing={0}
          style={{ borderCollapse: 'collapse', fontSize: '12px', color: EMAIL_BRAND.body }}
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
                Item &amp; Variant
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
                Line Total
              </th>
            </tr>
          </thead>
          <tbody>
            {items.map((line, i) => (
              <tr key={`${line.sku}-${i}`}>
                <td
                  style={{
                    borderBottom: `1px solid ${EMAIL_BRAND.border}`,
                    padding: '9px 8px 9px 0',
                  }}
                >
                  <strong style={{ color: EMAIL_BRAND.ink }}>{line.name}</strong>
                  <br />
                  <span style={{ color: EMAIL_BRAND.muted }}>
                    SKU: {line.sku} · {line.variantLabel} · Qty {line.quantity} ×{' '}
                    {fmt(line.unitPriceGbp)}
                    {line.discountPercent > 0 ? ` (${line.tierLabel}, -${line.discountPercent}%)` : ''}
                  </span>
                </td>
                <td
                  align="right"
                  style={{
                    borderBottom: `1px solid ${EMAIL_BRAND.border}`,
                    padding: '9px 0',
                    fontWeight: 700,
                    color: EMAIL_BRAND.ink,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {fmt(line.lineTotalGbp)}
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
              <td style={{ padding: '3px 0', color: EMAIL_BRAND.muted }}>Retail Subtotal</td>
              <td align="right" style={{ padding: '3px 0' }}>
                {fmt(retailSubtotalGbp)}
              </td>
            </tr>
            {tierSavingsGbp > 0 ? (
              <tr>
                <td style={{ padding: '3px 0', color: '#047857', fontWeight: 700 }}>
                  Wholesale Tier Savings
                </td>
                <td align="right" style={{ padding: '3px 0', color: '#047857', fontWeight: 700 }}>
                  -{fmt(tierSavingsGbp)}
                </td>
              </tr>
            ) : null}
            <tr>
              <td style={{ padding: '3px 0', color: EMAIL_BRAND.muted }}>Shipping</td>
              <td align="right" style={{ padding: '3px 0' }}>
                {grandTotalGbp > 500 ? 'Free UK Priority (over £500)' : 'Calculated at checkout'}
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
                Estimated Total (GBP)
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
                {fmt(grandTotalGbp)}
              </td>
            </tr>
          </tbody>
        </table>
      </Section>

      {buyerNotes ? (
        <Text style={EMAIL_STYLES.mutedParagraph}>
          <strong>Notes:</strong> {buyerNotes}
        </Text>
      ) : null}

      <Text style={EMAIL_STYLES.mutedParagraph}>
        Prices valid until <strong>{validUntilFormatted}</strong> (subject to stock availability).
        Pay with Cryptocurrency at checkout for an extra <strong>5% OFF</strong>.
      </Text>

      <Section style={{ marginTop: '16px' }}>
        <Button href={resumeUrl} style={EMAIL_STYLES.primaryButton}>
          Resume Your Wholesale Order
        </Button>
      </Section>
    </EmailLayout>
  );
}
