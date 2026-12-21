import crypto from 'crypto';
import { and, asc, desc, eq, gte, ilike, inArray, lte, or, sql } from 'drizzle-orm';
import { getDb, isDatabaseConfigured } from '../../db/client.ts';
import {
  emailOutbox,
  governanceAuditLog,
  governanceReviews,
  inventory,
  inventoryAdjustments,
  orders,
  productCategories,
  productImages,
  products,
  productVariants,
  staffRoles,
  stagingImports,
  users,
} from '../../db/schema.ts';
import {
  containsIntakeBlocklistedTerms,
  MATERIAL_COMPLIANCE_FIELDS,
} from '../../shared/compliance.ts';
import type { GovernanceWorkflowState, UserRole } from '../../shared/types.ts';
import { sendAdminAccountNotification } from '../email/emailService.ts';
import type { AdminProductPayload } from '../validation.ts';

export interface AdminActor {
  uid: string;
  email: string;
  role: UserRole;
}

function assertDbConfigured() {
  const db = getDb();
  if (!db || !isDatabaseConfigured()) {
    throw new Error('DATABASE_NOT_CONFIGURED');
  }
  return db;
}

// --- 1. Dashboard Overview (100% DB-derived, zero fabricated sales/revenue) ---

export async function getAdminOverviewMetrics() {
  const db = assertDbConfigured();

  const [stateCounts, invMetrics, recentRows, orderMetrics] = await Promise.all([
    db
      .select({
        workflowState: products.workflowState,
        archived: products.archived,
        count: sql<number>`count(*)::int`,
      })
      .from(products)
      .groupBy(products.workflowState, products.archived),
    db
      .select({
        totalInventoryItems: sql<number>`count(*)::int`,
        totalUnitsOnHand: sql<number>`coalesce(sum(${inventory.quantity}), 0)::int`,
        lowStockProducts: sql<number>`count(*) filter (where ${inventory.trackInventory} = true and ${inventory.quantity} <= ${inventory.lowStockThreshold})::int`,
      })
      .from(inventory),
    db
      .select()
      .from(governanceAuditLog)
      .orderBy(desc(governanceAuditLog.createdAt))
      .limit(12),
    db
      .select({
        totalOrders: sql<number>`count(*)::int`,
        pendingOrders: sql<number>`count(*) filter (where ${orders.status} in ('PENDING_PAYMENT', 'PAID', 'PROCESSING'))::int`,
        totalRevenueGbp: sql<number>`coalesce(sum(${orders.totalGbp}) filter (where ${orders.status} <> 'CANCELLED'), 0)::float8`,
      })
      .from(orders)
      .catch(() => [{ totalOrders: 0, pendingOrders: 0, totalRevenueGbp: 0 }]),
  ]);

  let totalPublishedProducts = 0;
  let draftProducts = 0;
  let pendingProductReviews = 0;
  let productsUnderReview = 0;
  let approvedAwaitingPublication = 0;
  let rejectedProducts = 0;
  let suspendedProducts = 0;
  let archivedProducts = 0;

  for (const row of stateCounts) {
    const c = Number(row.count) || 0;
    if (row.archived) {
      archivedProducts += c;
      continue;
    }
    switch (row.workflowState) {
      case 'PUBLISHED':
        totalPublishedProducts += c;
        break;
      case 'PENDING_REVIEW':
        pendingProductReviews += c;
        draftProducts += c;
        break;
      case 'NEEDS_MORE_INFORMATION':
        draftProducts += c;
        break;
      case 'UNDER_REVIEW':
        productsUnderReview += c;
        break;
      case 'APPROVED':
        approvedAwaitingPublication += c;
        break;
      case 'REJECTED':
        rejectedProducts += c;
        break;
      case 'SUSPENDED':
        suspendedProducts += c;
        break;
    }
  }

  return {
    metrics: {
      totalPublishedProducts,
      draftProducts,
      pendingProductReviews,
      productsUnderReview,
      approvedAwaitingPublication,
      rejectedProducts,
      suspendedProducts,
      archivedProducts,
      totalInventoryItems: Number(invMetrics[0]?.totalInventoryItems ?? 0),
      totalUnitsOnHand: Number(invMetrics[0]?.totalUnitsOnHand ?? 0),
      lowStockProducts: Number(invMetrics[0]?.lowStockProducts ?? 0),
      totalOrders: Number(orderMetrics[0]?.totalOrders ?? 0),
      pendingOrders: Number(orderMetrics[0]?.pendingOrders ?? 0),
      totalRevenueGbp: Math.round((Number(orderMetrics[0]?.totalRevenueGbp ?? 0) + Number.EPSILON) * 100) / 100,
    },
    recentActivities: recentRows.map((row) => ({
      id: row.id,
      entityType: row.entityType,
      entityLabel: row.entityLabel || row.productId || 'System',
      actorEmail: row.actorEmail || row.actorUserId || 'system',
      actorRole: row.actorRole,
      action: row.action,
      fromState: row.fromState,
      toState: row.toState,
      reason: row.reason,
      createdAt: row.createdAt.toISOString(),
    })),
  };
}

// --- 2. Product Management ---

