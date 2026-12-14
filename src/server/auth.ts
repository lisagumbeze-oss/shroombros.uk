import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { fromNodeHeaders } from 'better-auth/node';
import { and, eq, sql } from 'drizzle-orm';
import type { IncomingHttpHeaders } from 'http';
import { getDb, isDatabaseConfigured } from '../db/client.ts';
import * as schema from '../db/schema.ts';
import { governanceAuditLog, staffRoles, users } from '../db/schema.ts';
import type { UserRole } from '../shared/types.ts';
import {
  sendAdminAccountNotification,
  sendEmailVerificationEmail,
  sendPasswordResetEmail,
} from './email/emailService.ts';

export interface AuthReadinessStatus {
  provider: 'better-auth';
  configured: boolean;
  databaseConfigured: boolean;
  secretConfigured: boolean;
  baseUrl: string;
  reasonIfDisabled?: string;
}

function cleanEnvValue(raw: string | undefined): string {
  const trimmed = raw?.trim() ?? '';
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2)
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

export function isAuthSecretConfigured(): boolean {
  const secret = cleanEnvValue(process.env.BETTER_AUTH_SECRET);
  return (
    secret.length >= 32 &&
    !secret.includes('MY_BETTER_AUTH_SECRET') &&
    !secret.includes('REPLACE_WITH')
  );
}

function isDeployedVercelRuntime(): boolean {
  return (
    process.env.VERCEL === '1' ||
    process.env.VERCEL_ENV === 'preview' ||
    process.env.VERCEL_ENV === 'production'
  );
}

function normalizeOriginCandidate(raw: string | undefined, isHostOnly = false): string | null {
  const trimmed = cleanEnvValue(raw);
  if (!trimmed || trimmed.startsWith('MY_') || trimmed.includes('REPLACE_WITH')) {
    return null;
  }
  const withScheme =
    !/^https?:\/\//i.test(trimmed) && (isHostOnly || !trimmed.includes('://'))
      ? `https://${trimmed}`
      : trimmed;
  try {
    return new URL(withScheme).origin;
  } catch {
    return null;
  }
}

export function resolveBetterAuthBaseUrl(): string {
  const explicitAuth = normalizeOriginCandidate(process.env.BETTER_AUTH_URL);
  if (explicitAuth) return explicitAuth;

  const explicitApp = normalizeOriginCandidate(process.env.APP_URL);
  if (explicitApp) return explicitApp;

  const vercelUrl = normalizeOriginCandidate(process.env.VERCEL_URL, true);
  if (vercelUrl) return vercelUrl;

  if (isDeployedVercelRuntime()) {
    return 'https://shroombros.uk';
  }

  return 'http://localhost:3000';
}

export function getAuthReadinessStatus(): AuthReadinessStatus {
  const databaseConfigured = isDatabaseConfigured();
  const secretConfigured = isAuthSecretConfigured();
  const baseUrl = resolveBetterAuthBaseUrl();
  const invalidLocalhostOnVercel =
    isDeployedVercelRuntime() && /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(baseUrl);
  const configured = databaseConfigured && secretConfigured && !invalidLocalhostOnVercel;

  let reasonIfDisabled: string | undefined;
  if (!databaseConfigured) {
    reasonIfDisabled = 'Neon DATABASE_URL is not configured.';
  } else if (!secretConfigured) {
    reasonIfDisabled = 'BETTER_AUTH_SECRET (minimum 32 characters) is not configured.';
  } else if (invalidLocalhostOnVercel) {
    reasonIfDisabled = 'BETTER_AUTH_URL / APP_URL must not point to localhost in a deployed Vercel environment.';
  }

  return {
    provider: 'better-auth',
    configured,
    databaseConfigured,
    secretConfigured,
    baseUrl,
    reasonIfDisabled,
  };
}

