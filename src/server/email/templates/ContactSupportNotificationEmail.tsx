import * as React from 'react';
import { Text } from '@react-email/components';
import { EmailLayout } from './EmailLayout.tsx';

export interface ContactSupportNotificationProps {
  referenceCode: string;
  senderName: string;
  senderEmail: string;
  topic: string;
  message: string;
}

export function ContactSupportNotificationEmail({
  referenceCode,
  senderName,
  senderEmail,
  topic,
  message,
}: ContactSupportNotificationProps) {
  return (
    <EmailLayout
      previewText={`New Shroom Bros UK inquiry (${referenceCode})`}
      heading={`Customer Inquiry · ${referenceCode}`}
    >
      <Text style={{ fontSize: '14px', lineHeight: '1.6', margin: '0 0 12px' }}>
        A new contact submission was recorded via the Shroom Bros UK storefront.
      </Text>
      <Text style={{ fontSize: '13px', lineHeight: '1.7', margin: '0 0 16px', color: '#545C56' }}>
        <strong>Reference:</strong> {referenceCode}
        <br />
        <strong>From:</strong> {senderName} ({senderEmail})
        <br />
        <strong>Topic:</strong> {topic}
      </Text>
      <Text
        style={{
          backgroundColor: '#F7F4EC',
          border: '1px solid #DFD9CE',
          borderRadius: '6px',
          fontSize: '14px',
          lineHeight: '1.6',
          margin: 0,
          padding: '16px',
          whiteSpace: 'pre-wrap',
        }}
      >
        {message}
      </Text>
    </EmailLayout>
  );
}
