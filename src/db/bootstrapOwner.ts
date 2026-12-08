import { hashPassword } from 'better-auth/crypto';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { and, eq } from 'drizzle-orm';
import { getDb, isDatabaseConfigured } from './client.ts';
import { accounts, governanceAuditLog, staffRoles, users } from './schema.ts';

dotenv.config();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export interface OwnerBootstrapInput {
  email: string;
  name: string;
  password: string;
}

export interface OwnerBootstrapResult {
  status: 'BOOTSTRAPPED' | 'IDEMPOTENT_ALREADY_EXISTS' | 'LOCKED_OTHER_OWNER';
  email: string;
  userId?: string;
  message: string;
}

/**
 * Controlled, idempotent, self-locking initial OWNER_ADMIN bootstrap operation.
 *
 * Security invariants:
 * - CLI/server-only; never exposed as an HTTP route.
 * - Refuses to create a second OWNER_ADMIN once any active OWNER_ADMIN exists.
 * - Idempotent when re-run for the same already-provisioned initial owner email.
 * - Never promotes users via client requests or unverified sign-up.
 */
export async function bootstrapInitialOwnerAdmin(
  input: OwnerBootstrapInput
): Promise<OwnerBootstrapResult> {
  if (!isDatabaseConfigured()) {
    throw new Error('DATABASE_URL is not configured with a Neon PostgreSQL connection string.');
  }

  const db = getDb();
  if (!db) {
    throw new Error('Unable to acquire Neon PostgreSQL database handle.');
  }

  const cleanEmail = input.email.trim().toLowerCase();
  const cleanName = input.name.trim();

  if (!EMAIL_REGEX.test(cleanEmail)) {
    throw new Error('BOOTSTRAP_OWNER_EMAIL must be a valid email address.');
  }
  if (cleanName.length < 2 || cleanName.length > 100) {
    throw new Error('BOOTSTRAP_OWNER_NAME must be between 2 and 100 characters.');
  }
  if (input.password.length < 12 || input.password.length > 128) {
    throw new Error('BOOTSTRAP_OWNER_PASSWORD must be 12–128 characters.');
  }

  const passwordHash = await hashPassword(input.password);
  const now = new Date();

  return db.transaction(async (tx) => {
    const existingOwners = await tx
      .select({
        userId: staffRoles.userId,
        email: users.email,
      })
      .from(staffRoles)
      .innerJoin(users, eq(staffRoles.userId, users.id))
      .where(and(eq(staffRoles.role, 'OWNER_ADMIN'), eq(staffRoles.active, true)))
      .limit(1);

    if (existingOwners[0]) {
      const existingEmail = existingOwners[0].email.toLowerCase();
      if (existingEmail === cleanEmail) {
        return {
          status: 'IDEMPOTENT_ALREADY_EXISTS',
          email: existingEmail,
          userId: existingOwners[0].userId,
          message:
            'Initial OWNER_ADMIN is already provisioned for this email; bootstrap remains locked with zero duplicate records.',
        };
      }
      return {
        status: 'LOCKED_OTHER_OWNER',
        email: existingEmail,
        message:
          'Bootstrap disabled: an active OWNER_ADMIN already exists. Additional staff must be provisioned by an authenticated OWNER_ADMIN via /admin/staff.',
      };
    }

    const [existingUser] = await tx
      .select()
      .from(users)
      .where(eq(users.email, cleanEmail))
      .limit(1);

    let userId: string;
    if (existingUser) {
      userId = existingUser.id;
      await tx
        .update(users)
        .set({ name: cleanName, emailVerified: true, updatedAt: now })
        .where(eq(users.id, userId));
    } else {
      userId = crypto.randomUUID();
      await tx.insert(users).values({
        id: userId,
        name: cleanName,
        email: cleanEmail,
        emailVerified: true,
        createdAt: now,
        updatedAt: now,
      });
    }

    const [existingAccount] = await tx
      .select()
      .from(accounts)
      .where(and(eq(accounts.userId, userId), eq(accounts.providerId, 'credential')))
      .limit(1);

    if (existingAccount) {
      await tx
        .update(accounts)
        .set({ password: passwordHash, updatedAt: now })
        .where(eq(accounts.id, existingAccount.id));
    } else {
      await tx.insert(accounts).values({
        id: crypto.randomUUID(),
        accountId: userId,
        providerId: 'credential',
        userId,
        password: passwordHash,
        createdAt: now,
        updatedAt: now,
      });
    }

    await tx
      .insert(staffRoles)
      .values({
        userId,
        role: 'OWNER_ADMIN',
        assignedByUserId: userId,
        active: true,
        assignedAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: staffRoles.userId,
        set: {
          role: 'OWNER_ADMIN',
          assignedByUserId: userId,
          active: true,
          updatedAt: now,
        },
      });

    await tx.insert(governanceAuditLog).values({
      entityType: 'STAFF',
      entityLabel: cleanEmail,
      productId: null,
      actorUserId: userId,
      actorEmail: cleanEmail,
      actorRole: 'OWNER_ADMIN',
      action: 'INITIAL_OWNER_BOOTSTRAPPED',
      fromState: null,
      toState: null,
      reason: 'Controlled CLI initial OWNER_ADMIN provisioning executed.',
      revisionSnapshot: {
        userId,
        role: 'OWNER_ADMIN',
        bootstrapLockedAfterInit: true,
      },
    });

    return {
      status: 'BOOTSTRAPPED',
      email: cleanEmail,
      userId,
      message:
        'Initial OWNER_ADMIN provisioned and verified. Bootstrap is now locked against creating another owner.',
    };
  });
}

async function runCli(): Promise<void> {
  const email = process.env.BOOTSTRAP_OWNER_EMAIL ?? '';
  const name = process.env.BOOTSTRAP_OWNER_NAME ?? 'Shroom Bros Store Owner';
  const password = process.env.BOOTSTRAP_OWNER_PASSWORD ?? '';

  const result = await bootstrapInitialOwnerAdmin({ email, name, password });
  console.log(`[${result.status}] ${result.message}`);
  if (result.status === 'LOCKED_OTHER_OWNER') {
    process.exit(1);
  }
}

const isDirectExecution =
  typeof process.argv[1] === 'string' && process.argv[1].endsWith('bootstrapOwner.ts');

if (isDirectExecution) {
  runCli()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(
        'Owner bootstrap failed:',
        err instanceof Error ? err.message : 'Unexpected error'
      );
      process.exit(1);
    });
}
