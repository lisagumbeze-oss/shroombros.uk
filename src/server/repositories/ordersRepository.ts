import crypto from 'crypto';
import { and, desc, eq, ilike, or, sql } from 'drizzle-orm';
import { getDb, isDatabaseConfigured } from '../../db/client.ts';
import { governanceAuditLog, orders, type OrderLineItem } from '../../db/schema.ts';
import { sendOrderStatusUpdateEmail } from '../email/emailService.ts';
import type { AdminActor } from './adminRepository.ts';

export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'PAID'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED';

export const VALID_ORDER_STATUSES: ReadonlySet<OrderStatus> = new Set<OrderStatus>([
  'PENDING_PAYMENT',
  'PAID',
  'PROCESSING',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
]);

export interface OrderRecordDto {
  id: string;
  orderReference: string;
  status: OrderStatus;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  country: string;
  addressLine1: string;
  city: string;
  postcode: string;
  shippingMethod: 'uk' | 'europe' | 'international';
  shippingLabel: string;
  paymentMethod: 'bank_transfer' | 'crypto';
  subtotalGbp: number;
  shippingGbp: number;
  totalGbp: number;
  items: OrderLineItem[];
  trackingNumber: string;
  customerNotes: string;
  adminNotes: string;
  createdAt: string;
  updatedAt: string;
}

function assertDb() {
  const db = getDb();
  if (!db || !isDatabaseConfigured()) {
    throw new Error('DATABASE_NOT_CONFIGURED');
  }
  return db;
}

