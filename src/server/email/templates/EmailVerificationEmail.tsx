import * as React from 'react';
import { Button, Section, Text } from '@react-email/components';
import { EMAIL_STYLES, EmailLayout } from './EmailLayout.tsx';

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
      badge="Account Verification"
      heading="Verify Your Email Address"
      audience="customer"
      supportEmail={supportEmail}
    >
      <Text style={EMAIL_STYLES.paragraph}>Hello {recipientName},</Text>
      <Text style={EMAIL_STYLES.paragraph}>
        Please confirm your email address to activate your <strong>Shroom Bros UK</strong> account.
      </Text>
      <Section style={{ margin: '20px 0' }}>
        <Button href={verificationUrl} style={EMAIL_STYLES.primaryButton}>
          Verify Email Address
        </Button>
      </Section>
      <Text style={EMAIL_STYLES.mutedParagraph}>
        If you did not create this account, you can safely ignore this email.
      </Text>
    </EmailLayout>
  );
}
