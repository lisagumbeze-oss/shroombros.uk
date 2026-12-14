import * as React from 'react';
import { Text } from '@react-email/components';
import { EmailLayout } from './EmailLayout.tsx';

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
      heading="Product Governance Notification"
    >
      <Text style={{ fontSize: '14px', lineHeight: '1.6', margin: '0 0 12px' }}>
        A product compliance state transition was recorded in the Shroom Bros UK governance log.
      </Text>
      <Text style={{ fontSize: '13px', lineHeight: '1.7', margin: 0, color: '#545C56' }}>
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
    </EmailLayout>
  );
}