export async function listAdminProducts(params: {
  q?: string;
  categoryId?: string;
  status?: string;
  includeArchived?: boolean;
  page: number;
  limit: number;
}) {
  const db = assertDbConfigured();
  const offset = (params.page - 1) * params.limit;
  const conditions = [];

  if (!params.includeArchived) {
    conditions.push(eq(products.archived, false));
  }
  if (params.categoryId && params.categoryId !== 'ALL') {
    conditions.push(eq(products.categoryId, params.categoryId));
  }
  if (params.status && params.status !== 'ALL') {
    conditions.push(eq(products.workflowState, params.status as GovernanceWorkflowState));
  }
  if (params.q && params.q.trim().length > 0) {
    const pattern = `%${params.q.trim()}%`;
    const expr = or(ilike(products.name, pattern), ilike(products.sku, pattern));
    if (expr) conditions.push(expr);
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [{ total }] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(products)
    .where(whereClause);

  const rows = await db
    .select({
      product: products,
      categoryName: productCategories.name,
      categorySlug: productCategories.slug,
      review: governanceReviews,
    })
    .from(products)
    .innerJoin(productCategories, eq(products.categoryId, productCategories.id))
    .leftJoin(governanceReviews, eq(governanceReviews.productId, products.id))
    .where(whereClause)
    .orderBy(desc(products.updatedAt), asc(products.name))
    .limit(params.limit)
    .offset(offset);

  if (rows.length === 0) {
    return { items: [], total: Number(total ?? 0), page: params.page, limit: params.limit };
  }

  const ids = rows.map((r) => r.product.id);
  const [imgRows, varRows, invRows] = await Promise.all([
    db
      .select()
      .from(productImages)
      .where(inArray(productImages.productId, ids))
      .orderBy(asc(productImages.sortOrder)),
    db
      .select()
      .from(productVariants)
      .where(inArray(productVariants.productId, ids))
      .orderBy(asc(productVariants.sortOrder)),
    db.select().from(inventory).where(inArray(inventory.productId, ids)),
  ]);

  const invByVariant = new Map(invRows.map((i) => [i.variantId, i]));

  const items = rows.map(({ product, categoryName, categorySlug, review }) => {
    const imgs = imgRows.filter((i) => i.productId === product.id);
    const vars = varRows
      .filter((v) => v.productId === product.id)
      .map((v) => {
        const inv = invByVariant.get(v.id);
        return {
          id: v.id,
          sku: v.sku,
          label: v.label,
          optionName: v.optionName,
          optionValue: v.optionValue,
          priceGbp: v.priceGbp !== null ? Number(v.priceGbp) : null,
          salePriceGbp: v.salePriceGbp !== null ? Number(v.salePriceGbp) : null,
          quantity: inv?.quantity ?? 0,
          lowStockThreshold: inv?.lowStockThreshold ?? 5,
          availability: inv?.availability ?? v.availability,
        };
      });

    const totalStock = vars.reduce((sum, v) => sum + v.quantity, 0);

    return {
      id: product.id,
      slug: product.slug,
      sku: product.sku,
      name: product.name,
      brand: product.brand,
      subtitle: product.subtitle,
      description: product.description,
      materialsAndComposition: product.materialsAndComposition,
      categoryId: product.categoryId,
      categoryName,
      categorySlug,
      priceGbp: product.priceGbp !== null ? Number(product.priceGbp) : null,
      salePriceGbp: product.salePriceGbp !== null ? Number(product.salePriceGbp) : null,
      enquiryOnly: product.enquiryOnly || product.priceGbp === null,
      seoTitle: product.seoTitle,
      seoDescription: product.seoDescription,
      seoNoIndex: product.seoNoIndex,
      workflowState: product.workflowState,
      archived: product.archived,
      featured: product.featured,
      isDemo: product.isDemo,
      totalStock,
      images: imgs.map((i) => ({
        id: i.id,
        url: i.url,
        alt: i.alt,
        isPrimary: i.isPrimary,
      })),
      variants: vars,
      review: review
        ? {
            legalEligibilityVerified: review.legalEligibilityVerified,
            controlledSubstanceCleared: review.controlledSubstanceCleared,
            reviewNotes: review.reviewNotes,
            reviewedAt: review.reviewedAt?.toISOString() ?? null,
            lastMaterialEditAt: review.lastMaterialEditAt?.toISOString() ?? null,
          }
        : null,
      createdAt: product.createdAt.toISOString(),
      updatedAt: product.updatedAt.toISOString(),
    };
  });

  return { items, total: Number(total ?? 0), page: params.page, limit: params.limit };
}

export async function createAdminProduct(payload: AdminProductPayload, actor: AdminActor) {
  const db = assertDbConfigured();

  const flagged = containsIntakeBlocklistedTerms(
    `${payload.name} ${payload.materialsAndComposition} ${payload.description}`
  );
  if (flagged) {
    return {
      ok: false as const,
      statusCode: 400,
      error: `Controlled-substance term "${flagged}" is prohibited.`,
    };
  }

  return db.transaction(async (tx) => {
    const [cat] = await tx
      .select()
      .from(productCategories)
      .where(eq(productCategories.id, payload.categoryId))
      .limit(1);
    if (!cat) {
      return { ok: false as const, statusCode: 400, error: 'Selected category does not exist.' };
    }

    const dup = await tx
      .select({ id: products.id })
      .from(products)
      .where(or(eq(products.sku, payload.sku), eq(products.slug, payload.slug)))
      .limit(1);
    if (dup[0]) {
      return {
        ok: false as const,
        statusCode: 409,
        error: 'A product with that SKU or slug already exists.',
      };
    }

    const shouldPublishNow = payload.publishNow && actor.role === 'OWNER_ADMIN';
    const initialWorkflow: GovernanceWorkflowState = shouldPublishNow ? 'PUBLISHED' : 'PENDING_REVIEW';
    const now = new Date();

    const [inserted] = await tx
      .insert(products)
      .values({
        categoryId: payload.categoryId,
        slug: payload.slug,
        sku: payload.sku,
        name: payload.name,
        subtitle: payload.subtitle,
        description: payload.description,
        details: [payload.materialsAndComposition],
        materialsAndComposition: payload.materialsAndComposition,
        currency: 'GBP',
        priceGbp: payload.priceGbp !== null ? payload.priceGbp.toFixed(2) : null,
        salePriceGbp: payload.salePriceGbp !== null ? payload.salePriceGbp.toFixed(2) : null,
        enquiryOnly: payload.enquiryOnly || payload.priceGbp === null,
        searchKeywords: [cat.name.toLowerCase(), payload.sku.toLowerCase()],
        searchTags: [cat.name],
        materialSummary: payload.materialsAndComposition.slice(0, 120),
        searchableText: `${payload.name} ${payload.subtitle} ${payload.materialsAndComposition} ${cat.name}`,
        seoTitle: payload.seoTitle,
        seoDescription: payload.seoDescription,
        seoNoIndex: !shouldPublishNow,
        workflowState: initialWorkflow,
        archived: false,
        isDemo: false,
        featured: payload.featured,
      })
      .returning();

    for (let i = 0; i < payload.images.length; i++) {
      const img = payload.images[i];
      await tx.insert(productImages).values({
        productId: inserted.id,
        url: img.url,
        alt: img.alt || payload.name,
        aspectRatio: '4:3',
        isPrimary: img.isPrimary || i === 0,
        sortOrder: i,
      });
    }

    for (let i = 0; i < payload.variants.length; i++) {
      const v = payload.variants[i];
      const [insertedVar] = await tx
        .insert(productVariants)
        .values({
          productId: inserted.id,
          sku: v.sku,
          label: v.label,
          optionName: v.optionName,
          optionValue: v.optionValue,
          priceGbp: v.priceGbp !== null ? v.priceGbp.toFixed(2) : null,
          salePriceGbp: v.salePriceGbp !== null ? v.salePriceGbp.toFixed(2) : null,
          availability: v.availability,
          sortOrder: i,
        })
        .returning();

      await tx.insert(inventory).values({
        productId: inserted.id,
        variantId: insertedVar.id,
        quantity: v.quantity,
        lowStockThreshold: v.lowStockThreshold,
        trackInventory: true,
        availability: v.availability,
      });
    }

    await tx.insert(governanceReviews).values({
      productId: inserted.id,
      reviewerUserId: shouldPublishNow ? actor.uid : null,
      workflowState: initialWorkflow,
      legalEligibilityVerified: shouldPublishNow,
      controlledSubstanceCleared: shouldPublishNow,
      reviewedAt: shouldPublishNow ? now : null,
      reviewNotes: shouldPublishNow
        ? 'Created and published directly by OWNER_ADMIN via Admin Catalogue.'
        : 'Created via Admin Product Catalogue; awaiting compliance review.',
    });

    await tx.insert(governanceAuditLog).values({
      entityType: 'PRODUCT',
      entityLabel: `${inserted.name} (${inserted.sku})`,
      productId: inserted.id,
      actorUserId: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: shouldPublishNow ? 'PRODUCT_CREATED_PUBLISHED' : 'PRODUCT_CREATED',
      fromState: initialWorkflow,
      toState: initialWorkflow,
      reason:
        payload.reason ||
        (shouldPublishNow
          ? 'Created and published new retail merchandise listing.'
          : 'Created new product draft in PENDING_REVIEW.'),
      revisionSnapshot: {
        sku: inserted.sku,
        slug: inserted.slug,
        priceGbp: payload.priceGbp,
        enquiryOnly: payload.enquiryOnly,
      },
    });

    return { ok: true as const, statusCode: 201, productId: inserted.id };
  });
}

export async function updateAdminProduct(
  productId: string,
  payload: AdminProductPayload,
  actor: AdminActor
) {
  const db = assertDbConfigured();

  const flagged = containsIntakeBlocklistedTerms(
    `${payload.name} ${payload.materialsAndComposition} ${payload.description}`
  );
  if (flagged) {
    return {
      ok: false as const,
      statusCode: 400,
      error: `Controlled-substance term "${flagged}" is prohibited.`,
    };
  }

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(products)
      .where(eq(products.id, productId))
      .limit(1);
    if (!existing) {
      return { ok: false as const, statusCode: 404, error: 'Product not found.' };
    }

    const [cat] = await tx
      .select()
      .from(productCategories)
      .where(eq(productCategories.id, payload.categoryId))
      .limit(1);
    if (!cat) {
      return { ok: false as const, statusCode: 400, error: 'Selected category does not exist.' };
    }

    const materialChanged =
      existing.name !== payload.name ||
      existing.sku !== payload.sku ||
      existing.categoryId !== payload.categoryId ||
      existing.description !== payload.description ||
      existing.materialsAndComposition !== payload.materialsAndComposition;

    const wasApprovedOrPublished =
      existing.workflowState === 'APPROVED' || existing.workflowState === 'PUBLISHED';
    const keepPublishedByOwner = actor.role === 'OWNER_ADMIN' && payload.publishNow;
    const mustResetToPending = materialChanged && wasApprovedOrPublished && !keepPublishedByOwner;
    const nextState: GovernanceWorkflowState = keepPublishedByOwner
      ? 'PUBLISHED'
      : mustResetToPending
        ? 'PENDING_REVIEW'
        : existing.workflowState;

    const now = new Date();
    await tx
      .update(products)
      .set({
        categoryId: payload.categoryId,
        slug: payload.slug,
        sku: payload.sku,
        name: payload.name,
        subtitle: payload.subtitle,
        description: payload.description,
        materialsAndComposition: payload.materialsAndComposition,
        priceGbp: payload.priceGbp !== null ? payload.priceGbp.toFixed(2) : null,
        salePriceGbp: payload.salePriceGbp !== null ? payload.salePriceGbp.toFixed(2) : null,
        enquiryOnly: payload.enquiryOnly || payload.priceGbp === null,
        seoTitle: payload.seoTitle,
        seoDescription: payload.seoDescription,
        seoNoIndex: nextState !== 'PUBLISHED',
        workflowState: nextState,
        featured: payload.featured,
        searchableText: `${payload.name} ${payload.subtitle} ${payload.materialsAndComposition} ${cat.name}`,
        updatedAt: now,
      })
      .where(eq(products.id, productId));

    // Sync images
    await tx.delete(productImages).where(eq(productImages.productId, productId));
    for (let i = 0; i < payload.images.length; i++) {
      const img = payload.images[i];
      await tx.insert(productImages).values({
        productId,
        url: img.url,
        alt: img.alt || payload.name,
        aspectRatio: '4:3',
        isPrimary: img.isPrimary || i === 0,
        sortOrder: i,
      });
    }

    // Full multi-variant diff CRUD (match by id or sku, delete removed, insert new, log stock edits)
    const existingVars = await tx
      .select()
      .from(productVariants)
      .where(eq(productVariants.productId, productId))
      .orderBy(asc(productVariants.sortOrder));
    const existingInvRows = await tx
      .select()
      .from(inventory)
      .where(eq(inventory.productId, productId));
    const existingVarById = new Map(existingVars.map((v) => [v.id, v]));
    const existingVarBySku = new Map(existingVars.map((v) => [v.sku, v]));
    const invByVariantId = new Map(existingInvRows.map((i) => [i.variantId, i]));

    const keptVariantIds = new Set<string>();
    const toProcess = payload.variants.map((v, idx) => {
      const matched = (v.id ? existingVarById.get(v.id) : undefined) ?? existingVarBySku.get(v.sku);
      if (matched) keptVariantIds.add(matched.id);
      return { input: v, matched, idx };
    });

    const removedIds = existingVars
      .filter((ev) => !keptVariantIds.has(ev.id))
      .map((ev) => ev.id);
    if (removedIds.length > 0) {
      await tx.delete(productVariants).where(inArray(productVariants.id, removedIds));
    }

    for (const { input, matched, idx } of toProcess) {
      if (matched) {
        await tx
          .update(productVariants)
          .set({
            sku: input.sku,
            label: input.label,
            optionName: input.optionName,
            optionValue: input.optionValue,
            priceGbp: input.priceGbp !== null ? input.priceGbp.toFixed(2) : null,
            salePriceGbp: input.salePriceGbp !== null ? input.salePriceGbp.toFixed(2) : null,
            availability: input.availability,
            sortOrder: idx,
            updatedAt: now,
          })
          .where(eq(productVariants.id, matched.id));

        const inv = invByVariantId.get(matched.id);
        if (inv) {
          await tx
            .update(inventory)
            .set({
              quantity: input.quantity,
              availability: input.availability,
              lowStockThreshold: input.lowStockThreshold,
              updatedAt: now,
            })
            .where(eq(inventory.id, inv.id));

          if (inv.quantity !== input.quantity) {
            await tx.insert(inventoryAdjustments).values({
              inventoryId: inv.id,
              productId,
              variantId: matched.id,
              sku: input.sku,
              previousQuantity: inv.quantity,
              quantityDelta: input.quantity - inv.quantity,
              newQuantity: input.quantity,
              reason: payload.reason || 'Updated via product editor',
              actorUserId: actor.uid,
              actorEmail: actor.email,
            });
          }
        } else {
          await tx.insert(inventory).values({
            productId,
            variantId: matched.id,
            quantity: input.quantity,
            lowStockThreshold: input.lowStockThreshold,
            trackInventory: true,
            availability: input.availability,
          });
        }
      } else {
        const [insertedVar] = await tx
          .insert(productVariants)
          .values({
            productId,
            sku: input.sku,
            label: input.label,
            optionName: input.optionName,
            optionValue: input.optionValue,
            priceGbp: input.priceGbp !== null ? input.priceGbp.toFixed(2) : null,
            salePriceGbp: input.salePriceGbp !== null ? input.salePriceGbp.toFixed(2) : null,
            availability: input.availability,
            sortOrder: idx,
          })
          .returning();

        await tx.insert(inventory).values({
          productId,
          variantId: insertedVar.id,
          quantity: input.quantity,
          lowStockThreshold: input.lowStockThreshold,
          trackInventory: true,
          availability: input.availability,
        });
      }
    }

    if (mustResetToPending) {
      await tx
        .update(governanceReviews)
        .set({
          workflowState: 'PENDING_REVIEW',
          legalEligibilityVerified: false,
          lastMaterialEditAt: now,
          reviewNotes: `Material fields (${MATERIAL_COMPLIANCE_FIELDS.join(', ')}) edited; re-review required.`,
          updatedAt: now,
        })
        .where(eq(governanceReviews.productId, productId));
    }

    await tx.insert(governanceAuditLog).values({
      entityType: 'PRODUCT',
      entityLabel: `${payload.name} (${payload.sku})`,
      productId,
      actorUserId: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: mustResetToPending ? 'MATERIAL_EDIT_REQUIRES_REREVIEW' : 'PRODUCT_UPDATED',
      fromState: existing.workflowState,
      toState: nextState,
      reason:
        payload.reason ||
        (mustResetToPending
          ? 'Material compliance fields updated; product reset to PENDING_REVIEW.'
          : 'Updated product listing & variants.'),
      revisionSnapshot: {
        previousName: existing.name,
        newName: payload.name,
        previousPriceGbp: existing.priceGbp !== null ? Number(existing.priceGbp) : null,
        newPriceGbp: payload.priceGbp,
        variantCount: payload.variants.length,
        materialChanged,
      },
    });

    return {
      ok: true as const,
      statusCode: 200,
      resetToPending: mustResetToPending,
      workflowState: nextState,
    };
  });
}

