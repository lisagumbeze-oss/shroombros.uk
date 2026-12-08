import { Resend } from 'resend';

export interface EmailConfigStatus {
  apiKeyConfigured: boolean;
  senderConfigured: boolean;
  verifiedDomainActive: boolean;
  canSend: boolean;
  emailFrom: string;
  supportEmail: string;
  reasonIfDisabled?: string;
}

const DEFAULT_FROM = 'Shroom Bros UK <support@shroombros.uk>';
const DEFAULT_SUPPORT_EMAIL = 'support@shroombros.uk';

export function getEmailConfigStatus(): EmailConfigStatus {
  const apiKey = process.env.RESEND_API_KEY?.trim() ?? '';
  const emailFrom = process.env.EMAIL_FROM?.trim() || DEFAULT_FROM;
  const supportEmail = process.env.SUPPORT_EMAIL?.trim() || DEFAULT_SUPPORT_EMAIL;
  const domainVerifiedFlag = process.env.RESEND_DOMAIN_VERIFIED === 'true';

  const apiKeyConfigured =
    apiKey.length > 0 && !apiKey.includes('MY_RESEND_API_KEY') && apiKey.startsWith('re_');

  const senderConfigured =
    emailFrom.includes('@') && !emailFrom.includes('example.com') && !emailFrom.includes('MY_');

  // Sending from shroombros.uk requires both a valid RESEND_API_KEY and explicit domain verification confirmation
  const verifiedDomainActive = domainVerifiedFlag || !emailFrom.toLowerCase().includes('shroombros.uk');

  let reasonIfDisabled: string | undefined;
  if (!apiKeyConfigured) {
    reasonIfDisabled = 'RESEND_API_KEY is missing or unconfigured.';
  } else if (!senderConfigured) {
    reasonIfDisabled = 'EMAIL_FROM is not configured with a valid sender address.';
  } else if (!verifiedDomainActive) {
    reasonIfDisabled =
      'Sending from shroombros.uk is held until RESEND_DOMAIN_VERIFIED=true confirms domain DNS verification in Resend.';
  }

  return {
    apiKeyConfigured,
    senderConfigured,
    verifiedDomainActive,
    canSend: apiKeyConfigured && senderConfigured && verifiedDomainActive,
    emailFrom,
    supportEmail,
    reasonIfDisabled,
  };
}

let cachedResendClient: Resend | null = null;

export function getResendClient(): Resend | null {
  const status = getEmailConfigStatus();
  if (!status.canSend) {
    return null;
  }
  if (!cachedResendClient) {
    cachedResendClient = new Resend(process.env.RESEND_API_KEY!.trim());
  }
  return cachedResendClient;
}
