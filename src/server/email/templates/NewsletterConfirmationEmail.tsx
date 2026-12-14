import * as React from 'react';
import { Button, Text } from '@react-email/components';
import { EmailLayout } from './EmailLayout.tsx';

export interface NewsletterConfirmationProps {
  subscriberEmail: string;
  unsubscribeUrl: string;
  supportEmail: string;
}

export function NewsletterConfirmationEmail({
  subscriberEmail,
  unsubscribeUrl,
  supportEmail,
}: NewsletterConfirmationProps) {
  return (
    <EmailLayout
      previewText="Shroom Bros UK newsletter subscription confirmation"
      heading="Subscription Confirmed"
      supportEmail={supportEmail}
    >
      <Text style={{ fontSize: '14px', lineHeight: '1.6', margin: '0 0 12px' }}>
        Your email address ({subscriberEmail}) has been registered for Shroom Bros UK retail launch
        updates with recorded consent.
      </Text>
      <Text style={{ fontSize: '13px', lineHeight: '1.6', margin: '0 0 20px', color: '#545C56' }}>
        If you did not request these updates or wish to opt out at any time, use the unsubscribe
        link below.
      </Text>
      <Button
        href={unsubscribeUrl}
        style={{
          backgroundColor: '#183D32',
          borderRadius: '6px',
          color: '#F7F4EC',
          display: 'inline-block',
          fontSize: '13px',
          fontWeight: 600,
          padding: '12px 20px',
          textDecoration: 'none',
        }}
      >
        Unsubscribe
      </Button>
    </EmailLayout>
  );
}