export async function toggleAdminProductStatus(
  productId: string,
  active: boolean,
  reason: string,
  actor: AdminActor
) {
  const db = assertDbConfigured();

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(products)
      .where(eq(products.id, productId))
      .limit(1);
    if (!existing) {
      return { ok: false as const, statusCode: 404, error: 'Product not found.' };
    }

    if (active) {
      const flagged = containsIntakeBlocklistedTerms(
        `${existing.name} ${existing.materialsAndComposition} ${existing.description}`
      );
      if (flagged) {
        return {
          ok: false as const,
          statusCode: 400,
          error: `Cannot activate product containing controlled-substance term "${flagged}".`,
        };
      }
    }

    const now = new Date();
    const nextState: GovernanceWorkflowState = active ? 'PUBLISHED' : 'SUSPENDED';

    await tx
      .update(products)
      .set({
        workflowState: nextState,
        seoNoIndex: !active,
        archived: false,
        updatedAt: now,
      })
      .where(eq(products.id, productId));

    const [review] = await tx
      .select()
      .from(governanceReviews)
      .where(eq(governanceReviews.productId, productId))
      .limit(1);

    if (review) {
      await tx
        .update(governanceReviews)
        .set({
          workflowState: nextState,
          legalEligibilityVerified: active ? true : review.legalEligibilityVerified,
          controlledSubstanceCleared: active ? true : review.controlledSubstanceCleared,
          reviewedAt: active ? now : review.reviewedAt,
          reviewNotes: reason,
          updatedAt: now,
        })
        .where(eq(governanceReviews.id, review.id));
    } else {
      await tx.insert(governanceReviews).values({
        productId,
        reviewerUserId: actor.uid,
        workflowState: nextState,
        legalEligibilityVerified: active,
        controlledSubstanceCleared: active,
        reviewedAt: active ? now : null,
        reviewNotes: reason,
      });
    }

    await tx.insert(governanceAuditLog).values({
      entityType: 'PRODUCT',
      entityLabel: `${existing.name} (${existing.sku})`,
      productId,
      actorUserId: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: active ? 'PUBLISHED' : 'SUSPENDED',
      fromState: existing.workflowState,
      toState: nextState,
      reason,
    });

    return { ok: true as const, statusCode: 200, workflowState: nextState };
  });
}

