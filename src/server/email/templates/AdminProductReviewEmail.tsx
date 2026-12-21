import * as React from 'react';
import { Button, Section, Text } from '@react-email/components';
import { EMAIL_BRAND, EMAIL_STYLES, EmailLayout } from './EmailLayout.tsx';

export interface AdminProductReviewEmailProps {
  productId: string;
  productName: string;
  sku: string;
  action: string;
  fromState: string;
  toState: string;
  actorRole: string;
  reason: string;
}

export function AdminProductReviewEmail({
  productId,
  productName,
  sku,
  action,
  fromState,
  toState,
  actorRole,
  reason,
}: AdminProductReviewEmailProps) {
  return (
    <EmailLayout
      previewText={`Governance update for ${sku}: ${toState}`}
      badge="Admin Copy · Product Governance"
      heading="Product Governance Notification"
      subheading={`${productName} (${sku}) → ${toState}`}
      audience="admin"
    >
      <Text style={EMAIL_STYLES.paragraph}>
        A product compliance state transition was recorded in the Shroom Bros UK audit log.
      </Text>
      <Section style={EMAIL_STYLES.card}>
        <Text style={EMAIL_STYLES.sectionLabel}>Transition Details</Text>
        <Text style={{ fontSize: '13px', lineHeight: '1.7', margin: 0, color: EMAIL_BRAND.body }}>
          <strong>Product:</strong> {productName} ({sku})
          <br />
          <strong>Product ID:</strong> {productId}
          <br />
          <strong>Action:</strong> {action}
          <br />
          <strong>Transition:</strong> {fromState} → {toState}
          <br />
          <strong>Actor Role:</strong> {actorRole}
          <br />
          <strong>Reason:</strong> {reason}
        </Text>
      </Section>
      <Section style={{ marginTop: '14px' }}>
        <Button href={`${EMAIL_BRAND.siteUrl}/admin/products`} style={EMAIL_STYLES.primaryButton}>
          Open Admin Products
        </Button>
      </Section>
    </EmailLayout>
  );
}
