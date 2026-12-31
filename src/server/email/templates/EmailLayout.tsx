import * as React from 'react';
import {
  Body,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Text,
} from '@react-email/components';

export const EMAIL_BRAND = {
  primary: '#c81284',
  primaryDark: '#a10d6a',
  accent: '#2aded7',
  ink: '#191919',
  body: '#24272d',
  muted: '#5a5e66',
  border: '#eaeaec',
  surface: '#f8f7fa',
  canvas: '#f4f3f7',
  logoUrl: 'https://shroombros.uk/logo.png',
  siteUrl: 'https://shroombros.uk',
  whatsappUrl: 'https://shroombros.uk/contact/whatsapp?ctx=email&loc=email',
  telegramUrl: 'https://shroombros.uk/contact/telegram?ctx=email&loc=email',
  supportEmail: 'support@shroombros.uk',
} as const;

export const EMAIL_STYLES = {
  paragraph: {
    color: EMAIL_BRAND.body,
    fontSize: '14px',
    lineHeight: '1.65',
    margin: '0 0 14px',
  },
  mutedParagraph: {
    color: EMAIL_BRAND.muted,
    fontSize: '13px',
    lineHeight: '1.6',
    margin: '0 0 14px',
  },
  card: {
    backgroundColor: EMAIL_BRAND.surface,
    border: `1px solid ${EMAIL_BRAND.border}`,
    borderRadius: '10px',
    padding: '18px 20px',
    margin: '16px 0',
  },
  sectionLabel: {
    color: EMAIL_BRAND.primary,
    fontSize: '11px',
    fontWeight: 700,
    letterSpacing: '0.08em',
    margin: '0 0 8px',
    textTransform: 'uppercase' as const,
  },
  primaryButton: {
    backgroundColor: EMAIL_BRAND.primary,
    borderRadius: '8px',
    color: '#ffffff',
    display: 'inline-block',
    fontSize: '13px',
    fontWeight: 700,
    padding: '12px 22px',
    textDecoration: 'none',
  },
  secondaryButton: {
    backgroundColor: '#ffffff',
    border: `1px solid ${EMAIL_BRAND.border}`,
    borderRadius: '8px',
    color: EMAIL_BRAND.ink,
    display: 'inline-block',
    fontSize: '13px',
    fontWeight: 700,
    padding: '11px 20px',
    textDecoration: 'none',
  },
  whatsappButton: {
    backgroundColor: '#25D366',
    borderRadius: '8px',
    color: '#ffffff',
    display: 'inline-block',
    fontSize: '13px',
    fontWeight: 700,
    padding: '12px 22px',
    textDecoration: 'none',
  },
  telegramButton: {
    backgroundColor: '#229ED9',
    borderRadius: '8px',
    color: '#ffffff',
    display: 'inline-block',
    fontSize: '13px',
    fontWeight: 700,
    padding: '12px 22px',
    textDecoration: 'none',
  },
} as const;

interface EmailLayoutProps {
  previewText: string;
  heading: string;
  subheading?: string;
  badge?: string;
  audience?: 'customer' | 'admin';
  children: React.ReactNode;
  supportEmail?: string;
}