export async function deleteAdminProduct(
  productId: string,
  reason: string,
  actor: AdminActor
) {
  if (actor.role !== 'OWNER_ADMIN') {
    return {
      ok: false as const,
      statusCode: 403,
      error: 'Only OWNER_ADMIN principals may permanently delete catalogue products.',
    };
  }
  const db = assertDbConfigured();

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(products)
      .where(eq(products.id, productId))
      .limit(1);
    if (!existing) {
      return { ok: false as const, statusCode: 404, error: 'Product not found.' };
    }

    // Write immutable deletion audit log BEFORE cascade delete (productId: null preserves row)
    await tx.insert(governanceAuditLog).values({
      entityType: 'PRODUCT',
      entityLabel: `${existing.name} (${existing.sku})`,
      productId: null,
      actorUserId: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'PRODUCT_DELETED',
      fromState: existing.workflowState,
      toState: null,
      reason,
      revisionSnapshot: {
        deletedProductId: existing.id,
        sku: existing.sku,
        slug: existing.slug,
        name: existing.name,
        priceGbp: existing.priceGbp !== null ? Number(existing.priceGbp) : null,
      },
    });

    await tx.delete(products).where(eq(products.id, productId));
    return { ok: true as const, statusCode: 200 };
  });
}

export async function archiveAdminProduct(
  productId: string,
  reason: string,
  actor: AdminActor
) {
  const db = assertDbConfigured();

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(products)
      .where(eq(products.id, productId))
      .limit(1);
    if (!existing) {
      return { ok: false as const, statusCode: 404, error: 'Product not found.' };
    }
    if (existing.workflowState === 'PUBLISHED') {
      return {
        ok: false as const,
        statusCode: 409,
        error: 'Published products must be suspended before archiving.',
      };
    }

    await tx
      .update(products)
      .set({ archived: true, seoNoIndex: true, updatedAt: new Date() })
      .where(eq(products.id, productId));

    await tx.insert(governanceAuditLog).values({
      entityType: 'PRODUCT',
      entityLabel: `${existing.name} (${existing.sku})`,
      productId,
      actorUserId: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'PRODUCT_ARCHIVED',
      fromState: existing.workflowState,
      toState: existing.workflowState,
      reason,
    });

    return { ok: true as const, statusCode: 200 };
  });
}

// --- 3. Category Management ---

export async function listAdminCategories() {
  const db = assertDbConfigured();

  const rows = await db
    .select({
      category: productCategories,
      productCount: sql<number>`count(${products.id})::int`,
    })
    .from(productCategories)
    .leftJoin(products, and(eq(products.categoryId, productCategories.id), eq(products.archived, false)))
    .groupBy(productCategories.id)
    .orderBy(asc(productCategories.sortOrder), asc(productCategories.name));

  return rows.map(({ category, productCount }) => ({
    id: category.id,
    slug: category.slug,
    name: category.name,
    description: category.description,
    sortOrder: category.sortOrder,
    active: category.active,
    productCount: Number(productCount ?? 0),
    createdAt: category.createdAt.toISOString(),
    updatedAt: category.updatedAt.toISOString(),
  }));
}

export async function createAdminCategory(
  input: { name: string; slug: string; description: string; sortOrder: number; active: boolean },
  actor: AdminActor
) {
  const db = assertDbConfigured();
  return db.transaction(async (tx) => {
    const dup = await tx
      .select({ id: productCategories.id })
      .from(productCategories)
      .where(or(eq(productCategories.slug, input.slug), eq(productCategories.name, input.name)))
      .limit(1);
    if (dup[0]) {
      return {
        ok: false as const,
        statusCode: 409,
        error: 'A category with that name or slug already exists.',
      };
    }

    const [created] = await tx.insert(productCategories).values(input).returning();
    await tx.insert(governanceAuditLog).values({
      entityType: 'CATEGORY',
      entityLabel: created.name,
      productId: null,
      actorUserId: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'CATEGORY_CREATED',
      fromState: null,
      toState: null,
      reason: `Created category "${created.name}" (${created.slug}).`,
    });

    return { ok: true as const, statusCode: 201, category: created };
  });
}

export async function updateAdminCategory(
  categoryId: string,
  input: { name: string; slug: string; description: string; sortOrder: number; active: boolean },
  actor: AdminActor
) {
  const db = assertDbConfigured();
  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(productCategories)
      .where(eq(productCategories.id, categoryId))
      .limit(1);
    if (!existing) {
      return { ok: false as const, statusCode: 404, error: 'Category not found.' };
    }

    const [updated] = await tx
      .update(productCategories)
      .set({ ...input, updatedAt: new Date() })
      .where(eq(productCategories.id, categoryId))
      .returning();

    await tx.insert(governanceAuditLog).values({
      entityType: 'CATEGORY',
      entityLabel: updated.name,
      productId: null,
      actorUserId: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'CATEGORY_UPDATED',
      fromState: null,
      toState: null,
      reason: `Updated category "${updated.name}" (active=${updated.active}).`,
    });

    return { ok: true as const, statusCode: 200, category: updated };
  });
}

