import * as React from 'react';
import {
  Body,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Img,
  Preview,
  Section,
  Text,
} from '@react-email/components';

interface EmailLayoutProps {
  previewText: string;
  heading: string;
  children: React.ReactNode;
  supportEmail?: string;
}

export function EmailLayout({
  previewText,
  heading,
  children,
  supportEmail = 'support@shroombros.uk',
}: EmailLayoutProps) {
  return (
    <Html lang="en-GB">
      <Head />
      <Preview>{previewText}</Preview>
      <Body
        style={{
          backgroundColor: '#F7F4EC',
          color: '#202522',
          fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
          margin: 0,
          padding: '32px 16px',
        }}
      >
        <Container
          style={{
            backgroundColor: '#FBF9F4',
            border: '1px solid #DFD9CE',
            borderRadius: '10px',
            margin: '0 auto',
            maxWidth: '600px',
            overflow: 'hidden',
          }}
        >
          <Section
            style={{
              backgroundColor: '#0b0914',
              padding: '24px 32px',
            }}
          >
            <Img
              src="https://shroombros.uk/logo.png"
              alt="Shroom Bros UK"
              width="136"
              style={{ marginBottom: '10px', display: 'block' }}
            />
            <Text
              style={{
                color: '#D5AA59',
                fontSize: '11px',
                fontWeight: 600,
                letterSpacing: '0.08em',
                margin: 0,
                textTransform: 'uppercase',
              }}
            >
              Shroom Bros UK
            </Text>
            <Heading
              as="h1"
              style={{
                color: '#F7F4EC',
                fontFamily: 'Georgia, serif',
                fontSize: '24px',
                fontWeight: 500,
                lineHeight: '1.25',
                margin: '8px 0 0',
              }}
            >
              {heading}
            </Heading>
          </Section>

          <Section style={{ padding: '28px 32px' }}>{children}</Section>

          <Hr style={{ borderColor: '#E5DFD3', margin: '0 32px' }} />

          <Section style={{ padding: '20px 32px 28px' }}>
            <Text style={{ color: '#545C56', fontSize: '12px', lineHeight: '1.6', margin: 0 }}>
              Shroom Bros UK · United Kingdom · Support:{' '}
              <a href={`mailto:${supportEmail}`} style={{ color: '#183D32' }}>
                {supportEmail}
              </a>
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
