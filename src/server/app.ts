import { toNodeHandler } from 'better-auth/node';
import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import { checkDatabaseConnectivity } from '../db/client.ts';
import {
  assignStaffRoleInDb,
  getAuthReadinessStatus,
  getBetterAuth,
  listStaffRolesFromDb,
  resolveServerAuthSession,
} from './auth.ts';
import {
  type AuthenticatedRequest,
  betterAuthSessionResolver,
  requireServerRoles,
  type SessionResolverAdapter,
} from './authRbac.ts';
import { listOutboxRecords, retryFailedOutboxEmails } from './email/emailService.ts';
import { getEmailConfigStatus } from './email/resendClient.ts';
import { validateServerEnv } from './env.ts';
import { createRateLimitMiddleware } from './rateLimit.ts';
import {
  adjustVariantInventory,
  archiveAdminProduct,
  createAdminCategory,
  createAdminProduct,
  deleteOrReassignAdminCategory,
  getAdminOverviewMetrics,
  listAdminAuditLog,
  listAdminCategories,
  listAdminEmailOutbox,
  listAdminInventory,
  listAdminProducts,
  listAdminReviews,
  listAdminStaffDirectory,
  listAdminStaging,
  provisionStaffAccountInDb,
  rejectAdminStaging,
  submitStagingForHumanReview,
  updateAdminCategory,
  updateAdminProduct,
  updateAdminStagingMetadata,
} from './repositories/adminRepository.ts';
import {
  getPublishedProductBySlug,
  listPublishedProducts,
} from './repositories/catalogueRepository.ts';
import {
  recordContactSubmission,
  recordNewsletterSubscription,
  unsubscribeNewsletterByToken,
} from './repositories/formsRepository.ts';
import {
  editMaterialComplianceFieldsInDb,
  getAuditLogFromDb,
  listComplianceLedgerFromDb,
  listStagingQueueFromDb,
  stageImportRecordInDb,
  transitionProductWorkflowInDb,
} from './repositories/governanceRepository.ts';
import {
  apiNoStoreMiddleware,
  createOriginAndCorsMiddleware,
  securityHeadersMiddleware,
} from './security.ts';
import {
  sanitizePaginationQuery,
  validateAdminCategoryPayload,
  validateAdminProductPayload,
  validateContactPayload,
  validateGovernanceTransitionPayload,
  validateInventoryAdjustmentPayload,
  validateMaterialEditPayload,
  validateNewsletterPayload,
  validateStaffProvisionPayload,
  validateStaffRoleAssignmentPayload,
  validateStagingUpdatePayload,
} from './validation.ts';

export interface CreateAppOptions {
  sessionResolver?: SessionResolverAdapter;
}

/**
 * Shared Express Application Factory for Shroom Bros UK.
 *
 * Deployment compatibility:
 * - Used directly by `/api/index.ts` as a Vercel Serverless Function.
 * - Mounted by `/server.ts` alongside Vite middleware in local development.
 * - Never calls `express.static()` for frontend delivery; static assets are served by Vercel CDN.
 */