function toDto(row: typeof orders.$inferSelect): OrderRecordDto {
  const rawMethod = row.shippingMethod;
  const shippingMethod: 'uk' | 'europe' | 'international' =
    rawMethod === 'europe' || rawMethod === 'international' ? rawMethod : 'uk';
  const paymentMethod: 'bank_transfer' | 'crypto' =
    row.paymentMethod === 'crypto' ? 'crypto' : 'bank_transfer';
  const status: OrderStatus = VALID_ORDER_STATUSES.has(row.status as OrderStatus)
    ? (row.status as OrderStatus)
    : 'PENDING_PAYMENT';

  return {
    id: row.id,
    orderReference: row.orderReference,
    status,
    customerName: row.customerName,
    customerEmail: row.customerEmail,
    customerPhone: row.customerPhone ?? '',
    country: row.country,
    addressLine1: row.addressLine1,
    city: row.city,
    postcode: row.postcode,
    shippingMethod,
    shippingLabel: row.shippingLabel,
    paymentMethod,
    subtotalGbp: Number(row.subtotalGbp),
    shippingGbp: Number(row.shippingGbp),
    totalGbp: Number(row.totalGbp),
    items: Array.isArray(row.items) ? row.items : [],
    trackingNumber: row.trackingNumber,
    customerNotes: row.customerNotes,
    adminNotes: row.adminNotes,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function createOrder(input: {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  country: string;
  addressLine1: string;
  city: string;
  postcode: string;
  shippingMethod: 'uk' | 'europe' | 'international';
  shippingLabel: string;
  paymentMethod: 'bank_transfer' | 'crypto';
  subtotalGbp: number;
  shippingGbp: number;
  totalGbp: number;
  items: OrderLineItem[];
  customerNotes: string;
  excludeFromSocialProof?: boolean;
}): Promise<OrderRecordDto> {
  const db = assertDb();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  const orderReference = `SB-UK-${suffix}`;

  const [created] = await db
    .insert(orders)
    .values({
      orderReference,
      status: 'PENDING_PAYMENT',
      customerName: input.customerName,
      customerEmail: input.customerEmail,
      customerPhone: input.customerPhone,
      country: input.country,
      addressLine1: input.addressLine1,
      city: input.city,
      postcode: input.postcode,
      shippingMethod: input.shippingMethod,
      shippingLabel: input.shippingLabel,
      paymentMethod: input.paymentMethod,
      subtotalGbp: input.subtotalGbp.toFixed(2),
      shippingGbp: input.shippingGbp.toFixed(2),
      totalGbp: input.totalGbp.toFixed(2),
      items: input.items,
      trackingNumber: '',
      customerNotes: input.customerNotes,
      adminNotes: '',
      excludeFromSocialProof: Boolean(input.excludeFromSocialProof),
    })
    .returning();

  return toDto(created);
}

export async function listAdminOrders(params: {
  q?: string;
  status?: string;
  page: number;
  limit: number;
}) {
  const db = assertDb();
  const offset = (params.page - 1) * params.limit;
  const conditions = [];

  if (params.status && params.status !== 'ALL') {
    conditions.push(eq(orders.status, params.status));
  }
  if (params.q && params.q.trim().length > 0) {
    const pattern = `%${params.q.trim()}%`;
    conditions.push(
      or(
        ilike(orders.orderReference, pattern),
        ilike(orders.customerName, pattern),
        ilike(orders.customerEmail, pattern),
        ilike(orders.customerPhone, pattern),
        ilike(orders.postcode, pattern),
        ilike(orders.trackingNumber, pattern)
      )
    );
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [rows, countRows, summaryRows] = await Promise.all([
    db
      .select()
      .from(orders)
      .where(whereClause)
      .orderBy(desc(orders.createdAt))
      .limit(params.limit)
      .offset(offset),
    db
      .select({ total: sql<number>`count(*)::int` })
      .from(orders)
      .where(whereClause),
    db
      .select({
        totalOrders: sql<number>`count(*)::int`,
        pendingPayment: sql<number>`count(*) filter (where ${orders.status} = 'PENDING_PAYMENT')::int`,
        processing: sql<number>`count(*) filter (where ${orders.status} in ('PAID', 'PROCESSING'))::int`,
        fulfilled: sql<number>`count(*) filter (where ${orders.status} in ('SHIPPED', 'DELIVERED'))::int`,
        cancelled: sql<number>`count(*) filter (where ${orders.status} = 'CANCELLED')::int`,
        totalRevenueGbp: sql<number>`coalesce(sum(${orders.totalGbp}) filter (where ${orders.status} <> 'CANCELLED'), 0)::float8`,
      })
      .from(orders),
  ]);

  const summary = summaryRows[0];
  return {
    items: rows.map(toDto),
    total: Number(countRows[0]?.total ?? 0),
    page: params.page,
    limit: params.limit,
    summary: {
      totalOrders: Number(summary?.totalOrders ?? 0),
      pendingPayment: Number(summary?.pendingPayment ?? 0),
      processing: Number(summary?.processing ?? 0),
      fulfilled: Number(summary?.fulfilled ?? 0),
      cancelled: Number(summary?.cancelled ?? 0),
      totalRevenueGbp: Math.round((Number(summary?.totalRevenueGbp ?? 0) + Number.EPSILON) * 100) / 100,
    },
  };
}

export async function updateAdminOrder(
  id: string,
  patch: Partial<{
    status: OrderStatus;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    country: string;
    addressLine1: string;
    city: string;
    postcode: string;
    shippingMethod: 'uk' | 'europe' | 'international';
    shippingGbp: number;
    paymentMethod: 'bank_transfer' | 'crypto';
    trackingNumber: string;
    customerNotes: string;
    adminNotes: string;
  }>,
  actor: AdminActor,
  options?: { suppressStatusEmail?: boolean }
): Promise<{ order: OrderRecordDto; statusEmailStatus: string | null } | null> {
  const db = assertDb();
  const [existing] = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
  if (!existing) return null;

  const previousStatus: OrderStatus = VALID_ORDER_STATUSES.has(existing.status as OrderStatus)
    ? (existing.status as OrderStatus)
    : 'PENDING_PAYMENT';

  const nextShippingMethod = patch.shippingMethod ?? (existing.shippingMethod as 'uk' | 'europe' | 'international');
  const nextShippingLabel =
    nextShippingMethod === 'europe'
      ? 'European Shipping'
      : nextShippingMethod === 'international'
        ? 'International Shipping'
        : 'UK Shipping';

  const subtotal = Number(existing.subtotalGbp);
  const nextShippingGbp =
    typeof patch.shippingGbp === 'number' && Number.isFinite(patch.shippingGbp) && patch.shippingGbp >= 0
      ? patch.shippingGbp
      : Number(existing.shippingGbp);
  const nextTotalGbp = Math.round((subtotal + nextShippingGbp) * 100) / 100;

  const [updated] = await db
    .update(orders)
    .set({
      status: patch.status ?? existing.status,
      customerName: patch.customerName !== undefined ? patch.customerName : existing.customerName,
      customerEmail: patch.customerEmail !== undefined ? patch.customerEmail : existing.customerEmail,
      customerPhone: patch.customerPhone !== undefined ? patch.customerPhone : existing.customerPhone,
      country: patch.country !== undefined ? patch.country : existing.country,
      addressLine1: patch.addressLine1 !== undefined ? patch.addressLine1 : existing.addressLine1,
      city: patch.city !== undefined ? patch.city : existing.city,
      postcode: patch.postcode !== undefined ? patch.postcode : existing.postcode,
      shippingMethod: nextShippingMethod,
      shippingLabel: nextShippingLabel,
      shippingGbp: nextShippingGbp.toFixed(2),
      totalGbp: nextTotalGbp.toFixed(2),
      paymentMethod: patch.paymentMethod ?? existing.paymentMethod,
      trackingNumber: patch.trackingNumber !== undefined ? patch.trackingNumber : existing.trackingNumber,
      customerNotes: patch.customerNotes !== undefined ? patch.customerNotes : existing.customerNotes,
      adminNotes: patch.adminNotes !== undefined ? patch.adminNotes : existing.adminNotes,
      updatedAt: new Date(),
    })
    .where(eq(orders.id, id))
    .returning();

  await db.insert(governanceAuditLog).values({
    entityType: 'ORDER',
    entityLabel: updated.orderReference,
    actorUserId: actor.uid,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: 'ORDER_UPDATED',
    reason: `Order ${updated.orderReference} updated (${existing.status} -> ${updated.status})${
      updated.trackingNumber ? ` · Tracking: ${updated.trackingNumber}` : ''
    }`,
  });

  const dto = toDto(updated);
  let statusEmailStatus: string | null = null;
  if (dto.status !== previousStatus && !options?.suppressStatusEmail) {
    try {
      const dispatch = await sendOrderStatusUpdateEmail({
        orderReference: dto.orderReference,
        customerName: dto.customerName,
        customerEmail: dto.customerEmail,
        previousStatus,
        newStatus: dto.status,
        shippingLabel: dto.shippingLabel,
        trackingNumber: dto.trackingNumber,
        addressSummary: `${dto.addressLine1}, ${dto.city}, ${dto.postcode}, ${dto.country}`,
        totalGbp: dto.totalGbp,
      });
      statusEmailStatus = dispatch.deliveryStatus;
    } catch {
      statusEmailStatus = 'FAILED';
    }
  }

  return { order: dto, statusEmailStatus };
}

export async function deleteAdminOrder(id: string, actor: AdminActor): Promise<boolean> {
  const db = assertDb();
  const [deleted] = await db.delete(orders).where(eq(orders.id, id)).returning();
  if (!deleted) return false;

  await db.insert(governanceAuditLog).values({
    entityType: 'ORDER',
    entityLabel: deleted.orderReference,
    actorUserId: actor.uid,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: 'ORDER_DELETED',
    reason: `Order ${deleted.orderReference} (${deleted.customerEmail}) deleted by ${actor.email}.`,
  });

  return true;
}

export async function findOrderForTracking(
  orderReference: string,
  email: string
): Promise<OrderRecordDto | null> {
  const db = assertDb();
  const cleanRef = orderReference.trim().toUpperCase();
  const cleanEmail = email.trim().toLowerCase();
  const [row] = await db
    .select()
    .from(orders)
    .where(
      and(
        sql`upper(${orders.orderReference}) = ${cleanRef}`,
        sql`lower(${orders.customerEmail}) = ${cleanEmail}`
      )
    )
    .limit(1);

  return row ? toDto(row) : null;
}