export async function deleteOrReassignAdminCategory(
  categoryId: string,
  reassignToCategoryId: string | undefined,
  actor: AdminActor
) {
  const db = assertDbConfigured();
  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(productCategories)
      .where(eq(productCategories.id, categoryId))
      .limit(1);
    if (!existing) {
      return { ok: false as const, statusCode: 404, error: 'Category not found.' };
    }

    const [{ refCount }] = await tx
      .select({ refCount: sql<number>`count(*)::int` })
      .from(products)
      .where(eq(products.categoryId, categoryId));

    const assignedProducts = Number(refCount ?? 0);
    if (assignedProducts > 0) {
      if (!reassignToCategoryId || reassignToCategoryId === categoryId) {
        return {
          ok: false as const,
          statusCode: 409,
          error: `Category contains ${assignedProducts} product(s). Select a target category to reassign them before deleting.`,
        };
      }
      const [targetCat] = await tx
        .select()
        .from(productCategories)
        .where(eq(productCategories.id, reassignToCategoryId))
        .limit(1);
      if (!targetCat) {
        return { ok: false as const, statusCode: 400, error: 'Target reassignment category not found.' };
      }

      await tx
        .update(products)
        .set({ categoryId: reassignToCategoryId, updatedAt: new Date() })
        .where(eq(products.categoryId, categoryId));
    }

    await tx.delete(productCategories).where(eq(productCategories.id, categoryId));

    await tx.insert(governanceAuditLog).values({
      entityType: 'CATEGORY',
      entityLabel: existing.name,
      productId: null,
      actorUserId: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'CATEGORY_DELETED',
      fromState: null,
      toState: null,
      reason:
        assignedProducts > 0
          ? `Deleted category "${existing.name}" after reassigning ${assignedProducts} product(s).`
          : `Deleted empty category "${existing.name}".`,
    });

    return { ok: true as const, statusCode: 200, reassignedCount: assignedProducts };
  });
}

// --- 4. Inventory Management ---

export async function listAdminInventory(params: {
  q?: string;
  lowStockOnly?: boolean;
  page: number;
  limit: number;
}) {
  const db = assertDbConfigured();
  const offset = (params.page - 1) * params.limit;
  const conditions = [eq(products.archived, false)];

  if (params.lowStockOnly) {
    conditions.push(sql`${inventory.quantity} <= ${inventory.lowStockThreshold}`);
  }
  if (params.q && params.q.trim().length > 0) {
    const pattern = `%${params.q.trim()}%`;
    const expr = or(
      ilike(productVariants.sku, pattern),
      ilike(products.name, pattern),
      ilike(products.sku, pattern)
    );
    if (expr) conditions.push(expr);
  }

  const whereClause = and(...conditions);

  const [{ total }] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(inventory)
    .innerJoin(productVariants, eq(inventory.variantId, productVariants.id))
    .innerJoin(products, eq(inventory.productId, products.id))
    .where(whereClause);

  const [rows, adjustmentRows] = await Promise.all([
    db
      .select({
        inv: inventory,
        variant: productVariants,
        productName: products.name,
        productSlug: products.slug,
        productState: products.workflowState,
      })
      .from(inventory)
      .innerJoin(productVariants, eq(inventory.variantId, productVariants.id))
      .innerJoin(products, eq(inventory.productId, products.id))
      .where(whereClause)
      .orderBy(asc(inventory.quantity), asc(productVariants.sku))
      .limit(params.limit)
      .offset(offset),
    db
      .select()
      .from(inventoryAdjustments)
      .orderBy(desc(inventoryAdjustments.createdAt))
      .limit(25),
  ]);

  return {
    items: rows.map((r) => ({
      inventoryId: r.inv.id,
      productId: r.inv.productId,
      variantId: r.variant.id,
      productName: r.productName,
      productSlug: r.productSlug,
      productState: r.productState,
      sku: r.variant.sku,
      variantLabel: r.variant.label,
      quantity: r.inv.quantity,
      lowStockThreshold: r.inv.lowStockThreshold,
      trackInventory: r.inv.trackInventory,
      availability: r.inv.availability,
      isLowStock: r.inv.trackInventory && r.inv.quantity <= r.inv.lowStockThreshold,
      updatedAt: r.inv.updatedAt.toISOString(),
    })),
    adjustments: adjustmentRows.map((a) => ({
      id: a.id,
      sku: a.sku,
      previousQuantity: a.previousQuantity,
      quantityDelta: a.quantityDelta,
      newQuantity: a.newQuantity,
      reason: a.reason,
      actorEmail: a.actorEmail,
      createdAt: a.createdAt.toISOString(),
    })),
    total: Number(total ?? 0),
    page: params.page,
    limit: params.limit,
  };
}

export async function adjustVariantInventory(
  variantId: string,
  input: {
    quantityDelta: number;
    lowStockThreshold?: number;
    availability?: 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK' | 'DEMO_ONLY';
    reason: string;
  },
  actor: AdminActor
) {
  const db = assertDbConfigured();
  return db.transaction(async (tx) => {
    const rows = await tx
      .select({
        inv: inventory,
        variant: productVariants,
        productName: products.name,
      })
      .from(inventory)
      .innerJoin(productVariants, eq(inventory.variantId, productVariants.id))
      .innerJoin(products, eq(inventory.productId, products.id))
      .where(eq(inventory.variantId, variantId))
      .limit(1);

    const row = rows[0];
    if (!row) {
      return { ok: false as const, statusCode: 404, error: 'Inventory variant not found.' };
    }

    const prevQty = row.inv.quantity;
    const nextQty = prevQty + input.quantityDelta;
    if (nextQty < 0) {
      return {
        ok: false as const,
        statusCode: 400,
        error: `Adjustment would produce negative stock (${nextQty}). Current quantity is ${prevQty}.`,
      };
    }

    const nextThreshold = input.lowStockThreshold ?? row.inv.lowStockThreshold;
    const nextAvailability =
      input.availability ??
      (row.inv.availability === 'DEMO_ONLY'
        ? 'DEMO_ONLY'
        : nextQty === 0
          ? 'OUT_OF_STOCK'
          : nextQty <= nextThreshold
            ? 'LOW_STOCK'
            : 'IN_STOCK');

    const now = new Date();
    await tx
      .update(inventory)
      .set({
        quantity: nextQty,
        lowStockThreshold: nextThreshold,
        availability: nextAvailability,
        updatedAt: now,
      })
      .where(eq(inventory.id, row.inv.id));

    await tx
      .update(productVariants)
      .set({ availability: nextAvailability, updatedAt: now })
      .where(eq(productVariants.id, variantId));

    await tx.insert(inventoryAdjustments).values({
      inventoryId: row.inv.id,
      productId: row.inv.productId,
      variantId,
      sku: row.variant.sku,
      previousQuantity: prevQty,
      quantityDelta: input.quantityDelta,
      newQuantity: nextQty,
      reason: input.reason,
      actorUserId: actor.uid,
      actorEmail: actor.email,
    });

    await tx.insert(governanceAuditLog).values({
      entityType: 'INVENTORY',
      entityLabel: `${row.productName} (${row.variant.sku})`,
      productId: row.inv.productId,
      actorUserId: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'INVENTORY_ADJUSTED',
      fromState: null,
      toState: null,
      reason: `${input.reason} (${prevQty} -> ${nextQty})`,
      revisionSnapshot: {
        sku: row.variant.sku,
        previousQuantity: prevQty,
        quantityDelta: input.quantityDelta,
        newQuantity: nextQty,
      },
    });

    return {
      ok: true as const,
      statusCode: 200,
      newQuantity: nextQty,
      availability: nextAvailability,
    };
  });
}

