import * as React from 'react';
import { Button, Text } from '@react-email/components';
import { EmailLayout } from './EmailLayout.tsx';

export interface EmailVerificationProps {
  recipientName: string;
  verificationUrl: string;
  supportEmail: string;
}

export function EmailVerificationEmail({
  recipientName,
  verificationUrl,
  supportEmail,
}: EmailVerificationProps) {
  return (
    <EmailLayout
      previewText="Verify your Shroom Bros UK email address"
      heading="Verify Your Email Address"
      supportEmail={supportEmail}
    >
      <Text style={{ fontSize: '14px', lineHeight: '1.6', margin: '0 0 12px' }}>
        Hello {recipientName},
      </Text>
      <Text style={{ fontSize: '14px', lineHeight: '1.6', margin: '0 0 20px' }}>
        Please confirm your email address to activate your Shroom Bros UK account.
      </Text>
      <Button
        href={verificationUrl}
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
        Verify Email Address
      </Button>
    </EmailLayout>
  );
}
