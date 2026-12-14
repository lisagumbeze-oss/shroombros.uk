import * as React from 'react';
import { Text } from '@react-email/components';
import { EmailLayout } from './EmailLayout.tsx';

export interface ContactCustomerAcknowledgementProps {
  referenceCode: string;
  customerName: string;
  topic: string;
  supportEmail: string;
}

export function ContactCustomerAcknowledgementEmail({
  referenceCode,
  customerName,
  topic,
  supportEmail,
}: ContactCustomerAcknowledgementProps) {
  return (
    <EmailLayout
      previewText={`We received your inquiry (${referenceCode})`}
      heading="We have received your message"
      supportEmail={supportEmail}
    >
      <Text style={{ fontSize: '14px', lineHeight: '1.6', margin: '0 0 12px' }}>
        Hello {customerName},
      </Text>
      <Text style={{ fontSize: '14px', lineHeight: '1.6', margin: '0 0 12px' }}>
        Thank you for contacting Shroom Bros UK regarding <strong>{topic}</strong>. Your inquiry
        has been logged with reference <strong>{referenceCode}</strong>.
      </Text>
      <Text style={{ fontSize: '13px', lineHeight: '1.6', margin: 0, color: '#545C56' }}>
        This is a transactional acknowledgement only. You have not been subscribed to any marketing
        or promotional mailing lists. For follow-up correspondence, reply to {supportEmail}.
      </Text>
    </EmailLayout>
  );
}