// --- 5. Staging Import Management ---

export async function listAdminStaging(params: {
  q?: string;
  status?: string;
  page: number;
  limit: number;
}) {
  const db = assertDbConfigured();
  const offset = (params.page - 1) * params.limit;
  const conditions = [];

  if (params.status && params.status !== 'ALL') {
    conditions.push(eq(stagingImports.workflowState, params.status as GovernanceWorkflowState));
  }
  if (params.q && params.q.trim().length > 0) {
    const pattern = `%${params.q.trim()}%`;
    const expr = or(
      ilike(stagingImports.productName, pattern),
      ilike(stagingImports.proposedSku, pattern),
      ilike(stagingImports.supplierName, pattern)
    );
    if (expr) conditions.push(expr);
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const [{ total }] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(stagingImports)
    .where(whereClause);

  const rows = await db
    .select()
    .from(stagingImports)
    .where(whereClause)
    .orderBy(desc(stagingImports.importedAt))
    .limit(params.limit)
    .offset(offset);

  return {
    items: rows.map((r) => ({
      id: r.id,
      stagingCode: r.stagingCode,
      importBatchId: r.importBatchId,
      sourceReference: r.sourceReference,
      supplierName: r.supplierName,
      supportingDocumentation: r.supportingDocumentation,
      productName: r.productName,
      proposedSku: r.proposedSku,
      ingredientsAndComposition: r.ingredientsAndComposition,
      categoryName: r.categoryName,
      productDescription: r.productDescription,
      retailPriceGbp: Number(r.retailPriceGbp),
      workflowState: r.workflowState,
      publicationBlocked: r.publicationBlocked,
      complianceChecklistComplete: r.complianceChecklistComplete,
      holdingReason: r.holdingReason,
      importedAt: r.importedAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    })),
    total: Number(total ?? 0),
    page: params.page,
    limit: params.limit,
  };
}

export async function updateAdminStagingMetadata(
  stagingId: string,
  input: {
    productName: string;
    proposedSku: string;
    ingredientsAndComposition: string;
    categoryName: string;
    productDescription: string;
    retailPriceGbp: number;
    supplierName: string;
    sourceReference: string;
    supportingDocumentation: string;
  },
  actor: AdminActor
) {
  const db = assertDbConfigured();

  const flagged = containsIntakeBlocklistedTerms(
    `${input.productName} ${input.ingredientsAndComposition} ${input.productDescription}`
  );
  if (flagged) {
    return {
      ok: false as const,
      statusCode: 400,
      error: `Controlled-substance term "${flagged}" is prohibited.`,
    };
  }

  const [existing] = await db
    .select()
    .from(stagingImports)
    .where(eq(stagingImports.id, stagingId))
    .limit(1);
  if (!existing) {
    return { ok: false as const, statusCode: 404, error: 'Staged import record not found.' };
  }
  if (existing.workflowState === 'REJECTED') {
    return {
      ok: false as const,
      statusCode: 409,
      error: 'Rejected staging records cannot be edited.',
    };
  }

  await db
    .update(stagingImports)
    .set({
      productName: input.productName,
      proposedSku: input.proposedSku,
      ingredientsAndComposition: input.ingredientsAndComposition,
      categoryName: input.categoryName,
      productDescription: input.productDescription,
      retailPriceGbp: input.retailPriceGbp.toFixed(2),
      supplierName: input.supplierName,
      sourceReference: input.sourceReference || existing.sourceReference,
      supportingDocumentation: input.supportingDocumentation,
      publicationBlocked: true,
      updatedAt: new Date(),
    })
    .where(eq(stagingImports.id, stagingId));

  await db.insert(governanceAuditLog).values({
    entityType: 'STAGING',
    entityLabel: `${input.productName} (${input.proposedSku})`,
    productId: null,
    actorUserId: actor.uid,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: 'STAGING_METADATA_UPDATED',
    fromState: existing.workflowState,
    toState: existing.workflowState,
    reason: `Updated staging metadata and supplier references for ${existing.stagingCode}.`,
  });

  return { ok: true as const, statusCode: 200 };
}

export async function submitStagingForHumanReview(stagingId: string, actor: AdminActor) {
  const db = assertDbConfigured();

  return db.transaction(async (tx) => {
    const [staged] = await tx
      .select()
      .from(stagingImports)
      .where(eq(stagingImports.id, stagingId))
      .limit(1);
    if (!staged) {
      return { ok: false as const, statusCode: 404, error: 'Staged import record not found.' };
    }
    if (staged.workflowState === 'REJECTED') {
      return {
        ok: false as const,
        statusCode: 409,
        error: 'Rejected staging records cannot be submitted for review.',
      };
    }

    const flagged = containsIntakeBlocklistedTerms(
      `${staged.productName} ${staged.ingredientsAndComposition} ${staged.productDescription}`
    );
    if (flagged) {
      return {
        ok: false as const,
        statusCode: 400,
        error: `Controlled-substance term "${flagged}" detected.`,
      };
    }

    let [cat] = await tx
      .select()
      .from(productCategories)
      .where(eq(productCategories.name, staged.categoryName))
      .limit(1);
    if (!cat) {
      const catSlug = staged.categoryName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const [createdCat] = await tx
        .insert(productCategories)
        .values({ slug: catSlug, name: staged.categoryName, active: true })
        .onConflictDoNothing({ target: productCategories.slug })
        .returning();
      cat = createdCat;
      if (!cat) {
        [cat] = await tx
          .select()
          .from(productCategories)
          .where(eq(productCategories.slug, catSlug))
          .limit(1);
      }
    }

    // Create governed product in UNDER_REVIEW (never PUBLISHED) if SKU not yet created
    const [existingProduct] = await tx
      .select()
      .from(products)
      .where(eq(products.sku, staged.proposedSku))
      .limit(1);

    let productId: string;
    if (!existingProduct) {
      const baseSlug = staged.productName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      const uniqueSlug = `${baseSlug}-${staged.proposedSku.toLowerCase()}`.slice(0, 115);

      const [newProd] = await tx
        .insert(products)
        .values({
          categoryId: cat.id,
          slug: uniqueSlug,
          sku: staged.proposedSku,
          name: staged.productName,
          subtitle: `${staged.categoryName} · Submitted from staging ${staged.stagingCode}`,
          description: staged.productDescription,
          details: [staged.ingredientsAndComposition],
          materialsAndComposition: staged.ingredientsAndComposition,
          currency: 'GBP',
          priceGbp: staged.retailPriceGbp,
          seoTitle: `${staged.productName} | Shroom Bros UK`,
          seoDescription: staged.productDescription.slice(0, 160),
          seoNoIndex: true,
          workflowState: 'UNDER_REVIEW',
          archived: false,
          isDemo: staged.isDemo,
          featured: false,
        })
        .returning();

      productId = newProd.id;
      const [newVar] = await tx
        .insert(productVariants)
        .values({
          productId,
          sku: `${staged.proposedSku}-STD`,
          label: 'Standard',
          optionName: 'Edition',
          optionValue: 'Standard',
          priceGbp: staged.retailPriceGbp,
          availability: 'OUT_OF_STOCK',
        })
        .returning();

      await tx.insert(inventory).values({
        productId,
        variantId: newVar.id,
        quantity: 0,
        lowStockThreshold: 5,
        trackInventory: true,
        availability: 'OUT_OF_STOCK',
      });

      await tx.insert(governanceReviews).values({
        productId,
        workflowState: 'UNDER_REVIEW',
        legalEligibilityVerified: false,
        controlledSubstanceCleared: false,
        reviewNotes: `Submitted from staging ${staged.stagingCode} (${staged.supplierName || staged.sourceReference}).`,
      });
    } else {
      productId = existingProduct.id;
    }

    await tx
      .update(stagingImports)
      .set({
        workflowState: 'UNDER_REVIEW',
        publicationBlocked: true,
        complianceChecklistComplete: true,
        holdingReason: 'Submitted to human compliance reviewer queue.',
        updatedAt: new Date(),
      })
      .where(eq(stagingImports.id, stagingId));

    await tx.insert(governanceAuditLog).values({
      entityType: 'PRODUCT',
      entityLabel: `${staged.productName} (${staged.proposedSku})`,
      productId,
      actorUserId: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'SUBMITTED_TO_REVIEW',
      fromState: staged.workflowState,
      toState: 'UNDER_REVIEW',
      reason: `Submitted staged record ${staged.stagingCode} for human UK compliance review.`,
      revisionSnapshot: {
        stagingCode: staged.stagingCode,
        supplierName: staged.supplierName,
        sourceReference: staged.sourceReference,
        supportingDocumentation: staged.supportingDocumentation,
      },
    });

    return { ok: true as const, statusCode: 200, productId };
  });
}

export async function rejectAdminStaging(stagingId: string, reason: string, actor: AdminActor) {
  const db = assertDbConfigured();
  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(stagingImports)
      .where(eq(stagingImports.id, stagingId))
      .limit(1);
    if (!existing) {
      return { ok: false as const, statusCode: 404, error: 'Staged import record not found.' };
    }

    await tx
      .update(stagingImports)
      .set({
        workflowState: 'REJECTED',
        publicationBlocked: true,
        complianceChecklistComplete: false,
        holdingReason: reason,
        updatedAt: new Date(),
      })
      .where(eq(stagingImports.id, stagingId));

    await tx.insert(governanceAuditLog).values({
      entityType: 'STAGING',
      entityLabel: `${existing.productName} (${existing.proposedSku})`,
      productId: null,
      actorUserId: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'STAGING_REJECTED',
      fromState: existing.workflowState,
      toState: 'REJECTED',
      reason,
    });

    return { ok: true as const, statusCode: 200 };
  });
}

