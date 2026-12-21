import crypto from 'crypto';
import { and, desc, eq, gte } from 'drizzle-orm';
import { getDb, isDatabaseConfigured } from '../../db/client.ts';
import { contactSubmissions, newsletterSubscribers } from '../../db/schema.ts';
import {
  sendContactFormEmails,
  sendNewsletterConfirmationEmail,
} from '../email/emailService.ts';

const RECENT_CONTACT_WINDOW_MS = 10 * 60 * 1000;
const memoryContactDedupeMap = new Map<string, number>();

export function resetContactDedupeForTest(): void {
  memoryContactDedupeMap.clear();
}

export function computeContactDedupeHash(input: {
  email: string;
  topic: string;
  message: string;
}): string {
  const normalized = [
    input.email.trim().toLowerCase(),
    input.topic.trim(),
    input.message.trim().replace(/\s+/g, ' ').toLowerCase(),
  ].join('|');
  return crypto.createHash('sha256').update(normalized).digest('hex');
}

export async function recordNewsletterSubscription(params: {
  email: string;
  consentSource?: string;
  appBaseUrl: string;
}): Promise<{
  accepted: boolean;
  persisted: boolean;
  alreadySubscribed: boolean;
  emailStatus: string;
  message: string;
}> {
  const cleanEmail = params.email.trim().toLowerCase();
  const consentSource = params.consentSource ?? 'storefront_footer';
  const db = getDb();

  if (!db || !isDatabaseConfigured()) {
    const demoToken = crypto.randomBytes(16).toString('hex');
    let emailStatus = 'SKIPPED_UNCONFIGURED';
    try {
      const emailOutcome = await sendNewsletterConfirmationEmail({
        subscriberId: `demo-${demoToken}`,
        email: cleanEmail,
        unsubscribeUrl: `${params.appBaseUrl}/api/newsletter/unsubscribe?token=${demoToken}`,
        consentSource,
      });
      emailStatus = emailOutcome.deliveryStatus;
    } catch {
      emailStatus = 'SKIPPED_UNCONFIGURED';
    }

    return {
      accepted: true,
      persisted: false,
      alreadySubscribed: false,
      emailStatus,
      message: `Validation passed for ${cleanEmail}. Connect Neon DATABASE_URL to persist newsletter consent records.`,
    };
  }

  const existing = await db
    .select()
    .from(newsletterSubscribers)
    .where(eq(newsletterSubscribers.email, cleanEmail))
    .limit(1);

  const now = new Date();
  let subscriberId: string;
  let unsubscribeToken: string;
  let alreadySubscribed = false;

  if (existing[0]) {
    subscriberId = existing[0].id;
    unsubscribeToken = existing[0].unsubscribeToken;
    alreadySubscribed = existing[0].status === 'SUBSCRIBED';

    if (!alreadySubscribed) {
      await db
        .update(newsletterSubscribers)
        .set({
          status: 'SUBSCRIBED',
          consentRecorded: true,
          consentSource,
          consentedAt: now,
          unsubscribedAt: null,
          updatedAt: now,
        })
        .where(eq(newsletterSubscribers.id, existing[0].id));
    }
  } else {
    unsubscribeToken = crypto.randomBytes(24).toString('hex');
    const [inserted] = await db
      .insert(newsletterSubscribers)
      .values({
        email: cleanEmail,
        status: 'SUBSCRIBED',
        consentRecorded: true,
        consentSource,
        unsubscribeToken,
        consentedAt: now,
      })
      .returning();
    subscriberId = inserted.id;
  }

  let emailStatus = 'SKIPPED_UNCONFIGURED';
  if (!alreadySubscribed) {
    try {
      const emailOutcome = await sendNewsletterConfirmationEmail({
        subscriberId,
        email: cleanEmail,
        unsubscribeUrl: `${params.appBaseUrl}/api/newsletter/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`,
        consentSource,
      });
      emailStatus = emailOutcome.deliveryStatus;
    } catch {
      emailStatus = 'FAILED';
    }
  }

  return {
    accepted: true,
    persisted: true,
    alreadySubscribed,
    emailStatus,
    message: alreadySubscribed
      ? `${cleanEmail} is already registered for Shroom Bros UK updates.`
      : `Consent recorded for ${cleanEmail}. Thank you for subscribing to Shroom Bros UK updates.`,
  };
}

