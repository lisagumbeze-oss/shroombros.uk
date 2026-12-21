import * as React from 'react';
import { Button, Section, Text } from '@react-email/components';
import { EMAIL_STYLES, EmailLayout } from './EmailLayout.tsx';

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
      badge="Account Security"
      heading="Password Reset Request"
      audience="customer"
      supportEmail={supportEmail}
    >
      <Text style={EMAIL_STYLES.paragraph}>Hello {recipientName},</Text>
      <Text style={EMAIL_STYLES.paragraph}>
        We received a request to reset the password for your <strong>Shroom Bros UK</strong>{' '}
        account. Use the secure button below to choose a new password.
      </Text>
      <Section style={{ margin: '20px 0' }}>
        <Button href={resetUrl} style={EMAIL_STYLES.primaryButton}>
          Reset Password
        </Button>
      </Section>
      <Text style={EMAIL_STYLES.mutedParagraph}>
        If you did not request a password reset, you can safely ignore this message—your password
        will remain unchanged.
      </Text>
    </EmailLayout>
  );
}