// --- 6. Compliance Review Workspace ---

export async function listAdminReviews(params: {
  q?: string;
  status?: string;
  page: number;
  limit: number;
}) {
  const db = assertDbConfigured();
  const offset = (params.page - 1) * params.limit;
  const conditions = [eq(products.archived, false)];

  if (params.status && params.status !== 'ALL') {
    conditions.push(eq(products.workflowState, params.status as GovernanceWorkflowState));
  }
  if (params.q && params.q.trim().length > 0) {
    const pattern = `%${params.q.trim()}%`;
    const expr = or(ilike(products.name, pattern), ilike(products.sku, pattern));
    if (expr) conditions.push(expr);
  }

  const whereClause = and(...conditions);
  const [{ total }] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(products)
    .where(whereClause);

  const rows = await db
    .select({
      product: products,
      categoryName: productCategories.name,
      review: governanceReviews,
    })
    .from(products)
    .innerJoin(productCategories, eq(products.categoryId, productCategories.id))
    .leftJoin(governanceReviews, eq(governanceReviews.productId, products.id))
    .where(whereClause)
    .orderBy(desc(products.updatedAt))
    .limit(params.limit)
    .offset(offset);

  if (rows.length === 0) {
    return { items: [], total: Number(total ?? 0), page: params.page, limit: params.limit };
  }

  const productIds = rows.map((r) => r.product.id);
  const skus = rows.map((r) => r.product.sku);

  const [auditRows, stagingRows] = await Promise.all([
    db
      .select()
      .from(governanceAuditLog)
      .where(inArray(governanceAuditLog.productId, productIds))
      .orderBy(desc(governanceAuditLog.createdAt)),
    db.select().from(stagingImports).where(inArray(stagingImports.proposedSku, skus)),
  ]);

  const stagingBySku = new Map(stagingRows.map((s) => [s.proposedSku, s]));

  const items = rows.map(({ product, categoryName, review }) => {
    const staged = stagingBySku.get(product.sku);
    const history = auditRows
      .filter((a) => a.productId === product.id)
      .slice(0, 8)
      .map((a) => ({
        id: a.id,
        action: a.action,
        fromState: a.fromState,
        toState: a.toState,
        actorEmail: a.actorEmail || a.actorUserId || 'system',
        actorRole: a.actorRole,
        reason: a.reason,
        createdAt: a.createdAt.toISOString(),
      }));

    return {
      productId: product.id,
      sku: product.sku,
      name: product.name,
      categoryName,
      description: product.description,
      materialsAndComposition: product.materialsAndComposition,
      priceGbp: product.priceGbp !== null ? Number(product.priceGbp) : null,
      enquiryOnly: product.enquiryOnly || product.priceGbp === null,
      workflowState: product.workflowState,
      legalEligibilityVerified: review?.legalEligibilityVerified ?? false,
      controlledSubstanceCleared: review?.controlledSubstanceCleared ?? false,
      reviewNotes: review?.reviewNotes ?? '',
      reviewedAt: review?.reviewedAt?.toISOString() ?? null,
      supplierName: staged?.supplierName || 'Direct Catalogue Entry',
      sourceReference: staged?.sourceReference || 'Direct Product Record',
      supportingDocumentation: staged?.supportingDocumentation || 'None recorded',
      history,
    };
  });

  return { items, total: Number(total ?? 0), page: params.page, limit: params.limit };
}

// --- 7. Audit History (Append-Only Read) ---

