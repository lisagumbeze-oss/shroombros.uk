import * as React from 'react';
import { Button, Section, Text } from '@react-email/components';
import { EMAIL_BRAND, EMAIL_STYLES, EmailLayout } from './EmailLayout.tsx';

export interface ContactCustomerAcknowledgementProps {
  referenceCode: string;
  customerName: string;
  topic: string;
  message?: string;
  supportEmail: string;
}

export function ContactCustomerAcknowledgementEmail({
  referenceCode,
  customerName,
  topic,
  message,
  supportEmail,
}: ContactCustomerAcknowledgementProps) {
  return (
    <EmailLayout
      previewText={`We received your message (${referenceCode})`}
      badge="Customer Copy · Support"
      heading="We have received your message"
      subheading={`Reference: ${referenceCode}`}
      audience="customer"
      supportEmail={supportEmail}
    >
      <Text style={EMAIL_STYLES.paragraph}>Hello {customerName},</Text>
      <Text style={EMAIL_STYLES.paragraph}>
        Thank you for contacting <strong>Shroom Bros UK</strong> regarding <strong>{topic}</strong>.
        Our UK support team has received your inquiry and will reply promptly during support hours
        (9:00 am – 5:00 pm, Monday to Saturday).
      </Text>

      <Section style={EMAIL_STYLES.card}>
        <Text style={EMAIL_STYLES.sectionLabel}>Your Inquiry Summary</Text>
        <Text style={{ fontSize: '13px', lineHeight: '1.65', margin: 0, color: EMAIL_BRAND.body }}>
          <strong>Reference:</strong> {referenceCode}
          <br />
          <strong>Topic:</strong> {topic}
        </Text>
        {message ? (
          <Text
            style={{
              backgroundColor: '#ffffff',
              border: `1px solid ${EMAIL_BRAND.border}`,
              borderRadius: '6px',
              color: EMAIL_BRAND.muted,
              fontSize: '13px',
              lineHeight: '1.6',
              margin: '12px 0 0',
              padding: '12px 14px',
              whiteSpace: 'pre-wrap',
            }}
          >
            {message}
          </Text>
        ) : null}
      </Section>

      <Text style={EMAIL_STYLES.mutedParagraph}>
        Need a faster response? You can reply directly to{' '}
        <strong>{supportEmail}</strong> or message us on WhatsApp quoting{' '}
        <strong>{referenceCode}</strong>.
      </Text>

      <Section style={{ marginTop: '14px' }}>
        <Button
          href={EMAIL_BRAND.whatsappUrl}
          style={{ ...EMAIL_STYLES.whatsappButton, marginRight: '10px', marginBottom: '8px' }}
        >
          Chat on WhatsApp
        </Button>
        <Button href={EMAIL_BRAND.telegramUrl} style={EMAIL_STYLES.telegramButton}>
          Message on Telegram
        </Button>
      </Section>
    </EmailLayout>
  );
}