function buildAuthInstance() {
  const db = getDb();
  const readiness = getAuthReadinessStatus();
  if (!db || !readiness.configured) {
    return null;
  }

  const baseURL = readiness.baseUrl;
  const isProd = process.env.NODE_ENV === 'production';
  const useHttpsCookies = isProd || baseURL.startsWith('https://');
  const trustedOriginsSet = new Set<string>([
    baseURL,
    'https://www.shroombros.uk',
    'https://shroombros.uk',
  ]);
  if (!isDeployedVercelRuntime() && !isProd) {
    trustedOriginsSet.add('http://localhost:3000');
    trustedOriginsSet.add('http://127.0.0.1:3000');
  }
  for (const [candidate, hostOnly] of [
    [process.env.APP_URL, false],
    [process.env.BETTER_AUTH_URL, false],
    [process.env.VERCEL_URL, true],
    [process.env.VERCEL_BRANCH_URL, true],
  ] as const) {
    const origin = normalizeOriginCandidate(candidate, hostOnly);
    if (origin) {
      trustedOriginsSet.add(origin);
    }
  }

  return betterAuth({
    appName: 'Shroom Bros UK',
    baseURL,
    basePath: '/api/auth',
    secret: cleanEnvValue(process.env.BETTER_AUTH_SECRET),
    database: drizzleAdapter(db, {
      provider: 'pg',
      schema,
      usePlural: true,
    }),
    trustedOrigins: Array.from(trustedOriginsSet),
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      minPasswordLength: 10,
      maxPasswordLength: 128,
      async sendResetPassword({ user, url, token }) {
        await sendPasswordResetEmail({
          userId: user.id,
          email: user.email,
          recipientName: user.name || user.email,
          resetUrl: url,
          tokenSuffix: token.slice(-12),
        });
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      autoSignInAfterVerification: false,
      expiresIn: 60 * 60,
      async sendVerificationEmail({ user, url, token }) {
        await sendEmailVerificationEmail({
          userId: user.id,
          email: user.email,
          recipientName: user.name || user.email,
          verificationUrl: url,
          tokenSuffix: token.slice(-12),
        });
      },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
    },
    advanced: {
      ipAddress: {
        ipAddressHeaders: ['x-vercel-forwarded-for', 'x-forwarded-for', 'x-real-ip'],
      },
      useSecureCookies: useHttpsCookies,
      defaultCookieAttributes: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
      },
    },
  });
}

type BetterAuthInstance = NonNullable<ReturnType<typeof buildAuthInstance>>;

interface GlobalAuthCache {
  __sbBetterAuth?: BetterAuthInstance;
}

const globalAuthCache = globalThis as unknown as GlobalAuthCache;

export function getBetterAuth(): BetterAuthInstance | null {
  if (!isDatabaseConfigured() || !isAuthSecretConfigured()) {
    return null;
  }
  if (!globalAuthCache.__sbBetterAuth) {
    const instance = buildAuthInstance();
    if (!instance) return null;
    globalAuthCache.__sbBetterAuth = instance;
  }
  return globalAuthCache.__sbBetterAuth;
}

export interface ResolvedBetterAuthSession {
  userId: string;
  email: string;
  name: string;
  emailVerified: boolean;
  role: UserRole;
  sessionId: string;
}

/**
 * Verifies the Better Auth session cookie server-side and resolves trusted staff role
 * exclusively from the Neon `staff_roles` table (defaulting to `CUSTOMER`).
 * Never reads roles from browser headers or request bodies.
 */
export async function resolveServerAuthSession(
  nodeHeaders: IncomingHttpHeaders
): Promise<ResolvedBetterAuthSession | null> {
  const auth = getBetterAuth();
  const db = getDb();
  if (!auth || !db) {
    return null;
  }

  const sessionResult = await auth.api.getSession({
    headers: fromNodeHeaders(nodeHeaders),
  });

  if (!sessionResult || !sessionResult.user || !sessionResult.session) {
    return null;
  }

  const roleRows = await db
    .select({ role: staffRoles.role })
    .from(staffRoles)
    .where(and(eq(staffRoles.userId, sessionResult.user.id), eq(staffRoles.active, true)))
    .limit(1);

  const resolvedRole: UserRole = (roleRows[0]?.role as UserRole | undefined) ?? 'CUSTOMER';

  return {
    userId: sessionResult.user.id,
    email: sessionResult.user.email,
    name: sessionResult.user.name,
    emailVerified: Boolean(sessionResult.user.emailVerified),
    role: resolvedRole,
    sessionId: sessionResult.session.id,
  };
}

/**
 * Owner-controlled staff role provisioning helper.
 * Public sign-up can never invoke this; route middleware restricts it to OWNER_ADMIN.
 */
