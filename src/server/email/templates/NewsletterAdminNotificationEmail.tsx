import * as React from 'react';
import { Section, Text } from '@react-email/components';
import { EMAIL_BRAND, EMAIL_STYLES, EmailLayout } from './EmailLayout.tsx';

export interface NewsletterAdminNotificationProps {
  subscriberEmail: string;
  consentSource: string;
  subscribedAt: string;
}

export function NewsletterAdminNotificationEmail({
  subscriberEmail,
  consentSource,
  subscribedAt,
}: NewsletterAdminNotificationProps) {
  return (
    <EmailLayout
      previewText={`[New Subscriber] ${subscriberEmail}`}
      badge="Admin Copy · Newsletter"
      heading="New Newsletter Subscriber"
      subheading="Consent recorded on Shroom Bros UK"
      audience="admin"
    >
      <Text style={EMAIL_STYLES.paragraph}>
        A new visitor has subscribed to Shroom Bros UK updates.
      </Text>
      <Section style={EMAIL_STYLES.card}>
        <Text style={EMAIL_STYLES.sectionLabel}>Subscription Details</Text>
        <Text style={{ fontSize: '13px', lineHeight: '1.7', margin: 0, color: EMAIL_BRAND.body }}>
          <strong>Email:</strong> {subscriberEmail}
          <br />
          <strong>Source:</strong> {consentSource}
          <br />
          <strong>Recorded At (UTC):</strong> {subscribedAt}
        </Text>
      </Section>
    </EmailLayout>
  );
}
