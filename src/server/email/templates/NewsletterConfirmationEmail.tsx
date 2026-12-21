import * as React from 'react';
import { Button, Section, Text } from '@react-email/components';
import { EMAIL_BRAND, EMAIL_STYLES, EmailLayout } from './EmailLayout.tsx';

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
      previewText="Welcome to Shroom Bros UK — Subscription Confirmed"
      badge="Customer Copy · Newsletter"
      heading="Subscription Confirmed"
      subheading="You're on the Shroom Bros UK list"
      audience="customer"
      supportEmail={supportEmail}
    >
      <Text style={EMAIL_STYLES.paragraph}>
        Your email address (<strong>{subscriberEmail}</strong>) has been registered for{' '}
        <strong>Shroom Bros UK</strong> product drops, guides, and updates.
      </Text>
      <Text style={EMAIL_STYLES.mutedParagraph}>
        If you did not request these updates or wish to opt out at any time, you can unsubscribe
        with one click below.
      </Text>
      <Section style={{ marginTop: '18px' }}>
        <Button
          href={`${EMAIL_BRAND.siteUrl}/shop`}
          style={{ ...EMAIL_STYLES.primaryButton, marginRight: '10px', marginBottom: '8px' }}
        >
          Browse Shop
        </Button>
        <Button href={unsubscribeUrl} style={EMAIL_STYLES.secondaryButton}>
          Unsubscribe
        </Button>
      </Section>
    </EmailLayout>
  );
}