export function createApp(options?: CreateAppOptions): Express {
  const env = validateServerEnv();
  const app = express();
  const resolver = options?.sessionResolver ?? betterAuthSessionResolver;

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(securityHeadersMiddleware);
  app.use('/api', apiNoStoreMiddleware);
  app.use('/api', createOriginAndCorsMiddleware(env.appOrigin, env.betterAuthOrigin));

  const authRateLimiter = createRateLimitMiddleware({
    bucketName: 'better-auth',
    windowMs: 60_000,
    maxRequests: 25,
  });

  const publicFormRateLimiter = createRateLimitMiddleware({
    bucketName: 'public-forms',
    windowMs: 60_000,
    maxRequests: 12,
  });

  // Honest Better Auth session & readiness status endpoint (never fakes authentication)
  app.get('/api/auth/status', async (req: Request, res: Response) => {
    const readiness = getAuthReadinessStatus();
    if (!readiness.configured) {
      res.json({
        provider: 'better-auth',
        configured: false,
        authenticated: false,
        session: null,
        reasonIfDisabled: readiness.reasonIfDisabled,
      });
      return;
    }

    try {
      const session = await resolveServerAuthSession(req.headers);
      res.json({
        provider: 'better-auth',
        configured: true,
        authenticated: Boolean(session),
        session: session
          ? {
              userId: session.userId,
              email: session.email,
              name: session.name,
              emailVerified: session.emailVerified,
              role: session.role,
            }
          : null,
      });
    } catch {
      res.json({
        provider: 'better-auth',
        configured: true,
        authenticated: false,
        session: null,
      });
    }
  });

  // Mount Better Auth BEFORE express.json() so Better Auth reads the raw request stream cleanly
  app.all('/api/auth/*', authRateLimiter, async (req: Request, res: Response, next: NextFunction) => {
    const auth = getBetterAuth();
    if (!auth) {
      const status = getAuthReadinessStatus();
      res.status(503).json({
        error: 'Authentication provider is not configured.',
        code: 'AUTH_NOT_CONFIGURED',
        message:
          status.reasonIfDisabled ??
          'Better Auth requires Neon DATABASE_URL and BETTER_AUTH_SECRET to be configured.',
      });
      return;
    }

    try {
      const handler = toNodeHandler(auth);
      await handler(req, res);
    } catch (err) {
      next(err);
    }
  });

  app.use(express.json({ limit: '64kb' }));

  // Handle malformed / oversized JSON cleanly without leaking stack traces
  app.use(
    (err: Error & { status?: number; type?: string }, _req: Request, res: Response, next: NextFunction) => {
      if (err.type === 'entity.too.large') {
        res.status(413).json({ error: 'Request payload exceeds 64kb limit.', code: 'PAYLOAD_TOO_LARGE' });
        return;
      }
      if (err instanceof SyntaxError && err.status === 400) {
        res.status(400).json({ error: 'Malformed JSON request payload.', code: 'INVALID_JSON' });
        return;
      }
      next(err);
    }
  );

  // Public health & service readiness check (zero secrets or internal records)
  app.get('/api/health', async (_req: Request, res: Response) => {
    const [dbHealth, authStatus, emailStatus] = await Promise.all([
      checkDatabaseConnectivity(),
      Promise.resolve(getAuthReadinessStatus()),
      Promise.resolve(getEmailConfigStatus()),
    ]);

    res.json({
      status: 'ok',
      service: 'shroom-bros-uk-platform',
      currency: 'GBP',
      architecture: 'vercel-neon-drizzle-betterauth-resend',
      integrations: {
        database: {
          provider: 'neon-postgresql',
          configured: dbHealth.configured,
          connected: dbHealth.connected,
        },
        auth: {
          provider: 'better-auth',
          configured: authStatus.configured,
        },
        email: {
          provider: 'resend',
          apiKeyConfigured: emailStatus.apiKeyConfigured,
          verifiedDomainActive: emailStatus.verifiedDomainActive,
          canSend: emailStatus.canSend,
        },
        paymentsActive: false,
      },
    });
  });

  // Public approved & published merchandise projections only (zero reviewer/staging data)
  app.get('/api/catalogue', async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (
        Array.isArray(req.query.category) ||
        Array.isArray(req.query.q) ||
        Array.isArray(req.query.page) ||
        Array.isArray(req.query.limit)
      ) {
        res.status(400).json({ error: 'Invalid query parameter format.' });
        return;
      }
      const category = typeof req.query.category === 'string' ? req.query.category : undefined;
      const q = typeof req.query.q === 'string' ? req.query.q : undefined;
      const { page, limit } = sanitizePaginationQuery(req.query.page, req.query.limit);

      const result = await listPublishedProducts({ category, q, page, limit });
      res.json({
        isDemoCatalogue: result.isDemoCatalogue,
        source: result.source,
        currency: 'GBP',
        count: result.products.length,
        total: result.total,
        page: result.page,
        limit: result.limit,
        products: result.products,
      });
    } catch (err) {
      next(err);
    }
  });

  // Single public approved & published merchandise projection by slug
  app.get('/api/catalogue/:slug', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const rawSlug = req.params.slug;
      const slug = Array.isArray(rawSlug) ? rawSlug[0] ?? '' : rawSlug ?? '';
      if (!/^[a-z0-9-]{2,120}$/i.test(slug)) {
        res.status(400).json({ error: 'Invalid product slug format.' });
        return;
      }
      const result = await getPublishedProductBySlug(slug);
      if (!result.product) {
        res.status(404).json({ error: 'Published product not found.' });
        return;
      }
      res.json({
        isDemoItem: result.isDemoItem,
        source: result.source,
        product: result.product,
      });
    } catch (err) {
      next(err);
    }
  });

  // --- Fail-Closed Governance, Staging & Staff RBAC Endpoints ---

  app.get(
    '/api/governance/staging',
    requireServerRoles(['OWNER_ADMIN', 'COMPLIANCE_REVIEWER', 'CATALOGUE_MANAGER']),
    async (_req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const [stagingImports, complianceLedger] = await Promise.all([
          listStagingQueueFromDb(),
          listComplianceLedgerFromDb(),
        ]);
        res.json({ stagingImports, complianceLedger });
      } catch (err) {
        next(err);
      }
    }
  );

  app.post(
    '/api/governance/staging/validate',
    requireServerRoles(['OWNER_ADMIN', 'CATALOGUE_MANAGER']),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const actorUid = req.principal?.uid ?? 'unverified';
        const result = await stageImportRecordInDb(req.body, actorUid);
        if (!result.accepted) {
          res.status(400).json({ accepted: false, errors: result.errors });
          return;
        }
        res.status(201).json({ accepted: true, record: result.record });
      } catch (err) {
        next(err);
      }
    }
  );

  app.post(
    '/api/governance/products/:id/transition',
    requireServerRoles(['OWNER_ADMIN', 'COMPLIANCE_REVIEWER', 'CATALOGUE_MANAGER']),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: 'Authentication required.' });
          return;
        }
        const rawId = req.params.id;
        const productId = Array.isArray(rawId) ? rawId[0] ?? '' : rawId ?? '';
        if (!/^[a-z0-9-]{3,80}$/i.test(productId)) {
          res.status(400).json({ error: 'Invalid product identifier.' });
          return;
        }

        const parsed = validateGovernanceTransitionPayload(req.body);
        if (!parsed.valid || !parsed.data) {
          res.status(400).json({ error: parsed.errors.join(' ') });
          return;
        }

        const outcome = await transitionProductWorkflowInDb({
          productId,
          targetState: parsed.data.targetState,
          actorUid: req.principal.uid,
          actorRole: req.principal.role,
          reason: parsed.data.reason,
        });

        if (!outcome.ok) {
          res.status(outcome.statusCode).json({ error: outcome.error });
          return;
        }

        res.json({ accepted: true, auditEvent: outcome.auditEvent });
      } catch (err) {
        next(err);
      }
    }
  );

  app.post(
    '/api/governance/products/:id/material-edit',
    requireServerRoles(['OWNER_ADMIN', 'CATALOGUE_MANAGER', 'COMPLIANCE_REVIEWER']),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: 'Authentication required.' });
          return;
        }
        const rawId = req.params.id;
        const productId = Array.isArray(rawId) ? rawId[0] ?? '' : rawId ?? '';
        if (!/^[a-z0-9-]{3,80}$/i.test(productId)) {
          res.status(400).json({ error: 'Invalid product identifier.' });
          return;
        }

        const parsed = validateMaterialEditPayload(req.body);
        if (!parsed.valid || !parsed.data) {
          res.status(400).json({ error: parsed.errors.join(' ') });
          return;
        }

        const outcome = await editMaterialComplianceFieldsInDb({
          productId,
          updates: parsed.data.updates,
          actorUid: req.principal.uid,
          actorRole: req.principal.role,
          reason: parsed.data.reason,
        });

        if (!outcome.ok) {
          res.status(outcome.statusCode).json({ error: outcome.error });
          return;
        }

        res.json({ accepted: true, auditEvent: outcome.auditEvent });
      } catch (err) {
        next(err);
      }
    }
  );

  app.get(
    '/api/governance/audit',
    requireServerRoles(['OWNER_ADMIN', 'COMPLIANCE_REVIEWER']),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const productId = typeof req.query.productId === 'string' ? req.query.productId : undefined;
        const events = await getAuditLogFromDb(productId);
        res.json({ events });
      } catch (err) {
        next(err);
      }
    }
  );

  // Owner-controlled staff RBAC endpoints (public sign-up can never elevate staff roles)
  app.get(
    '/api/governance/staff/roles',
    requireServerRoles(['OWNER_ADMIN']),
    async (_req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const assignments = await listStaffRolesFromDb();
        res.json({ assignments });
      } catch (err) {
        next(err);
      }
    }
  );

  app.post(
    '/api/governance/staff/roles',
    requireServerRoles(['OWNER_ADMIN']),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: 'Authentication required.' });
          return;
        }
        const parsed = validateStaffRoleAssignmentPayload(req.body);
        if (!parsed.valid || !parsed.data) {
          res.status(400).json({ error: parsed.errors.join(' ') });
          return;
        }

        const result = await assignStaffRoleInDb({
          targetEmail: parsed.data.targetEmail,
          role: parsed.data.role,
          active: parsed.data.active,
          assignedByUserId: req.principal.uid,
          assignedByEmail: req.principal.email,
        });

        if (!result.ok) {
          res.status(result.statusCode).json({ error: result.error });
          return;
        }

        res.json({
          accepted: true,
          emailNotificationStatus: result.emailNotificationStatus,
        });
      } catch (err) {
        next(err);
      }
    }
  );

  // Admin email outbox inspection and retry endpoints
  app.get(
    '/api/governance/email-outbox',
    requireServerRoles(['OWNER_ADMIN', 'COMPLIANCE_REVIEWER']),
    async (_req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const records = await listOutboxRecords({ limit: 50 });
        res.json({ records });
      } catch (err) {
        next(err);
      }
    }
  );

  app.post(
    '/api/governance/email-outbox/retry',
    requireServerRoles(['OWNER_ADMIN']),
    async (_req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const retried = await retryFailedOutboxEmails();
        res.json({ retriedCount: retried.length, results: retried });
      } catch (err) {
        next(err);
      }
    }
  );

  // --- Phase 3: RBAC-Protected Admin Dashboard API Routes ---

  const STAFF_ROLES = ['OWNER_ADMIN', 'COMPLIANCE_REVIEWER', 'CATALOGUE_MANAGER'] as const;
  const CATALOGUE_ROLES = ['OWNER_ADMIN', 'CATALOGUE_MANAGER'] as const;
  const REVIEWER_ROLES = ['OWNER_ADMIN', 'COMPLIANCE_REVIEWER'] as const;
  const OWNER_ONLY = ['OWNER_ADMIN'] as const;
  const UUID_OR_ID_REGEX = /^[a-z0-9-]{3,80}$/i;

  app.get(
    '/api/admin/session',
    requireServerRoles(STAFF_ROLES, resolver),
    (req: AuthenticatedRequest, res: Response) => {
      res.json({
        authenticated: true,
        user: req.principal,
      });
    }
  );

  app.get(
    '/api/admin/overview',
    requireServerRoles(STAFF_ROLES, resolver),
    async (_req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const overview = await getAdminOverviewMetrics();
        res.json(overview);
      } catch (err) {
        next(err);
      }
    }
  );

  // Admin Products
  app.get(
    '/api/admin/products',
    requireServerRoles(STAFF_ROLES, resolver),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const { page, limit } = sanitizePaginationQuery(req.query.page, req.query.limit);
        const result = await listAdminProducts({
          q: typeof req.query.q === 'string' ? req.query.q : undefined,
          categoryId: typeof req.query.categoryId === 'string' ? req.query.categoryId : undefined,
          status: typeof req.query.status === 'string' ? req.query.status : undefined,
          includeArchived: req.query.includeArchived === 'true',
          page,
          limit,
        });
        res.json(result);
      } catch (err) {
        next(err);
      }
    }
  );

  app.post(
    '/api/admin/products',
    requireServerRoles(CATALOGUE_ROLES, resolver),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: 'Authentication required.' });
          return;
        }
        const parsed = validateAdminProductPayload(req.body, false);
        if (!parsed.valid || !parsed.data) {
          res.status(400).json({ error: parsed.errors.join(' '), errors: parsed.errors });
          return;
        }
        const outcome = await createAdminProduct(parsed.data, {
          uid: req.principal.uid,
          email: req.principal.email,
          role: req.principal.role,
        });
        if (!outcome.ok) {
          res.status(outcome.statusCode).json({ error: outcome.error });
          return;
        }
        res.status(201).json({ accepted: true, productId: outcome.productId });
      } catch (err) {
        next(err);
      }
    }
  );

  app.patch(
    '/api/admin/products/:id',
    requireServerRoles(CATALOGUE_ROLES, resolver),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: 'Authentication required.' });
          return;
        }
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        if (!id || !UUID_OR_ID_REGEX.test(id)) {
          res.status(400).json({ error: 'Invalid product ID.' });
          return;
        }
        const parsed = validateAdminProductPayload(req.body, false);
        if (!parsed.valid || !parsed.data) {
          res.status(400).json({ error: parsed.errors.join(' '), errors: parsed.errors });
          return;
        }
        const outcome = await updateAdminProduct(id, parsed.data, {
          uid: req.principal.uid,
          email: req.principal.email,
          role: req.principal.role,
        });
        if (!outcome.ok) {
          res.status(outcome.statusCode).json({ error: outcome.error });
          return;
        }
        res.json({
          accepted: true,
          resetToPending: outcome.resetToPending,
          workflowState: outcome.workflowState,
        });
      } catch (err) {
        next(err);
      }
    }
  );

  app.post(
    '/api/admin/products/:id/archive',
    requireServerRoles(CATALOGUE_ROLES, resolver),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: 'Authentication required.' });
          return;
        }
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        if (!id || !UUID_OR_ID_REGEX.test(id)) {
          res.status(400).json({ error: 'Invalid product ID.' });
          return;
        }
        const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
        if (reason.length < 5) {
          res.status(400).json({ error: 'An archive reason (at least 5 characters) is required.' });
          return;
        }
        const outcome = await archiveAdminProduct(id, reason, {
          uid: req.principal.uid,
          email: req.principal.email,
          role: req.principal.role,
        });
        if (!outcome.ok) {
          res.status(outcome.statusCode).json({ error: outcome.error });
          return;
        }
        res.json({ accepted: true });
      } catch (err) {
        next(err);
      }
    }
  );

  app.post(
    '/api/admin/products/:id/transition',
    requireServerRoles(STAFF_ROLES, resolver),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: 'Authentication required.' });
          return;
        }
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        if (!id || !UUID_OR_ID_REGEX.test(id)) {
          res.status(400).json({ error: 'Invalid product ID.' });
          return;
        }
        const parsed = validateGovernanceTransitionPayload(req.body);
        if (!parsed.valid || !parsed.data) {
          res.status(400).json({ error: parsed.errors.join(' ') });
          return;
        }
        const outcome = await transitionProductWorkflowInDb({
          productId: id,
          targetState: parsed.data.targetState,
          actorUid: req.principal.uid,
          actorEmail: req.principal.email,
          actorRole: req.principal.role,
          reason: parsed.data.reason,
        });
        if (!outcome.ok) {
          res.status(outcome.statusCode).json({ error: outcome.error });
          return;
        }
        res.json({ accepted: true, auditEvent: outcome.auditEvent });
      } catch (err) {
        next(err);
      }
    }
  );

  // Admin Categories
  app.get(
    '/api/admin/categories',
    requireServerRoles(STAFF_ROLES, resolver),
    async (_req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const categories = await listAdminCategories();
        res.json({ categories });
      } catch (err) {
        next(err);
      }
    }
  );

  app.post(
    '/api/admin/categories',
    requireServerRoles(CATALOGUE_ROLES, resolver),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: 'Authentication required.' });
          return;
        }
        const parsed = validateAdminCategoryPayload(req.body);
        if (!parsed.valid || !parsed.data) {
          res.status(400).json({ error: parsed.errors.join(' ') });
          return;
        }
        const outcome = await createAdminCategory(parsed.data, {
          uid: req.principal.uid,
          email: req.principal.email,
          role: req.principal.role,
        });
        if (!outcome.ok) {
          res.status(outcome.statusCode).json({ error: outcome.error });
          return;
        }
        res.status(201).json({ accepted: true, category: outcome.category });
      } catch (err) {
        next(err);
      }
    }
  );

  app.patch(
    '/api/admin/categories/:id',
    requireServerRoles(CATALOGUE_ROLES, resolver),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: 'Authentication required.' });
          return;
        }
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        if (!id || !UUID_OR_ID_REGEX.test(id)) {
          res.status(400).json({ error: 'Invalid category ID.' });
          return;
        }
        const parsed = validateAdminCategoryPayload(req.body);
        if (!parsed.valid || !parsed.data) {
          res.status(400).json({ error: parsed.errors.join(' ') });
          return;
        }
        const outcome = await updateAdminCategory(id, parsed.data, {
          uid: req.principal.uid,
          email: req.principal.email,
          role: req.principal.role,
        });
        if (!outcome.ok) {
          res.status(outcome.statusCode).json({ error: outcome.error });
          return;
        }
        res.json({ accepted: true, category: outcome.category });
      } catch (err) {
        next(err);
      }
    }
  );

  app.delete(
    '/api/admin/categories/:id',
    requireServerRoles(CATALOGUE_ROLES, resolver),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: 'Authentication required.' });
          return;
        }
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        if (!id || !UUID_OR_ID_REGEX.test(id)) {
          res.status(400).json({ error: 'Invalid category ID.' });
          return;
        }
        const reassignToCategoryId =
          typeof req.body?.reassignToCategoryId === 'string'
            ? req.body.reassignToCategoryId.trim()
            : undefined;

        const outcome = await deleteOrReassignAdminCategory(id, reassignToCategoryId, {
          uid: req.principal.uid,
          email: req.principal.email,
          role: req.principal.role,
        });
        if (!outcome.ok) {
          res.status(outcome.statusCode).json({ error: outcome.error });
          return;
        }
        res.json({ accepted: true, reassignedCount: outcome.reassignedCount });
      } catch (err) {
        next(err);
      }
    }
  );

  // Admin Inventory
  app.get(
    '/api/admin/inventory',
    requireServerRoles(STAFF_ROLES, resolver),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const { page, limit } = sanitizePaginationQuery(req.query.page, req.query.limit);
        const result = await listAdminInventory({
          q: typeof req.query.q === 'string' ? req.query.q : undefined,
          lowStockOnly: req.query.lowStockOnly === 'true',
          page,
          limit,
        });
        res.json(result);
      } catch (err) {
        next(err);
      }
    }
  );

  app.post(
    '/api/admin/inventory/:variantId/adjust',
    requireServerRoles(CATALOGUE_ROLES, resolver),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: 'Authentication required.' });
          return;
        }
        const variantId = Array.isArray(req.params.variantId)
          ? req.params.variantId[0]
          : req.params.variantId;
        if (!variantId || !UUID_OR_ID_REGEX.test(variantId)) {
          res.status(400).json({ error: 'Invalid variant identifier.' });
          return;
        }
        const parsed = validateInventoryAdjustmentPayload(req.body);
        if (!parsed.valid || !parsed.data) {
          res.status(400).json({ error: parsed.errors.join(' ') });
          return;
        }
        const outcome = await adjustVariantInventory(variantId, parsed.data, {
          uid: req.principal.uid,
          email: req.principal.email,
          role: req.principal.role,
        });
        if (!outcome.ok) {
          res.status(outcome.statusCode).json({ error: outcome.error });
          return;
        }
        res.json({
          accepted: true,
          newQuantity: outcome.newQuantity,
          availability: outcome.availability,
        });
      } catch (err) {
        next(err);
      }
    }
  );

  // Admin Staging Imports
  app.get(
    '/api/admin/staging',
    requireServerRoles(STAFF_ROLES, resolver),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const { page, limit } = sanitizePaginationQuery(req.query.page, req.query.limit);
        const result = await listAdminStaging({
          q: typeof req.query.q === 'string' ? req.query.q : undefined,
          status: typeof req.query.status === 'string' ? req.query.status : undefined,
          page,
          limit,
        });
        res.json(result);
      } catch (err) {
        next(err);
      }
    }
  );

  app.post(
    '/api/admin/staging',
    requireServerRoles(CATALOGUE_ROLES, resolver),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const actorUid = req.principal?.uid ?? 'unverified';
        const result = await stageImportRecordInDb(req.body, actorUid);
        if (!result.accepted) {
          res.status(400).json({ accepted: false, errors: result.errors });
          return;
        }
        res.status(201).json({ accepted: true, record: result.record });
      } catch (err) {
        next(err);
      }
    }
  );

  app.patch(
    '/api/admin/staging/:id',
    requireServerRoles(CATALOGUE_ROLES, resolver),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: 'Authentication required.' });
          return;
        }
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        if (!id || !UUID_OR_ID_REGEX.test(id)) {
          res.status(400).json({ error: 'Invalid staging identifier.' });
          return;
        }
        const parsed = validateStagingUpdatePayload(req.body);
        if (!parsed.valid || !parsed.data) {
          res.status(400).json({ error: parsed.errors.join(' ') });
          return;
        }
        const outcome = await updateAdminStagingMetadata(id, parsed.data, {
          uid: req.principal.uid,
          email: req.principal.email,
          role: req.principal.role,
        });
        if (!outcome.ok) {
          res.status(outcome.statusCode).json({ error: outcome.error });
          return;
        }
        res.json({ accepted: true });
      } catch (err) {
        next(err);
      }
    }
  );

  app.post(
    '/api/admin/staging/:id/submit-review',
    requireServerRoles(CATALOGUE_ROLES, resolver),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: 'Authentication required.' });
          return;
        }
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        if (!id || !UUID_OR_ID_REGEX.test(id)) {
          res.status(400).json({ error: 'Invalid staging identifier.' });
          return;
        }
        const outcome = await submitStagingForHumanReview(id, {
          uid: req.principal.uid,
          email: req.principal.email,
          role: req.principal.role,
        });
        if (!outcome.ok) {
          res.status(outcome.statusCode).json({ error: outcome.error });
          return;
        }
        res.json({ accepted: true, productId: outcome.productId });
      } catch (err) {
        next(err);
      }
    }
  );

  app.post(
    '/api/admin/staging/:id/reject',
    requireServerRoles(STAFF_ROLES, resolver),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: 'Authentication required.' });
          return;
        }
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        if (!id || !UUID_OR_ID_REGEX.test(id)) {
          res.status(400).json({ error: 'Invalid staging identifier.' });
          return;
        }
        const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
        if (reason.length < 8) {
          res.status(400).json({ error: 'Rejection reason (at least 8 characters) is required.' });
          return;
        }
        const outcome = await rejectAdminStaging(id, reason, {
          uid: req.principal.uid,
          email: req.principal.email,
          role: req.principal.role,
        });
        if (!outcome.ok) {
          res.status(outcome.statusCode).json({ error: outcome.error });
          return;
        }
        res.json({ accepted: true });
      } catch (err) {
        next(err);
      }
    }
  );

  // Admin Compliance Review Queue
  app.get(
    '/api/admin/reviews',
    requireServerRoles(REVIEWER_ROLES, resolver),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const { page, limit } = sanitizePaginationQuery(req.query.page, req.query.limit);
        const result = await listAdminReviews({
          q: typeof req.query.q === 'string' ? req.query.q : undefined,
          status: typeof req.query.status === 'string' ? req.query.status : undefined,
          page,
          limit,
        });
        res.json(result);
      } catch (err) {
        next(err);
      }
    }
  );

  // Admin Append-Only Audit History
  app.get(
    '/api/admin/audit',
    requireServerRoles(REVIEWER_ROLES, resolver),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const { page, limit } = sanitizePaginationQuery(req.query.page, req.query.limit);
        const result = await listAdminAuditLog({
          q: typeof req.query.q === 'string' ? req.query.q : undefined,
          actorRole: typeof req.query.actorRole === 'string' ? req.query.actorRole : undefined,
          entityType: typeof req.query.entityType === 'string' ? req.query.entityType : undefined,
          fromDate: typeof req.query.fromDate === 'string' ? req.query.fromDate : undefined,
          toDate: typeof req.query.toDate === 'string' ? req.query.toDate : undefined,
          page,
          limit,
        });
        res.json(result);
      } catch (err) {
        next(err);
      }
    }
  );

  // Admin Staff & RBAC Management (OWNER_ADMIN ONLY)
  app.get(
    '/api/admin/staff',
    requireServerRoles(OWNER_ONLY, resolver),
    async (_req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const staff = await listAdminStaffDirectory();
        res.json({ staff });
      } catch (err) {
        next(err);
      }
    }
  );

  app.post(
    '/api/admin/staff/role',
    requireServerRoles(OWNER_ONLY, resolver),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: 'Authentication required.' });
          return;
        }
        const parsed = validateStaffRoleAssignmentPayload(req.body);
        if (!parsed.valid || !parsed.data) {
          res.status(400).json({ error: parsed.errors.join(' ') });
          return;
        }
        const reason =
          typeof req.body?.reason === 'string' ? req.body.reason.trim() : undefined;

        const outcome = await assignStaffRoleInDb({
          targetEmail: parsed.data.targetEmail,
          role: parsed.data.role,
          active: parsed.data.active,
          assignedByUserId: req.principal.uid,
          assignedByEmail: req.principal.email,
          reason,
        });
        if (!outcome.ok) {
          res.status(outcome.statusCode).json({ error: outcome.error });
          return;
        }
        res.json({
          accepted: true,
          emailNotificationStatus: outcome.emailNotificationStatus,
        });
      } catch (err) {
        next(err);
      }
    }
  );

  app.post(
    '/api/admin/staff/provision',
    requireServerRoles(OWNER_ONLY, resolver),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: 'Authentication required.' });
          return;
        }
        const parsed = validateStaffProvisionPayload(req.body);
        if (!parsed.valid || !parsed.data) {
          res.status(400).json({ error: parsed.errors.join(' ') });
          return;
        }
        const outcome = await provisionStaffAccountInDb({
          name: parsed.data.name,
          email: parsed.data.email,
          role: parsed.data.role,
          reason: parsed.data.reason,
          actor: {
            uid: req.principal.uid,
            email: req.principal.email,
            role: req.principal.role,
          },
        });
        res.status(outcome.statusCode).json({
          accepted: outcome.ok,
          error: outcome.error,
          emailNotificationStatus: outcome.emailNotificationStatus,
        });
      } catch (err) {
        next(err);
      }
    }
  );

  // Admin Email Outbox Monitoring & Safe Retry
  app.get(
    '/api/admin/email-outbox',
    requireServerRoles(REVIEWER_ROLES, resolver),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const { page, limit } = sanitizePaginationQuery(req.query.page, req.query.limit);
        const result = await listAdminEmailOutbox({
          q: typeof req.query.q === 'string' ? req.query.q : undefined,
          status: typeof req.query.status === 'string' ? req.query.status : undefined,
          page,
          limit,
        });
        res.json(result);
      } catch (err) {
        next(err);
      }
    }
  );

  app.post(
    '/api/admin/email-outbox/retry',
    requireServerRoles(OWNER_ONLY, resolver),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const eventId = typeof req.body?.eventId === 'string' ? req.body.eventId : undefined;
        const retried = await retryFailedOutboxEmails({ eventId });
        res.json({ retriedCount: retried.length, results: retried });
      } catch (err) {
        next(err);
      }
    }
  );

  // --- Public Newsletter & Contact Endpoints (Validated + Rate Limited + Deduplicated) ---

  app.post('/api/newsletter', publicFormRateLimiter, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const outcome = validateNewsletterPayload(req.body);
      if (!outcome.valid || !outcome.data) {
        res.status(400).json({ accepted: false, errors: outcome.errors });
        return;
      }

      const baseUrl = env.appOrigin ?? `${req.protocol}://${req.get('host') ?? 'www.shroombros.uk'}`;
      const result = await recordNewsletterSubscription({
        email: outcome.data.email,
        consentSource: 'storefront_footer',
        appBaseUrl: baseUrl,
      });

      res.status(200).json({
        accepted: result.accepted,
        persisted: result.persisted,
        alreadySubscribed: result.alreadySubscribed,
        emailStatus: result.emailStatus,
        message: result.message,
      });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/newsletter/unsubscribe', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const token = typeof req.query.token === 'string' ? req.query.token : '';
      const result = await unsubscribeNewsletterByToken(token);
      if (!result.ok) {
        res.status(400).json({ ok: false, message: result.message });
        return;
      }
      res.status(200).json({ ok: true, message: result.message });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/contact', publicFormRateLimiter, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const outcome = validateContactPayload(req.body);
      if (!outcome.valid || !outcome.data) {
        res.status(400).json({ accepted: false, errors: outcome.errors });
        return;
      }

      const result = await recordContactSubmission(outcome.data);
      if (result.duplicateDetected) {
        res.status(409).json({
          accepted: false,
          duplicateDetected: true,
          errors: [result.message],
        });
        return;
      }

      res.status(200).json({
        accepted: result.accepted,
        persisted: result.persisted,
        referenceCode: result.referenceCode,
        supportEmail: 'support@shroombros.uk',
        emailDispatch: result.emailDispatch,
        message: result.message,
      });
    } catch (err) {
      next(err);
    }
  });

  // Unknown API routes return clean JSON 404
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Safe API error handler: never leak stack traces, SQL strings, or credentials
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    if (err.message === 'DATABASE_NOT_CONFIGURED') {
      res.status(503).json({
        error: 'Neon PostgreSQL database is not configured.',
        code: 'DATABASE_NOT_CONFIGURED',
      });
      return;
    }
    res.status(500).json({ error: 'Internal server error.', code: 'INTERNAL_ERROR' });
  });

  return app;
}
