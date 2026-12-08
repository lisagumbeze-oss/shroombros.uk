import * as React from 'react';
import { Button, Text } from '@react-email/components';
import { EmailLayout } from './EmailLayout.tsx';

export interface PasswordResetEmailProps {
  recipientName: string;
  resetUrl: string;
  supportEmail: string;
}

export function PasswordResetEmail({
  recipientName,
  resetUrl,
  supportEmail,
}: PasswordResetEmailProps) {
  return (
    <EmailLayout
      previewText="Reset your Shroom Bros UK password"
      heading="Password Reset Request"
      supportEmail={supportEmail}
    >
      <Text style={{ fontSize: '14px', lineHeight: '1.6', margin: '0 0 12px' }}>
        Hello {recipientName},
      </Text>
      <Text style={{ fontSize: '14px', lineHeight: '1.6', margin: '0 0 20px' }}>
        We received a request to reset the password for your Shroom Bros UK account. Use the secure
        link below to choose a new password. If you did not request this change, you can ignore this
        message.
      </Text>
      <Button
        href={resetUrl}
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
        Reset Password
      </Button>
    </EmailLayout>
  );
}