export async function unsubscribeNewsletterByToken(token: string): Promise<{
  ok: boolean;
  message: string;
}> {
  const cleanToken = token.trim();
  if (!/^[a-f0-9]{16,128}$/i.test(cleanToken)) {
    return { ok: false, message: 'Invalid unsubscribe token format.' };
  }

  const db = getDb();
  if (!db || !isDatabaseConfigured()) {
    return {
      ok: false,
      message: 'Newsletter unsubscribe requires an active Neon database connection.',
    };
  }

  const existing = await db
    .select()
    .from(newsletterSubscribers)
    .where(eq(newsletterSubscribers.unsubscribeToken, cleanToken))
    .limit(1);

  if (!existing[0]) {
    return { ok: false, message: 'Unsubscribe link not found or expired.' };
  }

  const now = new Date();
  await db
    .update(newsletterSubscribers)
    .set({
      status: 'UNSUBSCRIBED',
      unsubscribedAt: now,
      updatedAt: now,
    })
    .where(eq(newsletterSubscribers.id, existing[0].id));

  return {
    ok: true,
    message: `${existing[0].email} has been unsubscribed from Shroom Bros UK mailing updates.`,
  };
}

export async function recordContactSubmission(params: {
  name: string;
  email: string;
  topic: string;
  message: string;
}): Promise<{
  accepted: boolean;
  duplicateDetected: boolean;
  persisted: boolean;
  referenceCode?: string;
  emailDispatch?: {
    supportNotificationStatus: string;
    customerAcknowledgementStatus: string;
  };
  message: string;
}> {
  const dedupeHash = computeContactDedupeHash(params);
  const windowStart = new Date(Date.now() - RECENT_CONTACT_WINDOW_MS);
  const db = getDb();

  if (!db || !isDatabaseConfigured()) {
    const prevTimestamp = memoryContactDedupeMap.get(dedupeHash);
    if (prevTimestamp && prevTimestamp > windowStart.getTime()) {
      return {
        accepted: false,
        duplicateDetected: true,
        persisted: false,
        message: 'A matching inquiry was recently submitted. Please wait before resending.',
      };
    }

    memoryContactDedupeMap.set(dedupeHash, Date.now());
    const referenceCode = `SB-INQ-${Date.now().toString(36).toUpperCase()}`;

    let supportNotificationStatus = 'SKIPPED_UNCONFIGURED';
    let customerAcknowledgementStatus = 'SKIPPED_UNCONFIGURED';
    try {
      const dispatch = await sendContactFormEmails({
        referenceCode,
        name: params.name,
        email: params.email,
        topic: params.topic,
        message: params.message,
      });
      supportNotificationStatus = dispatch.supportNotification.deliveryStatus;
      customerAcknowledgementStatus = dispatch.customerAcknowledgement.deliveryStatus;
    } catch {
      // Never fail contact endpoint because Resend is unconfigured
    }

    return {
      accepted: true,
      duplicateDetected: false,
      persisted: false,
      referenceCode,
      emailDispatch: {
        supportNotificationStatus,
        customerAcknowledgementStatus,
      },
      message: `Inquiry validated (${referenceCode}). Connect Neon DATABASE_URL for persistent storage; direct support is available at support@shroombros.uk.`,
    };
  }

  const recentMatches = await db
    .select({ id: contactSubmissions.id })
    .from(contactSubmissions)
    .where(
      and(
        eq(contactSubmissions.dedupeHash, dedupeHash),
        gte(contactSubmissions.createdAt, windowStart)
      )
    )
    .orderBy(desc(contactSubmissions.createdAt))
    .limit(1);

  if (recentMatches[0]) {
    return {
      accepted: false,
      duplicateDetected: true,
      persisted: false,
      message: 'A matching inquiry was already received recently. Please avoid duplicate submissions.',
    };
  }

  const referenceCode = `SB-INQ-${Date.now().toString(36).toUpperCase()}-${crypto
    .randomBytes(2)
    .toString('hex')
    .toUpperCase()}`;

  await db.insert(contactSubmissions).values({
    referenceCode,
    name: params.name,
    email: params.email,
    topic: params.topic,
    message: params.message,
    dedupeHash,
    status: 'RECEIVED',
  });

  let supportNotificationStatus = 'FAILED';
  let customerAcknowledgementStatus = 'FAILED';
  try {
    const dispatch = await sendContactFormEmails({
      referenceCode,
      name: params.name,
      email: params.email,
      topic: params.topic,
      message: params.message,
    });
    supportNotificationStatus = dispatch.supportNotification.deliveryStatus;
    customerAcknowledgementStatus = dispatch.customerAcknowledgement.deliveryStatus;
  } catch {
    // Primary contact record is safely persisted in PostgreSQL
  }

  return {
    accepted: true,
    duplicateDetected: false,
    persisted: true,
    referenceCode,
    emailDispatch: {
      supportNotificationStatus,
      customerAcknowledgementStatus,
    },
    message: `Inquiry logged under reference ${referenceCode}. Our UK support team responds via support@shroombros.uk.`,
  };
}