export async function listAdminAuditLog(params: {
  q?: string;
  actorRole?: string;
  entityType?: string;
  fromDate?: string;
  toDate?: string;
  page: number;
  limit: number;
}) {
  const db = assertDbConfigured();
  const offset = (params.page - 1) * params.limit;
  const conditions = [];

  if (params.actorRole && params.actorRole !== 'ALL') {
    conditions.push(eq(governanceAuditLog.actorRole, params.actorRole as UserRole));
  }
  if (params.entityType && params.entityType !== 'ALL') {
    conditions.push(eq(governanceAuditLog.entityType, params.entityType));
  }
  if (params.fromDate) {
    const start = new Date(params.fromDate);
    if (!Number.isNaN(start.getTime())) {
      conditions.push(gte(governanceAuditLog.createdAt, start));
    }
  }
  if (params.toDate) {
    const end = new Date(params.toDate);
    if (!Number.isNaN(end.getTime())) {
      end.setHours(23, 59, 59, 999);
      conditions.push(lte(governanceAuditLog.createdAt, end));
    }
  }
  if (params.q && params.q.trim().length > 0) {
    const pattern = `%${params.q.trim()}%`;
    const expr = or(
      ilike(governanceAuditLog.entityLabel, pattern),
      ilike(governanceAuditLog.actorEmail, pattern),
      ilike(governanceAuditLog.action, pattern),
      ilike(governanceAuditLog.reason, pattern)
    );
    if (expr) conditions.push(expr);
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [{ total }] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(governanceAuditLog)
    .where(whereClause);

  const rows = await db
    .select()
    .from(governanceAuditLog)
    .where(whereClause)
    .orderBy(desc(governanceAuditLog.createdAt))
    .limit(params.limit)
    .offset(offset);

  return {
    items: rows.map((row) => ({
      eventId: row.id,
      entityType: row.entityType,
      entityLabel: row.entityLabel || row.productId || 'System',
      productId: row.productId,
      actorUid: row.actorUserId ?? 'system',
      actorEmail: row.actorEmail || row.actorUserId || 'system',
      actorRole: row.actorRole,
      action: row.action,
      fromState: row.fromState,
      toState: row.toState,
      reason: row.reason,
      revisionSnapshot: row.revisionSnapshot,
      timestamp: row.createdAt.toISOString(),
    })),
    total: Number(total ?? 0),
    page: params.page,
    limit: params.limit,
  };
}

// --- 8. Staff Management (OWNER_ADMIN only) ---

export async function listAdminStaffDirectory() {
  const db = assertDbConfigured();

  const [userRows, activityCounts] = await Promise.all([
    db
      .select({
        userId: users.id,
        name: users.name,
        email: users.email,
        emailVerified: users.emailVerified,
        createdAt: users.createdAt,
        role: staffRoles.role,
        active: staffRoles.active,
        assignedAt: staffRoles.assignedAt,
        updatedAt: staffRoles.updatedAt,
      })
      .from(users)
      .leftJoin(staffRoles, eq(staffRoles.userId, users.id))
      .orderBy(asc(users.email)),
    db
      .select({
        actorUserId: governanceAuditLog.actorUserId,
        actionCount: sql<number>`count(*)::int`,
        lastActivityAt: sql<string>`max(${governanceAuditLog.createdAt})`,
      })
      .from(governanceAuditLog)
      .groupBy(governanceAuditLog.actorUserId),
  ]);

  const activityByUser = new Map(activityCounts.map((a) => [a.actorUserId, a]));

  return userRows.map((u) => {
    const act = activityByUser.get(u.userId);
    return {
      userId: u.userId,
      name: u.name,
      email: u.email,
      emailVerified: u.emailVerified,
      role: (u.role ?? 'CUSTOMER') as UserRole,
      active: u.role ? Boolean(u.active) : true,
      assignedAt: u.assignedAt?.toISOString() ?? null,
      createdAt: u.createdAt.toISOString(),
      actionCount: Number(act?.actionCount ?? 0),
      lastActivityAt: act?.lastActivityAt ?? null,
    };
  });
}

export async function provisionStaffAccountInDb(params: {
  name: string;
  email: string;
  role: UserRole;
  reason: string;
  actor: AdminActor;
}): Promise<{ ok: boolean; statusCode: number; error?: string; emailNotificationStatus?: string }> {
  const db = assertDbConfigured();
  const cleanEmail = params.email.trim().toLowerCase();
  const now = new Date();

  const txResult = await db.transaction(async (tx) => {
    const [existingUser] = await tx
      .select()
      .from(users)
      .where(eq(users.email, cleanEmail))
      .limit(1);

    let targetUserId: string;
    if (existingUser) {
      targetUserId = existingUser.id;
    } else {
      targetUserId = crypto.randomUUID();
      await tx.insert(users).values({
        id: targetUserId,
        name: params.name,
        email: cleanEmail,
        emailVerified: false,
      });
    }

    await tx
      .insert(staffRoles)
      .values({
        userId: targetUserId,
        role: params.role,
        assignedByUserId: params.actor.uid,
        active: true,
        assignedAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: staffRoles.userId,
        set: {
          role: params.role,
          assignedByUserId: params.actor.uid,
          active: true,
          updatedAt: now,
        },
      });

    await tx.insert(governanceAuditLog).values({
      entityType: 'STAFF',
      entityLabel: cleanEmail,
      productId: null,
      actorUserId: params.actor.uid,
      actorEmail: params.actor.email,
      actorRole: 'OWNER_ADMIN',
      action: 'STAFF_PROVISIONED',
      fromState: null,
      toState: null,
      reason: params.reason,
      revisionSnapshot: {
        targetUserId,
        targetEmail: cleanEmail,
        assignedRole: params.role,
      },
    });

    return { ok: true as const, targetUserId };
  });

  let emailNotificationStatus = 'SKIPPED_UNCONFIGURED';
  try {
    const emailOutcome = await sendAdminAccountNotification({
      eventKey: `provision:${txResult.targetUserId}:${now.toISOString()}`,
      targetEmail: cleanEmail,
      assignedRole: params.role,
      assignedByEmail: params.actor.email,
      timestamp: now.toISOString(),
    });
    emailNotificationStatus = emailOutcome.deliveryStatus;
  } catch {
    emailNotificationStatus = 'FAILED';
  }

  return { ok: true, statusCode: 201, emailNotificationStatus };
}

// --- 9. Email Outbox Monitoring ---

export async function listAdminEmailOutbox(params: {
  q?: string;
  status?: string;
  page: number;
  limit: number;
}) {
  const db = assertDbConfigured();
  const offset = (params.page - 1) * params.limit;
  const conditions = [];

  if (params.status && params.status !== 'ALL') {
    conditions.push(
      eq(
        emailOutbox.deliveryStatus,
        params.status as 'QUEUED' | 'SENT' | 'FAILED' | 'SKIPPED_UNCONFIGURED'
      )
    );
  }
  if (params.q && params.q.trim().length > 0) {
    const pattern = `%${params.q.trim()}%`;
    const expr = or(
      ilike(emailOutbox.recipient, pattern),
      ilike(emailOutbox.subject, pattern),
      ilike(emailOutbox.templateId, pattern)
    );
    if (expr) conditions.push(expr);
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const [{ total }] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(emailOutbox)
    .where(whereClause);

  const rows = await db
    .select({
      id: emailOutbox.id,
      eventId: emailOutbox.eventId,
      recipient: emailOutbox.recipient,
      sender: emailOutbox.sender,
      subject: emailOutbox.subject,
      templateId: emailOutbox.templateId,
      deliveryStatus: emailOutbox.deliveryStatus,
      resendMessageId: emailOutbox.resendMessageId,
      retryCount: emailOutbox.retryCount,
      failureReason: emailOutbox.failureReason,
      createdAt: emailOutbox.createdAt,
      lastAttemptAt: emailOutbox.lastAttemptAt,
    })
    .from(emailOutbox)
    .where(whereClause)
    .orderBy(desc(emailOutbox.createdAt))
    .limit(params.limit)
    .offset(offset);

  return {
    items: rows.map((r) => ({
      id: r.id,
      eventId: r.eventId,
      recipient: r.recipient,
      sender: r.sender,
      subject: r.subject,
      templateId: r.templateId,
      deliveryStatus: r.deliveryStatus,
      resendMessageId: r.resendMessageId,
      retryCount: r.retryCount,
      failureReason: r.failureReason,
      createdAt: r.createdAt.toISOString(),
      lastAttemptAt: r.lastAttemptAt?.toISOString() ?? null,
    })),
    total: Number(total ?? 0),
    page: params.page,
    limit: params.limit,
  };
}