export function EmailLayout({
  previewText,
  heading,
  subheading,
  badge,
  audience = 'customer',
  children,
  supportEmail = EMAIL_BRAND.supportEmail,
}: EmailLayoutProps) {
  const isAdmin = audience === 'admin';
  const badgeText = badge ?? (isAdmin ? 'Admin Notification' : 'Shroom Bros UK');

  return (
    <Html lang="en-GB">
      <Head />
      <Preview>{previewText}</Preview>
      <Body
        style={{
          backgroundColor: EMAIL_BRAND.canvas,
          color: EMAIL_BRAND.body,
          fontFamily: "'Lato', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
          margin: 0,
          padding: '28px 14px',
        }}
      >
        <Container
          style={{
            backgroundColor: '#ffffff',
            border: `1px solid ${EMAIL_BRAND.border}`,
            borderRadius: '14px',
            margin: '0 auto',
            maxWidth: '620px',
            overflow: 'hidden',
            boxShadow: '0 4px 20px rgba(25, 25, 25, 0.05)',
          }}
        >
          {/* Brand Top Accent Strip */}
          <Section
            style={{
              background: isAdmin
                ? 'linear-gradient(90deg, #191919 0%, #c81284 65%, #2aded7 100%)'
                : 'linear-gradient(90deg, #c81284 0%, #a10d6a 60%, #2aded7 100%)',
              height: '5px',
              lineHeight: '5px',
              fontSize: '1px',
            }}
          >
            &nbsp;
          </Section>

          {/* Header with Official Logo */}
          <Section
            style={{
              backgroundColor: isAdmin ? '#181622' : '#ffffff',
              borderBottom: isAdmin ? 'none' : `1px solid ${EMAIL_BRAND.border}`,
              padding: '26px 32px 22px',
            }}
          >
            <Link href={EMAIL_BRAND.siteUrl} style={{ textDecoration: 'none' }}>
              <Img
                src={EMAIL_BRAND.logoUrl}
                alt="Shroom Bros UK"
                width="148"
                style={{ display: 'block', height: 'auto', marginBottom: '14px' }}
              />
            </Link>
            <Text
              style={{
                backgroundColor: isAdmin ? 'rgba(200, 18, 132, 0.22)' : '#fdf3f9',
                border: isAdmin
                  ? '1px solid rgba(200, 18, 132, 0.55)'
                  : '1px solid rgba(200, 18, 132, 0.2)',
                borderRadius: '999px',
                color: isAdmin ? '#2aded7' : EMAIL_BRAND.primary,
                display: 'inline-block',
                fontSize: '11px',
                fontWeight: 700,
                letterSpacing: '0.08em',
                margin: '0 0 10px',
                padding: '4px 10px',
                textTransform: 'uppercase',
              }}
            >
              {badgeText}
            </Text>
            <Heading
              as="h1"
              style={{
                color: isAdmin ? '#ffffff' : EMAIL_BRAND.ink,
                fontFamily: "'Marcellus', Georgia, 'Times New Roman', serif",
                fontSize: '25px',
                fontWeight: 400,
                lineHeight: '1.25',
                margin: '0',
              }}
            >
              {heading}
            </Heading>
            {subheading ? (
              <Text
                style={{
                  color: isAdmin ? '#c9c6d4' : EMAIL_BRAND.muted,
                  fontSize: '13px',
                  lineHeight: '1.5',
                  margin: '6px 0 0',
                }}
              >
                {subheading}
              </Text>
            ) : null}
          </Section>

          {/* Main Content */}
          <Section style={{ padding: '26px 32px 20px' }}>{children}</Section>

          <Hr style={{ borderColor: EMAIL_BRAND.border, margin: '8px 32px 0' }} />

          {/* Footer */}
          <Section
            style={{
              backgroundColor: EMAIL_BRAND.surface,
              padding: '20px 32px 24px',
            }}
          >
            <Text
              style={{
                color: EMAIL_BRAND.muted,
                fontSize: '12px',
                lineHeight: '1.6',
                margin: '0 0 6px',
              }}
            >
              <strong style={{ color: EMAIL_BRAND.ink }}>Shroom Bros UK</strong> ·{' '}
              <Link
                href={EMAIL_BRAND.siteUrl}
                style={{ color: EMAIL_BRAND.primary, textDecoration: 'none', fontWeight: 600 }}
              >
                shroombros.uk
              </Link>{' '}
              · Support:{' '}
              <Link
                href={`mailto:${supportEmail}`}
                style={{ color: EMAIL_BRAND.primary, textDecoration: 'none', fontWeight: 600 }}
              >
                {supportEmail}
              </Link>
            </Text>
            <Text
              style={{
                color: '#7a7e87',
                fontSize: '11px',
                lineHeight: '1.5',
                margin: 0,
              }}
            >
              Support Hours: 9:00 am – 5:00 pm, Monday to Saturday (UK) ·{' '}
              <Link
                href={EMAIL_BRAND.whatsappUrl}
                style={{ color: '#128C7E', textDecoration: 'underline' }}
              >
                Chat on WhatsApp
              </Link>{' '}
              ·{' '}
              <Link
                href={EMAIL_BRAND.telegramUrl}
                style={{ color: '#1b86ba', textDecoration: 'underline' }}
              >
                Message on Telegram
              </Link>
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
