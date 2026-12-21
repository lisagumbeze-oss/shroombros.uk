import * as React from 'react';
import { Button, Section, Text } from '@react-email/components';
import { EMAIL_BRAND, EMAIL_STYLES, EmailLayout } from './EmailLayout.tsx';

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
      previewText={`[New Inquiry] ${topic} (${referenceCode})`}
      badge="Admin Copy · Contact Inquiry"
      heading={`Customer Inquiry · ${referenceCode}`}
      subheading={`${topic} — from ${senderName}`}
      audience="admin"
    >
      <Text style={EMAIL_STYLES.paragraph}>
        A new contact form submission was received on <strong>shroombros.uk/contact</strong>.
        Replying to this email responds directly to the customer.
      </Text>

      <Section style={EMAIL_STYLES.card}>
        <Text style={EMAIL_STYLES.sectionLabel}>Sender Details</Text>
        <Text style={{ fontSize: '13px', lineHeight: '1.7', margin: 0, color: EMAIL_BRAND.body }}>
          <strong>Reference:</strong> {referenceCode}
          <br />
          <strong>Name:</strong> {senderName}
          <br />
          <strong>Email:</strong> {senderEmail}
          <br />
          <strong>Topic:</strong> {topic}
        </Text>
      </Section>

      <Section style={EMAIL_STYLES.card}>
        <Text style={EMAIL_STYLES.sectionLabel}>Message</Text>
        <Text
          style={{
            backgroundColor: '#ffffff',
            border: `1px solid ${EMAIL_BRAND.border}`,
            borderRadius: '6px',
            color: EMAIL_BRAND.ink,
            fontSize: '14px',
            lineHeight: '1.65',
            margin: 0,
            padding: '14px 16px',
            whiteSpace: 'pre-wrap',
          }}
        >
          {message}
        </Text>
      </Section>

      <Section style={{ marginTop: '14px' }}>
        <Button href={`mailto:${senderEmail}?subject=${encodeURIComponent(`Re: ${topic} (${referenceCode})`)}`} style={EMAIL_STYLES.primaryButton}>
          Reply to {senderName}
        </Button>
      </Section>
    </EmailLayout>
  );
}
