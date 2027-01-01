import { toNodeHandler } from 'better-auth/node';
import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import { desc, eq } from 'drizzle-orm';
import { getDb } from '../db/client.ts';
import { contactSubmissions, mediaAssets } from '../db/schema.ts';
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
import {
  listOutboxRecords,
  retryFailedOutboxEmails,
  sendOrderEmails,
  sendWholesaleProformaInvoiceEmail,
} from './email/emailService.ts';
import { getEmailConfigStatus } from './email/resendClient.ts';
import { validateServerEnv } from './env.ts';
import {
  createSignedOrderContactToken,
  handleContactChannelRedirect,
} from './contactRedirect.ts';
import { createRateLimitMiddleware } from './rateLimit.ts';
import {
  adjustVariantInventory,
  archiveAdminProduct,
  createAdminCategory,
  createAdminProduct,
  deleteAdminProduct,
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
  toggleAdminProductStatus,
  updateAdminCategory,
  updateAdminProduct,
  updateAdminStagingMetadata,
} from './repositories/adminRepository.ts';
import {
  getPublishedProductBySlug,
  listPublishedProducts,
} from './repositories/catalogueRepository.ts';
import {
  getPublishedBlogPostBySlug,
  listPublishedBlogPosts,
  listShroomdexEntries,
} from './repositories/contentRepository.ts';
import {
  recordContactSubmission,
  recordNewsletterSubscription,
  unsubscribeNewsletterByToken,
} from './repositories/formsRepository.ts';
import {
  createOrder,
  deleteAdminOrder,
  findOrderForTracking,
  listAdminOrders,
  updateAdminOrder,
  VALID_ORDER_STATUSES,
  type OrderStatus,
} from './repositories/ordersRepository.ts';
import {
  listOrderCommunications,
  previewOrderUpdate,
  sendPreviewedOrderUpdate,
  type OrderUpdateDraftInput,
} from './repositories/orderUpdatesRepository.ts';
import {
  getLiveAutoBlogCalendar,
  publishDueScheduledBlogs,
} from './repositories/autoBlogRepository.ts';
import { getSocialProofFeed } from './repositories/socialProofRepository.ts';
import {
  buildProformaInvoicePdf,
  createServerProformaInvoice,
  findProformaInvoiceByResumeToken,
  listAdminWholesaleInvoices,
} from './repositories/wholesaleInvoicesRepository.ts';
import { calculateSeasonalPromoDiscount } from '../shared/seasonalPromo.ts';
import { getLineTotalGbp, WHOLESALE_CONFIG } from '../shared/wholesale.ts';
import {
  bulkTransitionProductWorkflowsInDb,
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
import { PHASE4_TEST_FIXTURE_RECORDS } from '../acquisition/fixtures/testFixtures.ts';
import { discoverLiveUkEuProducts } from '../acquisition/liveSources.ts';
import {
  inspectSupplierSource,
  mapSupplierRowsToRecords,
} from '../acquisition/supplierParser.ts';
import type { RawAcquisitionRecord } from '../acquisition/types.ts';
import {
  getAcquisitionOverview,
  listAcquisitionCategoryHierarchy,
  listDuplicateCandidates,
  listImportBatches,
  listStagedCatalogueProducts,
  listStagedVariantsReview,
  promoteStagedProductToReviewQueue,
  resolveDuplicateCandidate,
  runAcquisitionImportBatch,
  updateStagedCatalogueProduct,
} from './repositories/acquisitionRepository.ts';
import {
  sanitizePaginationQuery,
  validateAcquisitionBatchImportPayload,
  validateAdminCategoryPayload,
  validateAdminProductPayload,
  validateContactPayload,
  validateDuplicateResolutionPayload,
  validateGovernanceTransitionPayload,
  validateInventoryAdjustmentPayload,
  validateLiveDiscoverPayload,
  validateMaterialEditPayload,
  validateNewsletterPayload,
  validateProductStatusTogglePayload,
  validateStaffProvisionPayload,
  validateStaffRoleAssignmentPayload,
  validateStagedProductPatchPayload,
  validateStagingUpdatePayload,
  validateSupplierFileImportPayload,
  validateSupplierFileInspectPayload,
} from './validation.ts';

export interface CreateAppOptions {
  sessionResolver?: SessionResolverAdapter;
}

/**
 * Shared Express Application Factory for Shroom Bros UK.
 *
 * Deployment compatibility:
 * - Bundled via `src/server/vercelEntry.ts` to `/api/index.mjs` as a Vercel Serverless Function.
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

  const standardJsonParser = express.json({ limit: '64kb' });
  const acquisitionFileJsonParser = express.json({ limit: '15mb' });
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (
      req.path === '/api/admin/acquisition/inspect-file' ||
      req.path === '/api/admin/acquisition/import-file' ||
      req.path.endsWith('/updates/preview')
    ) {
      acquisitionFileJsonParser(req, res, next);
      return;
    }
    standardJsonParser(req, res, next);
  });

  // Handle malformed / oversized JSON cleanly without leaking stack traces
  app.use(
    (err: Error & { status?: number; type?: string }, _req: Request, res: Response, next: NextFunction) => {
      if (err.type === 'entity.too.large') {
        res.status(413).json({ error: 'Request payload exceeds allowed size limit.', code: 'PAYLOAD_TOO_LARGE' });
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
      const rawPage = Number(req.query.page ?? 1);
      const rawLimit = Number(req.query.limit ?? 300);
      const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
      const limit = Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(500, Math.floor(rawLimit)) : 300;

      const result = await listPublishedProducts({ category, q, page, limit });
      res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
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
      res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
      res.json({
        isDemoItem: result.isDemoItem,
        source: result.source,
        product: result.product,
      });
    } catch (err) {
      next(err);
    }
  });

  // Strictly allowlisted archival IIIF image delivery for open-licensed Wellcome artworks
  app.get('/api/media/archive-image', async (req: Request, res: Response) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      res.status(400).json({ error: 'Invalid archive image URL.' });
      return;
    }

    if (
      parsed.protocol !== 'https:' ||
      parsed.hostname !== 'iiif.wellcomecollection.org' ||
      !parsed.pathname.startsWith('/image/')
    ) {
      res.status(403).json({ error: 'Only allowlisted Wellcome Collection IIIF image URLs are permitted.' });
      return;
    }

    try {
      const upstream = await fetch(parsed.toString(), {
        method: 'GET',
        redirect: 'manual',
        headers: {
          Accept: 'image/jpeg,image/png,image/webp,image/*',
          'User-Agent': 'ShroomBrosUK-CatalogueImporter/1.0',
        },
        signal: AbortSignal.timeout(10000),
      });

      const contentType = upstream.headers.get('content-type') ?? '';
      if (!upstream.ok || !contentType.startsWith('image/')) {
        res.status(502).json({ error: 'Archive image upstream did not return an image asset.' });
        return;
      }

      const buf = Buffer.from(await upstream.arrayBuffer());
      if (buf.byteLength === 0 || buf.byteLength > 5 * 1024 * 1024) {
        res.status(502).json({ error: 'Archive image exceeded allowed size limits.' });
        return;
      }

      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800');
      res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
      res.send(buf);
    } catch {
      res.status(502).json({ error: 'Unable to retrieve Wellcome archive image.' });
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
        if (parsed.data.publishNow && req.principal.role !== 'OWNER_ADMIN') {
          res.status(403).json({
            error: 'Only OWNER_ADMIN principals may publish new products immediately.',
          });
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

  app.patch(
    '/api/admin/products/:id/status',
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
        const parsed = validateProductStatusTogglePayload(req.body);
        if (!parsed.valid || !parsed.data) {
          res.status(400).json({ error: parsed.errors.join(' ') });
          return;
        }
        const outcome = await toggleAdminProductStatus(
          id,
          parsed.data.active,
          parsed.data.reason,
          {
            uid: req.principal.uid,
            email: req.principal.email,
            role: req.principal.role,
          }
        );
        if (!outcome.ok) {
          res.status(outcome.statusCode).json({ error: outcome.error });
          return;
        }
        res.json({ accepted: true, workflowState: outcome.workflowState });
      } catch (err) {
        next(err);
      }
    }
  );

  app.delete(
    '/api/admin/products/:id',
    requireServerRoles(OWNER_ONLY, resolver),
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
        const reason =
          typeof req.body?.reason === 'string' && req.body.reason.trim().length >= 5
            ? req.body.reason.trim().slice(0, 300)
            : 'Deleted product record via Admin Catalogue.';
        const outcome = await deleteAdminProduct(id, reason, {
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

  app.post(
    '/api/admin/reviews/bulk-transition',
    requireServerRoles(REVIEWER_ROLES, resolver),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: 'Authentication required.' });
          return;
        }
        const body = (req.body ?? {}) as Record<string, unknown>;
        const parsed = validateGovernanceTransitionPayload({
          targetState: body.targetState,
          reason: body.reason,
        });
        if (!parsed.valid || !parsed.data) {
          res.status(400).json({ error: parsed.errors.join(' ') });
          return;
        }

        const rawIds = Array.isArray(body.productIds)
          ? body.productIds.filter(
            (id): id is string => typeof id === 'string' && UUID_OR_ID_REGEX.test(id)
          )
          : undefined;

        const rawSelectAll =
          body.selectAllMatching && typeof body.selectAllMatching === 'object'
            ? (body.selectAllMatching as Record<string, unknown>)
            : undefined;

        if ((!rawIds || rawIds.length === 0) && !rawSelectAll) {
          res.status(400).json({ error: 'Select at least one product or enable selectAllMatching.' });
          return;
        }

        const outcome = await bulkTransitionProductWorkflowsInDb({
          productIds: rawIds && rawIds.length > 0 ? rawIds : undefined,
          selectAllMatching: rawSelectAll
            ? {
              q: typeof rawSelectAll.q === 'string' ? rawSelectAll.q : undefined,
              status: typeof rawSelectAll.status === 'string' ? rawSelectAll.status : undefined,
              categoryId:
                typeof rawSelectAll.categoryId === 'string' &&
                  (rawSelectAll.categoryId === 'ALL' ||
                    UUID_OR_ID_REGEX.test(rawSelectAll.categoryId))
                  ? rawSelectAll.categoryId
                  : undefined,
            }
            : undefined,
          targetState: parsed.data.targetState,
          autoStartReview: body.autoStartReview === true,
          actorUid: req.principal.uid,
          actorEmail: req.principal.email,
          actorRole: req.principal.role,
          reason: parsed.data.reason,
        });

        if (!outcome.ok) {
          res.status(outcome.statusCode).json({ error: outcome.error });
          return;
        }

        res.json({
          accepted: true,
          updatedCount: outcome.updatedCount,
          skippedCount: outcome.skippedCount,
          targetState: outcome.targetState,
        });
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

  // --- Phase 4 Catalogue Acquisition, Normalisation & Review Center Endpoints ---

  app.get(
    '/api/admin/acquisition/overview',
    requireServerRoles(STAFF_ROLES, resolver),
    async (_req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const data = await getAcquisitionOverview();
        res.json(data);
      } catch (err) {
        next(err);
      }
    }
  );

  app.get(
    '/api/admin/acquisition/products',
    requireServerRoles(STAFF_ROLES, resolver),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const { page, limit } = sanitizePaginationQuery(req.query.page, req.query.limit);
        const result = await listStagedCatalogueProducts({
          q: typeof req.query.q === 'string' ? req.query.q : undefined,
          completeness:
            typeof req.query.completeness === 'string' ? req.query.completeness : undefined,
          complianceStatus:
            typeof req.query.complianceStatus === 'string' ? req.query.complianceStatus : undefined,
          page,
          limit,
        });
        res.json(result);
      } catch (err) {
        next(err);
      }
    }
  );

  app.patch(
    '/api/admin/acquisition/products/:id',
    requireServerRoles(CATALOGUE_ROLES, resolver),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: 'Authentication required.' });
          return;
        }
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        if (!id || !UUID_OR_ID_REGEX.test(id)) {
          res.status(400).json({ error: 'Invalid staged product ID.' });
          return;
        }
        const parsed = validateStagedProductPatchPayload(req.body);
        if (!parsed.valid || !parsed.data) {
          res.status(400).json({ error: parsed.errors.join(' ') });
          return;
        }
        const outcome = await updateStagedCatalogueProduct(id, parsed.data, {
          uid: req.principal.uid,
          email: req.principal.email,
          role: req.principal.role,
        });
        if (!outcome.ok) {
          res.status(outcome.statusCode).json({ error: outcome.error });
          return;
        }
        res.json({ accepted: true, completeness: outcome.completeness });
      } catch (err) {
        next(err);
      }
    }
  );

  app.post(
    '/api/admin/acquisition/products/:id/promote',
    requireServerRoles(CATALOGUE_ROLES, resolver),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: 'Authentication required.' });
          return;
        }
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        if (!id || !UUID_OR_ID_REGEX.test(id)) {
          res.status(400).json({ error: 'Invalid staged product ID.' });
          return;
        }
        const publishImmediately = Boolean(req.body?.publishImmediately);
        if (publishImmediately && req.principal.role !== 'OWNER_ADMIN') {
          res.status(403).json({
            error: 'Only OWNER_ADMIN principals may publish staged merchandise directly.',
          });
          return;
        }
        const outcome = await promoteStagedProductToReviewQueue(
          id,
          {
            uid: req.principal.uid,
            email: req.principal.email,
            role: req.principal.role,
          },
          { publishImmediately }
        );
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

  app.post(
    '/api/admin/acquisition/discover-live',
    requireServerRoles(CATALOGUE_ROLES, resolver),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: 'Authentication required.' });
          return;
        }
        const parsed = validateLiveDiscoverPayload(req.body ?? {});
        if (!parsed.valid || !parsed.data) {
          res.status(400).json({ error: parsed.errors.join(' ') });
          return;
        }
        if (parsed.data.autoPublish && req.principal.role !== 'OWNER_ADMIN') {
          res.status(403).json({
            error: 'Only OWNER_ADMIN principals may auto-publish discovered UK/EU merchandise.',
          });
          return;
        }

        const discovered = await discoverLiveUkEuProducts({
          includeWellcome: parsed.data.includeWellcome,
          includePrintful: parsed.data.includePrintful,
          limitPerSource: parsed.data.limitPerSource,
        });

        const outcome = await runAcquisitionImportBatch({
          sourceName: 'Live UK/EU Accessible Catalogues (Wellcome Open API + Printful UK/EU)',
          sourceUrl: 'https://api.wellcomecollection.org/catalogue/v2/works',
          sourceType: 'LIVE_UK_EU_API_DISCOVERY',
          sourceRightsStatus: 'OPEN_ARCHIVE_AND_SUPPLIER_CATALOG',
          sourceFormat: 'JSON',
          sourceRowsCount: discovered.discoveredRecords.length,
          preMappingErrors: discovered.errors.map((e) => ({
            sourceReference: e.source,
            error: e.error,
          })),
          records: discovered.discoveredRecords,
          actor: {
            uid: req.principal.uid,
            email: req.principal.email,
            role: req.principal.role,
          },
          dryRun: parsed.data.dryRun,
          autoPublishEligibleMerch: parsed.data.autoPublish,
        });

        res.status(parsed.data.dryRun ? 200 : outcome.ok ? 201 : 400).json({
          ...outcome,
          sourcesChecked: discovered.sourcesChecked,
          discoveryErrors: discovered.errors,
        });
      } catch (err) {
        next(err);
      }
    }
  );

  app.post(
    '/api/admin/acquisition/import',
    requireServerRoles(CATALOGUE_ROLES, resolver),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: 'Authentication required.' });
          return;
        }
        const parsed = validateAcquisitionBatchImportPayload(req.body);
        if (!parsed.valid || !parsed.data) {
          res.status(400).json({ error: parsed.errors.join(' ') });
          return;
        }
        if (parsed.data.autoPublish && req.principal.role !== 'OWNER_ADMIN') {
          res.status(403).json({
            error: 'Only OWNER_ADMIN principals may auto-publish imported merchandise.',
          });
          return;
        }
        if (parsed.data.useFixtures && process.env.NODE_ENV === 'production') {
          res.status(403).json({
            error: 'Test fixture imports are blocked when NODE_ENV=production.',
          });
          return;
        }
        const records = parsed.data.useFixtures
          ? PHASE4_TEST_FIXTURE_RECORDS
          : (parsed.data.records as RawAcquisitionRecord[]);

        const outcome = await runAcquisitionImportBatch({
          sourceName: parsed.data.sourceName,
          sourceUrl: parsed.data.sourceUrl,
          sourceType: parsed.data.sourceType,
          records,
          actor: {
            uid: req.principal.uid,
            email: req.principal.email,
            role: req.principal.role,
          },
          dryRun: parsed.data.dryRun,
          atomicRollbackOnError: parsed.data.atomicRollbackOnError,
          autoPublishEligibleMerch: parsed.data.autoPublish,
        });

        res.status(outcome.ok ? 201 : 400).json(outcome);
      } catch (err) {
        next(err);
      }
    }
  );

  app.post(
    '/api/admin/acquisition/inspect-file',
    requireServerRoles(CATALOGUE_ROLES, resolver),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const parsed = validateSupplierFileInspectPayload(req.body);
        if (!parsed.valid || !parsed.data) {
          res.status(400).json({ error: parsed.errors.join(' ') });
          return;
        }
        const inspected = await inspectSupplierSource(parsed.data);
        res.json({
          format: inspected.format,
          fileName: inspected.fileName,
          totalSourceRows: inspected.totalSourceRows,
          detectedColumns: inspected.detectedColumns,
          sampleRows: inspected.sampleRows,
          suggestedMapping: inspected.suggestedMapping,
          unmappedColumns: inspected.unmappedColumns,
        });
      } catch (err) {
        if (err instanceof Error) {
          res.status(400).json({ error: err.message });
          return;
        }
        next(err);
      }
    }
  );

  app.post(
    '/api/admin/acquisition/import-file',
    requireServerRoles(CATALOGUE_ROLES, resolver),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: 'Authentication required.' });
          return;
        }
        const parsed = validateSupplierFileImportPayload(req.body);
        if (!parsed.valid || !parsed.data) {
          res.status(400).json({ error: parsed.errors.join(' ') });
          return;
        }
        if (parsed.data.autoPublish && req.principal.role !== 'OWNER_ADMIN') {
          res.status(403).json({
            error: 'Only OWNER_ADMIN principals may auto-publish uploaded supplier merchandise.',
          });
          return;
        }
        const inspected = await inspectSupplierSource({
          fileName: parsed.data.fileName,
          buffer: parsed.data.buffer,
          explicitFormat: parsed.data.explicitFormat,
        });
        const effectiveMapping =
          Object.keys(parsed.data.columnMapping).length > 0
            ? parsed.data.columnMapping
            : inspected.suggestedMapping;

        const mapped = mapSupplierRowsToRecords({
          format: inspected.format,
          rows: inspected.rows,
          mapping: effectiveMapping,
          sourceName: parsed.data.sourceName,
          sourceUrl: parsed.data.sourceUrl,
          defaultSupplierName: parsed.data.supplierName,
        });

        const outcome = await runAcquisitionImportBatch({
          sourceName: parsed.data.sourceName,
          sourceUrl: parsed.data.sourceUrl,
          sourceType: `AUTHORISED_SUPPLIER_${mapped.format}`,
          sourceFormat: mapped.format,
          sourceRowsCount: mapped.sourceRowsCount,
          preMappingErrors: mapped.validationErrors.map((e) => ({
            sourceReference: `Row ${e.rowNumber} (${e.sourceReference})`,
            sku: e.sku,
            error: e.error,
          })),
          records: mapped.mappedRecords,
          actor: {
            uid: req.principal.uid,
            email: req.principal.email,
            role: req.principal.role,
          },
          dryRun: parsed.data.dryRun,
          atomicRollbackOnError: parsed.data.atomicRollbackOnError,
          autoPublishEligibleMerch: parsed.data.autoPublish,
        });

        res.status(outcome.ok || parsed.data.dryRun ? (parsed.data.dryRun ? 200 : 201) : 400).json({
          ...outcome,
          unmappedColumns: mapped.unmappedColumns,
        });
      } catch (err) {
        if (err instanceof Error && err.message !== 'DATABASE_NOT_CONFIGURED') {
          res.status(400).json({ error: err.message });
          return;
        }
        next(err);
      }
    }
  );

  app.get(
    '/api/admin/acquisition/variants',
    requireServerRoles(STAFF_ROLES, resolver),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const { page, limit } = sanitizePaginationQuery(req.query.page, req.query.limit);
        const result = await listStagedVariantsReview({
          q: typeof req.query.q === 'string' ? req.query.q : undefined,
          page,
          limit,
        });
        res.json(result);
      } catch (err) {
        next(err);
      }
    }
  );

  app.get(
    '/api/admin/acquisition/duplicates',
    requireServerRoles(STAFF_ROLES, resolver),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const status = typeof req.query.status === 'string' ? req.query.status : 'ALL';
        const result = await listDuplicateCandidates(status);
        res.json(result);
      } catch (err) {
        next(err);
      }
    }
  );

  app.post(
    '/api/admin/acquisition/duplicates/:id/resolve',
    requireServerRoles(STAFF_ROLES, resolver),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: 'Authentication required.' });
          return;
        }
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        if (!id || !UUID_OR_ID_REGEX.test(id)) {
          res.status(400).json({ error: 'Invalid duplicate candidate ID.' });
          return;
        }
        const parsed = validateDuplicateResolutionPayload(req.body);
        if (!parsed.valid || !parsed.data) {
          res.status(400).json({ error: parsed.errors.join(' ') });
          return;
        }
        const outcome = await resolveDuplicateCandidate(
          id,
          parsed.data.decision,
          parsed.data.notes,
          {
            uid: req.principal.uid,
            email: req.principal.email,
            role: req.principal.role,
          }
        );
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

  app.get(
    '/api/admin/acquisition/categories',
    requireServerRoles(STAFF_ROLES, resolver),
    async (_req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const result = await listAcquisitionCategoryHierarchy();
        res.json(result);
      } catch (err) {
        next(err);
      }
    }
  );

  app.get(
    '/api/admin/acquisition/batches',
    requireServerRoles(STAFF_ROLES, resolver),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const { page, limit } = sanitizePaginationQuery(req.query.page, req.query.limit);
        const result = await listImportBatches({ page, limit });
        res.json(result);
      } catch (err) {
        next(err);
      }
    }
  );

  // --- Public Blog (Scheduled 3/week from Jan 2024) & Shroomdex Encyclopedia ---

  app.get('/api/blog', async (req: Request, res: Response, next: NextFunction) => {
    try {
      // Automatically publish any scheduled blog posts whose publishDate <= today (throttled every 15 min)
      await publishDueScheduledBlogs().catch(() => {});
      const { page, limit } = sanitizePaginationQuery(req.query.page, req.query.limit ?? 18);
      const search = typeof req.query.search === 'string' ? req.query.search : undefined;
      const category = typeof req.query.category === 'string' ? req.query.category : undefined;
      const result = await listPublishedBlogPosts({ page, limit, search, category });
      res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/blog/:slug', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const post = await getPublishedBlogPostBySlug(req.params.slug);
      if (!post) {
        res.status(404).json({ error: 'Article not found.' });
        return;
      }
      res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
      res.json({ post });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/shroomdex', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const search = typeof req.query.search === 'string' ? req.query.search : undefined;
      const potencyRaw = typeof req.query.potency === 'string' ? Number(req.query.potency) : undefined;
      const entries = await listShroomdexEntries({
        search,
        potencyLevel: Number.isFinite(potencyRaw) ? potencyRaw : undefined,
      });
      res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
      res.json({ entries });
    } catch (err) {
      next(err);
    }
  });

  app.get(
    '/api/admin/blog',
    requireServerRoles(STAFF_ROLES, resolver),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const { page, limit } = sanitizePaginationQuery(req.query.page, req.query.limit ?? 24);
        const search = typeof req.query.search === 'string' ? req.query.search : undefined;
        const category = typeof req.query.category === 'string' ? req.query.category : undefined;
        const result = await listPublishedBlogPosts({
          page,
          limit,
          search,
          category,
          includeScheduled: true,
        });
        res.json(result);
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

      const baseUrl = env.appOrigin ?? `${req.protocol}://${req.get('host') ?? 'shroombros.uk'}`;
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

  app.post('/api/orders', publicFormRateLimiter, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
      const email = typeof body.email === 'string' ? body.email.trim() : '';
      const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
      const country = typeof body.country === 'string' ? body.country.trim() : '';
      const addressLine1 = typeof body.addressLine1 === 'string' ? body.addressLine1.trim() : '';
      const city = typeof body.city === 'string' ? body.city.trim() : '';
      const postcode = typeof body.postcode === 'string' ? body.postcode.trim() : '';
      const notes = typeof body.notes === 'string' ? body.notes.trim() : '';
      const rawShippingMethod =
        typeof body.shippingMethod === 'string' ? body.shippingMethod.trim().toLowerCase() : 'uk';
      const shippingMethod: 'uk' | 'europe' | 'international' =
        rawShippingMethod === 'europe' || rawShippingMethod === 'international'
          ? rawShippingMethod
          : 'uk';
      const rawPaymentMethod =
        typeof body.paymentMethod === 'string' ? body.paymentMethod.trim().toLowerCase() : 'bank_transfer';
      const paymentMethod: 'bank_transfer' | 'crypto' =
        rawPaymentMethod === 'crypto' ? 'crypto' : 'bank_transfer';
      const rawItems = Array.isArray(body.items) ? body.items : [];

      if (fullName.length < 2 || !email.includes('@') || phone.length < 6 || addressLine1.length < 3 || city.length < 2 || postcode.length < 3) {
        res.status(400).json({ accepted: false, error: 'Please complete all required delivery fields including a valid phone number.' });
        return;
      }
      if (shippingMethod !== 'uk' && country.length < 2) {
        res.status(400).json({ accepted: false, error: 'Please enter your destination country.' });
        return;
      }
      if (rawItems.length === 0) {
        res.status(400).json({ accepted: false, error: 'Your shopping bag is empty.' });
        return;
      }

      let subtotalGbp = 0;
      let totalBulkSavingsGbp = 0;
      let hasBulkTierDiscount = false;
      const lines: string[] = [];
      const orderItems: Array<{
        sku: string;
        name: string;
        variantLabel: string;
        quantity: number;
        unitPriceGbp: number;
      }> = [];
      const wholeCartQty =
        WHOLESALE_CONFIG.tierCountingMode === 'wholeCart'
          ? (rawItems as Array<Record<string, unknown>>).reduce(
            (sum, it) =>
              sum +
              Math.max(1, Math.min(WHOLESALE_CONFIG.maxLineQty, Math.floor(Number(it.quantity ?? 1)))),
            0
          )
          : undefined;

      for (const item of rawItems as Array<Record<string, unknown>>) {
        const qty = Math.max(
          1,
          Math.min(WHOLESALE_CONFIG.maxLineQty, Math.floor(Number(item.quantity ?? 1)))
        );
        const rawBase = Number(item.basePriceGbp ?? item.unitPriceGbp ?? 0);
        const rawSale =
          item.salePriceGbp !== undefined && item.salePriceGbp !== null
            ? Number(item.salePriceGbp)
            : null;
        if (!Number.isFinite(rawBase) || rawBase <= 0) continue;
        // Recompute authoritative tiered unit price on the server (with whole-cart mix & match)
        const tiered = getLineTotalGbp(rawBase, rawSale, qty, wholeCartQty);
        if (tiered.discountPercent > 0) hasBulkTierDiscount = true;
        totalBulkSavingsGbp += tiered.savingsGbp;
        subtotalGbp += tiered.lineTotalGbp;
        const name = String(item.name ?? 'Product');
        const variantLabel = String(item.variantLabel ?? 'Standard');
        const sku = String(item.sku ?? 'ITEM');
        orderItems.push({ sku, name, variantLabel, quantity: qty, unitPriceGbp: tiered.unitPriceGbp });
        lines.push(`${qty}x ${name} (${variantLabel}) @ £${tiered.unitPriceGbp.toFixed(2)}`);
      }
      subtotalGbp = Math.round(subtotalGbp * 100) / 100;

      if (subtotalGbp < 100) {
        res.status(400).json({ accepted: false, error: 'Minimum order value is £100.00 (GBP).' });
        return;
      }

      const shippingLabel =
        shippingMethod === 'europe'
          ? 'European Shipping'
          : shippingMethod === 'international'
            ? 'International Shipping'
            : 'UK Shipping';
      const shippingGbp =
        shippingMethod === 'europe'
          ? 19.99
          : shippingMethod === 'international'
            ? 29.99
            : subtotalGbp > 500
              ? 0
              : 9.99;
      const resolvedCountry = country || 'United Kingdom';
      const seasonalPromo = calculateSeasonalPromoDiscount(subtotalGbp, {
        hasBulkTierDiscount,
      });
      const seasonalDiscountGbp = seasonalPromo.discountGbp;
      const discountedSubtotalGbp = Math.max(0, subtotalGbp - seasonalDiscountGbp);
      const cryptoDiscountGbp =
        paymentMethod === 'crypto' ? Math.round(discountedSubtotalGbp * 0.05 * 100) / 100 : 0;
      const totalGbp =
        Math.round((discountedSubtotalGbp - cryptoDiscountGbp + shippingGbp) * 100) / 100;

      const discountNotes = [
        notes,
        seasonalDiscountGbp > 0 && seasonalPromo.appliedLabel
          ? `${seasonalPromo.appliedLabel} (-£${seasonalDiscountGbp.toFixed(2)})`
          : '',
        cryptoDiscountGbp > 0 ? `5% Crypto Discount (-£${cryptoDiscountGbp.toFixed(2)})` : '',
      ]
        .filter(Boolean)
        .join(' | ');

      const savedOrder = await createOrder({
        customerName: fullName,
        customerEmail: email,
        customerPhone: phone,
        country: resolvedCountry,
        addressLine1,
        city,
        postcode,
        shippingMethod,
        shippingLabel,
        paymentMethod,
        subtotalGbp,
        shippingGbp,
        totalGbp,
        items: orderItems,
        customerNotes: discountNotes,
        excludeFromSocialProof: Boolean(body.excludeFromSocialProof),
      });

      // Dispatch branded Admin Copy (support@shroombros.uk) with EVERY checkout field and Customer Copy
      const emailDispatch = await sendOrderEmails({
        orderReference: savedOrder.orderReference,
        orderCreatedAt: savedOrder.createdAt,
        customerName: fullName,
        customerEmail: email,
        customerPhone: phone,
        addressLine1,
        city,
        postcode,
        country: resolvedCountry,
        shippingMethod,
        shippingLabel,
        shippingGbp,
        subtotalGbp,
        bulkSavingsGbp: Math.round(totalBulkSavingsGbp * 100) / 100,
        seasonalDiscountGbp,
        seasonalPromoLabel: seasonalPromo.appliedLabel,
        cryptoDiscountGbp,
        totalGbp,
        paymentMethod,
        items: orderItems,
        customerNotes: notes,
        excludeFromSocialProof: Boolean(body.excludeFromSocialProof),
      }).catch(() => null);

      res.status(200).json({
        accepted: true,
        orderId: savedOrder.id,
        orderReference: savedOrder.orderReference,
        contactOrderToken: createSignedOrderContactToken(savedOrder.orderReference),
        shippingMethod,
        shippingLabel,
        subtotalGbp,
        seasonalDiscountGbp,
        seasonalPromoLabel: seasonalPromo.appliedLabel,
        cryptoDiscountGbp,
        shippingGbp,
        totalGbp,
        emailDispatch: emailDispatch
          ? {
            adminNotificationStatus: emailDispatch.adminNotification.deliveryStatus,
            customerConfirmationStatus: emailDispatch.customerConfirmation.deliveryStatus,
          }
          : null,
      });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/orders/track', publicFormRateLimiter, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const orderReference = typeof body.orderReference === 'string' ? body.orderReference.trim() : '';
      const email = typeof body.email === 'string' ? body.email.trim() : '';
      if (orderReference.length < 4 || !email.includes('@')) {
        res.status(400).json({ found: false, error: 'Please enter a valid order reference and billing email.' });
        return;
      }
      const order = await findOrderForTracking(orderReference, email);
      if (!order) {
        res.status(404).json({
          found: false,
          error: 'No matching order was found for that reference and email address.',
        });
        return;
      }
      res.status(200).json({
        found: true,
        order: {
          orderReference: order.orderReference,
          contactOrderToken: createSignedOrderContactToken(order.orderReference),
          status: order.status,
          shippingLabel: order.shippingLabel,
          shippingGbp: order.shippingGbp,
          subtotalGbp: order.subtotalGbp,
          totalGbp: order.totalGbp,
          trackingNumber: order.trackingNumber,
          country: order.country,
          city: order.city,
          items: order.items,
          createdAt: order.createdAt,
          updatedAt: order.updatedAt,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  // --- Admin Orders Management ---

  app.get(
    '/api/admin/orders',
    requireServerRoles(['OWNER_ADMIN', 'CATALOGUE_MANAGER', 'COMPLIANCE_REVIEWER'], resolver),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const q = typeof req.query.q === 'string' ? req.query.q : undefined;
        const status = typeof req.query.status === 'string' ? req.query.status : undefined;
        const rawPage = Number(req.query.page ?? 1);
        const rawLimit = Number(req.query.limit ?? 30);
        const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
        const limit = Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(100, Math.floor(rawLimit)) : 30;
        const result = await listAdminOrders({ q, status, page, limit });
        res.status(200).json(result);
      } catch (err) {
        next(err);
      }
    }
  );

  app.patch(
    '/api/admin/orders/:id',
    requireServerRoles(['OWNER_ADMIN', 'CATALOGUE_MANAGER'], resolver),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const id = Array.isArray(req.params.id) ? req.params.id[0] ?? '' : req.params.id ?? '';
        const body = (req.body ?? {}) as Record<string, unknown>;
        const patch: Parameters<typeof updateAdminOrder>[1] = {};

        if (typeof body.status === 'string' && VALID_ORDER_STATUSES.has(body.status as OrderStatus)) {
          patch.status = body.status as OrderStatus;
        }
        if (typeof body.customerName === 'string' && body.customerName.trim()) {
          patch.customerName = body.customerName.trim();
        }
        if (typeof body.customerEmail === 'string' && body.customerEmail.trim()) {
          patch.customerEmail = body.customerEmail.trim();
        }
        if (typeof body.country === 'string') {
          patch.country = body.country.trim();
        }
        if (typeof body.addressLine1 === 'string' && body.addressLine1.trim()) {
          patch.addressLine1 = body.addressLine1.trim();
        }
        if (typeof body.city === 'string' && body.city.trim()) {
          patch.city = body.city.trim();
        }
        if (typeof body.postcode === 'string' && body.postcode.trim()) {
          patch.postcode = body.postcode.trim();
        }
        if (body.shippingMethod === 'uk' || body.shippingMethod === 'europe' || body.shippingMethod === 'international') {
          patch.shippingMethod = body.shippingMethod;
        }
        if (typeof body.shippingGbp === 'number' && Number.isFinite(body.shippingGbp) && body.shippingGbp >= 0) {
          patch.shippingGbp = body.shippingGbp;
        }
        if (body.paymentMethod === 'bank_transfer' || body.paymentMethod === 'crypto') {
          patch.paymentMethod = body.paymentMethod;
        }
        if (typeof body.trackingNumber === 'string') {
          patch.trackingNumber = body.trackingNumber.trim();
        }
        if (typeof body.customerNotes === 'string') {
          patch.customerNotes = body.customerNotes.trim();
        }
        if (typeof body.customerPhone === 'string') {
          patch.customerPhone = body.customerPhone.trim();
        }
        if (typeof body.adminNotes === 'string') {
          patch.adminNotes = body.adminNotes.trim();
        }

        const result = await updateAdminOrder(id, patch, {
          uid: req.principal!.uid,
          email: req.principal!.email,
          role: req.principal!.role,
        });
        if (!result) {
          res.status(404).json({ error: 'Order not found.' });
          return;
        }
        res.status(200).json({
          order: result.order,
          statusEmailStatus: result.statusEmailStatus,
        });
      } catch (err) {
        next(err);
      }
    }
  );

  app.delete(
    '/api/admin/orders/:id',
    requireServerRoles(['OWNER_ADMIN'], resolver),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const id = Array.isArray(req.params.id) ? req.params.id[0] ?? '' : req.params.id ?? '';
        const deleted = await deleteAdminOrder(id, {
          uid: req.principal!.uid,
          email: req.principal!.email,
          role: req.principal!.role,
        });
        if (!deleted) {
          res.status(404).json({ error: 'Order not found.' });
          return;
        }
        res.status(200).json({ deleted: true });
      } catch (err) {
        next(err);
      }
    }
  );

  // Admin Manual Order Update Emails: Timeline, Preview (integrity-bound), and Send
  app.get(
    '/api/admin/orders/:id/updates',
    requireServerRoles(['OWNER_ADMIN', 'CATALOGUE_MANAGER', 'COMPLIANCE_REVIEWER'], resolver),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const id = String(req.params.id ?? '').trim();
        const data = await listOrderCommunications(id);
        if (!data) {
          res.status(404).json({ error: 'Order not found.' });
          return;
        }
        res.status(200).json(data);
      } catch (err) {
        next(err);
      }
    }
  );

  app.post(
    '/api/admin/orders/:id/updates/preview',
    requireServerRoles(['OWNER_ADMIN', 'CATALOGUE_MANAGER'], resolver),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const id = String(req.params.id ?? '').trim();
        const body = (req.body ?? {}) as OrderUpdateDraftInput;
        if (!['payment', 'tracking', 'message', 'request'].includes(body.type)) {
          res.status(400).json({ error: 'Invalid update type.' });
          return;
        }
        const preview = await previewOrderUpdate(id, body, {
          uid: req.principal!.uid,
          email: req.principal!.email,
          role: req.principal!.role,
        });
        res.status(200).json(preview);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to preview email.';
        if (msg === 'ORDER_NOT_FOUND') {
          res.status(404).json({ error: 'Order not found.' });
          return;
        }
        if (msg.startsWith('Invalid ') || msg.includes('limit') || msg.includes('HTTPS')) {
          res.status(400).json({ error: msg });
          return;
        }
        next(err);
      }
    }
  );

  app.post(
    '/api/admin/orders/:id/updates/send',
    requireServerRoles(['OWNER_ADMIN', 'CATALOGUE_MANAGER'], resolver),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const id = String(req.params.id ?? '').trim();
        const body = (req.body ?? {}) as {
          previewId?: string;
          updateId?: string;
          paymentDetailsChecked?: boolean;
          sendTestToMe?: boolean;
        };
        if (!body.previewId || !body.updateId) {
          res.status(400).json({ error: 'previewId and updateId are required.' });
          return;
        }
        const result = await sendPreviewedOrderUpdate(
          id,
          {
            previewId: String(body.previewId),
            updateId: String(body.updateId),
            paymentDetailsChecked: Boolean(body.paymentDetailsChecked),
            sendTestToMe: Boolean(body.sendTestToMe),
          },
          {
            uid: req.principal!.uid,
            email: req.principal!.email,
            role: req.principal!.role,
          }
        );
        res.status(200).json(result);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to send order update email.';
        if (
          msg.startsWith('PREVIEW_') ||
          msg.startsWith('Rate limit') ||
          msg.startsWith('Please confirm')
        ) {
          res.status(400).json({ error: msg });
          return;
        }
        next(err);
      }
    }
  );

  // --- Wholesale Proforma Invoice Endpoints (noindex, server-computed only) ---

  app.post('/api/wholesale/invoice/pdf', publicFormRateLimiter, async (req: Request, res: Response, next: NextFunction) => {
    try {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      const body = (req.body ?? {}) as Record<string, unknown>;
      const selections = Array.isArray(body.selections) ? body.selections : [];
      const record = await createServerProformaInvoice({
        selections: selections as Array<{ productId: string; variantId?: string; quantity: number }>,
        buyerName: typeof body.buyerName === 'string' ? body.buyerName : '',
        buyerCompany: typeof body.buyerCompany === 'string' ? body.buyerCompany : '',
        buyerEmail: typeof body.buyerEmail === 'string' ? body.buyerEmail : '',
        buyerPhone: typeof body.buyerPhone === 'string' ? body.buyerPhone : '',
        buyerNotes: typeof body.buyerNotes === 'string' ? body.buyerNotes : '',
        status: 'GENERATED',
      });
      const pdfBytes = await buildProformaInvoicePdf(record);
      const dateStamp = new Date().toISOString().slice(0, 10);
      const fileName = `Invoice-ShroomBrosUK-${record.invoiceNumber}-${dateStamp}.pdf`;
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      res.setHeader('X-Invoice-Number', record.invoiceNumber);
      res.status(200).send(Buffer.from(pdfBytes));
    } catch (err) {
      if (err instanceof Error && (err.message.includes('Select at least') || err.message.includes('Minimum wholesale') || err.message.includes('No eligible'))) {
        res.status(400).json({ error: err.message });
        return;
      }
      next(err);
    }
  });

  app.post('/api/wholesale/invoice/email', publicFormRateLimiter, async (req: Request, res: Response, next: NextFunction) => {
    try {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      const body = (req.body ?? {}) as Record<string, unknown>;
      // Honeypot check
      if (typeof body.website === 'string' && body.website.trim().length > 0) {
        res.status(200).json({ sent: true, message: 'Proforma invoice sent.' });
        return;
      }
      const buyerEmail = typeof body.buyerEmail === 'string' ? body.buyerEmail.trim().toLowerCase() : '';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(buyerEmail) || buyerEmail.length > 254) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }
      const selections = Array.isArray(body.selections) ? body.selections : [];
      const copyToStore = Boolean(body.copyToStore);
      const record = await createServerProformaInvoice({
        selections: selections as Array<{ productId: string; variantId?: string; quantity: number }>,
        buyerName: typeof body.buyerName === 'string' ? body.buyerName : '',
        buyerCompany: typeof body.buyerCompany === 'string' ? body.buyerCompany : '',
        buyerEmail,
        buyerNotes: typeof body.buyerNotes === 'string' ? body.buyerNotes : '',
        copyToStore,
        status: 'EMAILED',
      });
      const pdfBytes = await buildProformaInvoicePdf(record);
      const dateStamp = new Date().toISOString().slice(0, 10);
      const pdfFilename = `Invoice-ShroomBrosUK-${record.invoiceNumber}-${dateStamp}.pdf`;
      const issuedAtFormatted = new Date(record.createdAt).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
      const validUntilFormatted = new Date(record.expiresAt).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
      const resumeUrl = `https://shroombros.uk/wholesale?invoice=${record.resumeToken}`;

      const dispatch = await sendWholesaleProformaInvoiceEmail({
        invoiceNumber: record.invoiceNumber,
        buyerName: record.buyerName,
        buyerEmail: record.buyerEmail,
        buyerNotes: record.buyerNotes,
        issuedAtFormatted,
        validUntilFormatted,
        totalUnits: record.totalUnits,
        retailSubtotalGbp: record.retailSubtotalGbp,
        tierSavingsGbp: record.tierSavingsGbp,
        grandTotalGbp: record.grandTotalGbp,
        resumeUrl,
        items: record.items,
        pdfBuffer: Buffer.from(pdfBytes),
        pdfFilename,
        copyToStore,
      });

      res.status(200).json({
        sent: true,
        invoiceNumber: record.invoiceNumber,
        resumeUrl,
        deliveryStatus: dispatch.buyerDispatch.deliveryStatus,
        message: `Proforma invoice ${record.invoiceNumber} has been prepared for ${buyerEmail}.`,
      });
    } catch (err) {
      if (err instanceof Error && (err.message.includes('Select at least') || err.message.includes('Minimum wholesale') || err.message.includes('No eligible'))) {
        res.status(400).json({ error: err.message });
        return;
      }
      next(err);
    }
  });

  app.get('/api/wholesale/invoice/resume/:token', publicFormRateLimiter, async (req: Request, res: Response, next: NextFunction) => {
    try {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      const token = Array.isArray(req.params.token) ? req.params.token[0] ?? '' : req.params.token ?? '';
      const found = await findProformaInvoiceByResumeToken(token);
      if (!found) {
        res.status(404).json({ error: 'Proforma invoice link not found or invalid.' });
        return;
      }
      res.status(200).json(found);
    } catch (err) {
      next(err);
    }
  });

  app.get(
    '/api/admin/wholesale-invoices',
    requireServerRoles(['OWNER_ADMIN', 'CATALOGUE_MANAGER'], resolver),
    async (_req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const items = await listAdminWholesaleInvoices();
        res.status(200).json({ items });
      } catch (err) {
        next(err);
      }
    }
  );

  // Admin Wholesale Inquiries View
  app.get(
    '/api/admin/wholesale-inquiries',
    requireServerRoles(['OWNER_ADMIN', 'CATALOGUE_MANAGER'], resolver),
    async (_req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const db = getDb();
        if (!db) {
          res.status(503).json({ error: 'DATABASE_NOT_CONFIGURED' });
          return;
        }
        const rows = await db
          .select()
          .from(contactSubmissions)
          .where(eq(contactSubmissions.topic, 'Wholesale & Bulk Inquiry'))
          .orderBy(desc(contactSubmissions.createdAt))
          .limit(100);
        res.status(200).json({
          items: rows.map((r) => ({
            id: r.id,
            referenceCode: r.referenceCode,
            name: r.name,
            email: r.email,
            message: r.message,
            status: r.status,
            createdAt: r.createdAt.toISOString(),
          })),
        });
      } catch (err) {
        next(err);
      }
    }
  );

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

  // Wholesale large-order inquiry endpoint (rate-limited + honeypot protected)
  app.post('/api/wholesale-inquiry', publicFormRateLimiter, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      // Honeypot check: bots fill hidden 'website' field
      if (typeof body.website === 'string' && body.website.trim().length > 0) {
        res.status(200).json({ accepted: true, message: 'Thank you for your wholesale inquiry.' });
        return;
      }

      const name = typeof body.name === 'string' ? body.name.trim() : '';
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
      const productInterest = typeof body.productInterest === 'string' ? body.productInterest.trim() : '';
      const estimatedQuantity = typeof body.estimatedQuantity === 'string' ? body.estimatedQuantity.trim() : '';
      const message = typeof body.message === 'string' ? body.message.trim() : '';

      if (name.length < 2 || !email.includes('@') || message.length < 10) {
        res.status(400).json({
          accepted: false,
          error: 'Please provide your name, a valid email address, and details about your bulk order (min 10 characters).',
        });
        return;
      }

      const formattedMessage = [
        `[Wholesale / Large-Order Inquiry]`,
        phone ? `Phone / WhatsApp: ${phone}` : '',
        productInterest ? `Product Interest: ${productInterest}` : '',
        estimatedQuantity ? `Estimated Quantity: ${estimatedQuantity}` : '',
        `Details: ${message}`,
      ]
        .filter(Boolean)
        .join('\n');

      const result = await recordContactSubmission({
        name,
        email,
        topic: 'Wholesale & Bulk Inquiry',
        message: formattedMessage,
      });

      res.status(200).json({
        accepted: result.accepted,
        referenceCode: result.referenceCode,
        message: result.accepted
          ? `Wholesale inquiry received (${result.referenceCode}). Our UK wholesale team will reply via support@shroombros.uk.`
          : result.message,
      });
    } catch (err) {
      next(err);
    }
  });

  // Dynamic XML Sitemap covering all core pages, SEO category pages, published products, and published blog posts
  const handleSitemapRequest = async (_req: Request, res: Response) => {
    const base = 'https://shroombros.uk';
    const today = new Date().toISOString().slice(0, 10);
    const escapeXml = (str: string) =>
      str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');

    const staticPaths: Array<{ path: string; priority: string; changefreq: string }> = [
      { path: '/', priority: '1.0', changefreq: 'daily' },
      { path: '/shop', priority: '0.95', changefreq: 'daily' },
      { path: '/deals', priority: '0.9', changefreq: 'weekly' },
      { path: '/wholesale', priority: '0.9', changefreq: 'weekly' },
      { path: '/how-to-pay-with-crypto', priority: '0.8', changefreq: 'monthly' },
      { path: '/about', priority: '0.7', changefreq: 'monthly' },
      { path: '/blog-news', priority: '0.85', changefreq: 'weekly' },
      { path: '/contact-us', priority: '0.6', changefreq: 'monthly' },
      { path: '/track-your-order', priority: '0.6', changefreq: 'monthly' },
      { path: '/payment-policy', priority: '0.5', changefreq: 'monthly' },
      { path: '/shipping-policy', priority: '0.5', changefreq: 'monthly' },
      { path: '/returns-and-refund', priority: '0.5', changefreq: 'monthly' },
      { path: '/faq', priority: '0.6', changefreq: 'monthly' },
      { path: '/privacy-policy', priority: '0.4', changefreq: 'yearly' },
      { path: '/terms-and-conditions', priority: '0.4', changefreq: 'yearly' },
      { path: '/official-website', priority: '0.5', changefreq: 'monthly' },
    ];

    const seenLocs = new Set<string>();
    const urls: Array<{ loc: string; lastmod?: string; changefreq?: string; priority: string }> = [];
    const pushUrl = (entry: { loc: string; lastmod?: string; changefreq?: string; priority: string }) => {
      if (seenLocs.has(entry.loc)) return;
      seenLocs.add(entry.loc);
      urls.push(entry);
    };

    for (const entry of staticPaths) {
      pushUrl({
        loc: `${base}${entry.path}`,
        lastmod: today,
        changefreq: entry.changefreq,
        priority: entry.priority,
      });
    }

    // Core SEO category landing pages
    const coreCategorySlugs = [
      'magic-mushrooms',
      'shroom-chocolates',
      'shroom-gummies',
      'shroom-capsules',
      'dmt-vape',
      'merch',
    ];
    for (const catSlug of coreCategorySlugs) {
      pushUrl({
        loc: `${base}/product-category/${encodeURIComponent(catSlug)}`,
        lastmod: today,
        changefreq: 'daily',
        priority: '0.85',
      });
    }

    try {
      const [catalogueRes, blogRes] = await Promise.all([
        listPublishedProducts({ page: 1, limit: 500 }),
        listPublishedBlogPosts({ page: 1, limit: 48 }),
      ]);

      for (const product of catalogueRes.products) {
        const catSlug = product.category
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '');
        if (catSlug) {
          pushUrl({
            loc: `${base}/product-category/${encodeURIComponent(catSlug)}`,
            lastmod: today,
            changefreq: 'daily',
            priority: '0.85',
          });
        }
        pushUrl({
          loc: `${base}/shop/${encodeURIComponent(product.slug)}`,
          lastmod: today,
          changefreq: 'weekly',
          priority: '0.8',
        });
      }

      for (const post of blogRes.posts) {
        pushUrl({
          loc: `${base}/blog/${encodeURIComponent(post.slug)}`,
          lastmod: post.publishedAt.slice(0, 10),
          changefreq: 'monthly',
          priority: '0.75',
        });
      }
    } catch (err) {
      console.error('[Shroom Bros UK] Sitemap DB query fallback:', err);
    }

    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...urls.map(
        (u) =>
          `  <url><loc>${escapeXml(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}${u.changefreq ? `<changefreq>${u.changefreq}</changefreq>` : ''}<priority>${u.priority}</priority></url>`
      ),
      '</urlset>',
    ].join('\n');

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    res.status(200).send(xml);
  };

  app.get('/sitemap.xml', handleSitemapRequest);
  app.get('/api/sitemap.xml', handleSitemapRequest);

  // Server-side WhatsApp & Telegram contact redirect endpoints (noindex, rate-limited, no open redirect)
  const contactRedirectRateLimiter = createRateLimitMiddleware({
    bucketName: 'contact-redirect',
    windowMs: 60_000,
    maxRequests: 60,
  });
  app.get('/contact/:channel', contactRedirectRateLimiter, handleContactChannelRedirect);
  app.get('/api/contact/:channel', contactRedirectRateLimiter, handleContactChannelRedirect);

  // Dynamic RSS 2.0 Feed for Shroom Bros UK Blog & Auto-Blog Engine
  const handleRssRequest = async (_req: Request, res: Response) => {
    const base = 'https://shroombros.uk';
    const escapeXml = (str: string) =>
      str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');

    let itemsXml = '';
    try {
      const blogRes = await listPublishedBlogPosts({ page: 1, limit: 48 });
      itemsXml = blogRes.posts
        .map((post) => {
          const link = `${base}/blog/${encodeURIComponent(post.slug)}`;
          const pubDate = new Date(post.publishedAt).toUTCString();
          return [
            '    <item>',
            `      <title>${escapeXml(post.title)}</title>`,
            `      <link>${escapeXml(link)}</link>`,
            `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
            `      <pubDate>${pubDate}</pubDate>`,
            `      <category>${escapeXml(post.category)}</category>`,
            `      <description>${escapeXml(post.excerpt)}</description>`,
            '    </item>',
          ].join('\n');
        })
        .join('\n');
    } catch (err) {
      console.error('[Shroom Bros UK] RSS feed DB query fallback:', err);
    }

    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
      '  <channel>',
      '    <title>Shroom Bros UK — Blog &amp; News</title>',
      `    <link>${base}/blog-news</link>`,
      `    <atom:link href="${base}/rss.xml" rel="self" type="application/rss+xml" />`,
      '    <description>Magic mushroom strain guides, discreet UK &amp; international ordering info, crypto payment guides, and mycology articles from Shroom Bros UK.</description>',
      '    <language>en-gb</language>',
      `    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>`,
      itemsXml,
      '  </channel>',
      '</rss>',
    ].join('\n');

    res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    res.status(200).send(xml);
  };

  app.get('/rss.xml', handleRssRequest);
  app.get('/api/rss.xml', handleRssRequest);

  // Daily Vercel Cron Endpoint (09:00 UTC) for Exact-Date Auto-Blog Publishing
  app.get('/api/cron/auto-blog', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const cronSecret = process.env.CRON_SECRET?.trim();
      if (cronSecret) {
        const authHeader = String(req.headers.authorization ?? '');
        if (authHeader !== `Bearer ${cronSecret}`) {
          res.status(401).json({ error: 'Unauthorized cron request.' });
          return;
        }
      }
      const result = await publishDueScheduledBlogs({ force: true });
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  // Admin Live Auto-Blog Status & Manual Due-Post Catch-Up
  app.get(
    '/api/admin/auto-blog',
    requireServerRoles(['OWNER_ADMIN', 'CATALOGUE_MANAGER', 'COMPLIANCE_REVIEWER'], resolver),
    async (_req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const calendar = await getLiveAutoBlogCalendar();
        res.status(200).json(calendar);
      } catch (err) {
        next(err);
      }
    }
  );

  app.post(
    '/api/admin/auto-blog/publish-due',
    requireServerRoles(['OWNER_ADMIN', 'CATALOGUE_MANAGER'], resolver),
    async (_req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const result = await publishDueScheduledBlogs({ force: true });
        res.status(200).json(result);
      } catch (err) {
        next(err);
      }
    }
  );

  // Public Database-Backed Media Delivery (immutable 1-year edge cache + ETag)
  const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  app.get('/api/media/:id', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const rawId = String(req.params.id ?? '').trim();
      const id = rawId.replace(/\.[a-z0-9]{2,5}$/i, '');
      if (!UUID_RE.test(id)) {
        res.status(404).end();
        return;
      }

      const db = getDb();
      if (!db) {
        res.status(503).end();
        return;
      }

      const [asset] = await db
        .select({
          contentType: mediaAssets.contentType,
          sha256: mediaAssets.sha256,
          dataBase64: mediaAssets.dataBase64,
        })
        .from(mediaAssets)
        .where(eq(mediaAssets.id, id))
        .limit(1);

      if (!asset) {
        res.status(404).end();
        return;
      }

      const etag = `"${asset.sha256}"`;
      res.removeHeader('Pragma');
      res.removeHeader('Expires');
      res.setHeader('Content-Type', asset.contentType || 'image/jpeg');
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable, s-maxage=31536000');
      res.setHeader('ETag', etag);
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');

      if (req.headers['if-none-match'] === etag) {
        res.status(304).end();
        return;
      }

      const buf = Buffer.from(asset.dataBase64, 'base64');
      res.setHeader('Content-Length', String(buf.length));
      res.status(200).send(buf);
    } catch (err) {
      next(err);
    }
  });

  // Public sanitized recent-purchase / truthful store notices (zero PII)
  app.get('/api/social-proof', publicFormRateLimiter, async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const feed = await getSocialProofFeed();
      res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
      res.status(200).json(feed);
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