export async function assignStaffRoleInDb(params: {
  targetEmail: string;
  role: UserRole;
  active: boolean;
  assignedByUserId: string;
  assignedByEmail: string;
  reason?: string;
}): Promise<{ ok: boolean; statusCode: number; error?: string; emailNotificationStatus?: string }> {
  const db = getDb();
  if (!db) {
    return { ok: false, statusCode: 503, error: 'Database is not configured.' };
  }

  const cleanEmail = params.targetEmail.trim().toLowerCase();
  const now = new Date();

  const txResult = await db.transaction(async (tx) => {
    const userRows = await tx
      .select({ id: users.id, email: users.email, name: users.name })
      .from(users)
      .where(eq(users.email, cleanEmail))
      .limit(1);

    const targetUser = userRows[0];
    if (!targetUser) {
      return {
        ok: false as const,
        statusCode: 404,
        error: `No registered Better Auth user found for ${cleanEmail}.`,
      };
    }

    const currentRoleRows = await tx
      .select()
      .from(staffRoles)
      .where(eq(staffRoles.userId, targetUser.id))
      .limit(1);

    const existingRole = currentRoleRows[0];
    const isCurrentlyActiveOwner =
      existingRole?.role === 'OWNER_ADMIN' && existingRole.active === true;
    const wouldRemoveOwnerPrivilege =
      isCurrentlyActiveOwner && (!params.active || params.role !== 'OWNER_ADMIN');

    if (wouldRemoveOwnerPrivilege) {
      const [{ ownerCount }] = await tx
        .select({ ownerCount: sql<number>`count(*)::int` })
        .from(staffRoles)
        .where(and(eq(staffRoles.role, 'OWNER_ADMIN'), eq(staffRoles.active, true)));

      if ((ownerCount ?? 0) <= 1) {
        return {
          ok: false as const,
          statusCode: 409,
          error:
            'Cannot revoke or demote the last active OWNER_ADMIN without provisioning another active OWNER_ADMIN first.',
        };
      }
    }

    await tx
      .insert(staffRoles)
      .values({
        userId: targetUser.id,
        role: params.role,
        assignedByUserId: params.assignedByUserId,
        active: params.active,
        assignedAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: staffRoles.userId,
        set: {
          role: params.role,
          assignedByUserId: params.assignedByUserId,
          active: params.active,
          updatedAt: now,
        },
      });

    await tx.insert(governanceAuditLog).values({
      entityType: 'STAFF',
      entityLabel: targetUser.email,
      productId: null,
      actorUserId: params.assignedByUserId,
      actorEmail: params.assignedByEmail,
      actorRole: 'OWNER_ADMIN',
      action: params.active ? 'STAFF_ROLE_UPDATED' : 'STAFF_ACCESS_DEACTIVATED',
      fromState: null,
      toState: null,
      reason:
        params.reason?.trim() ||
        `Owner updated role for ${targetUser.email} to ${params.role} (active=${params.active}).`,
      revisionSnapshot: {
        targetUserId: targetUser.id,
        targetEmail: targetUser.email,
        previousRole: existingRole?.role ?? 'CUSTOMER',
        previousActive: existingRole?.active ?? false,
        newRole: params.role,
        newActive: params.active,
      },
    });

    return { ok: true as const, targetUser };
  });

  if (!txResult.ok) {
    return txResult;
  }

  let emailNotificationStatus = 'SKIPPED_UNCONFIGURED';
  try {
    const emailOutcome = await sendAdminAccountNotification({
      eventKey: `${txResult.targetUser.id}:${params.role}:${now.toISOString()}`,
      targetEmail: txResult.targetUser.email,
      assignedRole: params.active ? params.role : `${params.role} (REVOKED)`,
      assignedByEmail: params.assignedByEmail,
      timestamp: now.toISOString(),
    });
    emailNotificationStatus = emailOutcome.deliveryStatus;
  } catch {
    emailNotificationStatus = 'FAILED';
  }

  return { ok: true, statusCode: 200, emailNotificationStatus };
}

export async function listStaffRolesFromDb(): Promise<
  Array<{
    userId: string;
    email: string;
    name: string;
    role: UserRole;
    active: boolean;
    assignedAt: string;
  }>
> {
  const db = getDb();
  if (!db) {
    throw new Error('DATABASE_NOT_CONFIGURED');
  }

  const rows = await db
    .select({
      userId: staffRoles.userId,
      email: users.email,
      name: users.name,
      role: staffRoles.role,
      active: staffRoles.active,
      assignedAt: staffRoles.assignedAt,
    })
    .from(staffRoles)
    .innerJoin(users, eq(staffRoles.userId, users.id));

  return rows.map((row) => ({
    userId: row.userId,
    email: row.email,
    name: row.name,
    role: row.role as UserRole,
    active: row.active,
    assignedAt: row.assignedAt.toISOString(),
  }));
}
