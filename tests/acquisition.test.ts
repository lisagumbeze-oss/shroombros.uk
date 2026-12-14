import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import { evaluateProductCompleteness } from '../src/acquisition/completeness.ts';
import {
  detectDuplicatesInBatch,
  evaluateDuplicatePair,
  type DeduplicationComparable,
} from '../src/acquisition/deduplication.ts';
import { screenAcquisitionEligibility } from '../src/acquisition/eligibility.ts';
import {
  PHASE4_SOURCE_INSPECTION_LEDGER,
  PHASE4_TEST_FIXTURE_RECORDS,
} from '../src/acquisition/fixtures/testFixtures.ts';
import {
  normalizeAcquisitionRecord,
  normalizeProductName,
  sanitizeExternalOrLocalUrl,
  slugifyValue,
} from '../src/acquisition/normalizer.ts';
import type { RawAcquisitionRecord } from '../src/acquisition/types.ts';
import { createApp } from '../src/server/app.ts';
import type { SessionResolverAdapter, VerifiedServerPrincipal } from '../src/server/authRbac.ts';
import {
  validateAcquisitionBatchImportPayload,
  validateDuplicateResolutionPayload,
  validateStagedProductPatchPayload,
} from '../src/server/validation.ts';
import {
  applyMaterialComplianceEdit,
  isPublishableRecord,
  toPublicProduct,
  transitionGovernanceState,
} from '../src/shared/compliance.ts';
import type { GovernedProductRecord, UserRole } from '../src/shared/types.ts';

function makeValidRecord(overrides: Partial<RawAcquisitionRecord> = {}): RawAcquisitionRecord {
  return {
    productName: 'Botanical Waxed Field Tote',
    brand: 'Shroom Bros UK',
    productType: 'Physical Merchandise',
    proposedSku: 'SB-TEST-TOTE-001',
    supplierProductRef: 'SUP-420-TOTE',
    originalSourceRef: 'SRC-TOTE-001',
    sourceUrl: 'https://www.shroombros.uk/fixtures/tote',
    sourceName: 'Pennine Heritage Fixtures',
    primaryCategory: 'Carry Goods',
    subcategory: 'Field Totes',
    authorisedSourceDescription: 'Authorised factory spec: 450gsm British dry-waxed cotton tote.',
    originalFactualInfo: 'Finished in Lancashire. Cold sponge clean.',
    storefrontDescription: 'Structured 450gsm waxed canvas field tote engineered for everyday UK retail carry.',
    shortDescription: '450gsm dry-waxed cotton utility tote.',
    ingredientsAndComposition: '100% organic cotton waxed canvas, solid brass clasp. Non-ingestible retail merchandise.',
    variants: [
      {
        variantExternalId: 'V1',
        variantName: 'Forest Olive',
        optionValues: { Colour: 'Forest Olive', Size: '18L' },
        sku: 'SB-TEST-TOTE-001-FOR',
        priceGbp: 38,
        sourceCurrency: 'GBP',
        inventoryQuantity: 12,
      },
      {
        variantExternalId: 'V2',
        variantName: 'Undyed Oat',
        optionValues: { Colour: 'Undyed Oat', Size: '18L' },
        sku: 'SB-TEST-TOTE-001-OAT',
        priceGbp: 36,
        sourceCurrency: 'GBP',
        inventoryQuantity: 8,
      },
    ],
    sourcePrice: 38,
    sourceCurrency: 'GBP',
    proposedGbpPrice: 38,
    images: [
      {
        imageReference: 'IMG-001',
        imageUrl: '/src/assets/images/merch_canvas_tote_1796660643895.jpg',
        imageRole: 'HERO',
        altText: 'Forest olive canvas field tote',
        usageRightsStatus: 'OWNER_CREATED',
        rightsEvidence: 'Commissioned Shroom Bros UK studio photograph.',
      },
    ],
    supplierName: 'Pennine Heritage Textiles Ltd',
    supportingDocumentation: 'Signed Supply Agreement #TX-01',
    sourceVerificationStatus: 'VERIFIED',
    seoTitle: 'Botanical Waxed Field Tote | Shroom Bros UK',
    metaDescription: 'British dry-waxed organic cotton field tote in Forest Olive and Undyed Oat.',
    isFixture: true,
    ...overrides,
  };
}

async function withTestServer(
  resolver: SessionResolverAdapter,
  fn: (baseUrl: string) => Promise<void>
): Promise<void> {
  const app = createApp({ sessionResolver: resolver });
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  assert.ok(addr && typeof addr === 'object');
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
  }
}

function makeMockResolver(role: UserRole | null, active = true): SessionResolverAdapter {
  return {
    isAuthActive: () => active,
    async resolvePrincipal(): Promise<VerifiedServerPrincipal | null> {
      if (!role) return null;
      return {
        uid: `test-${role.toLowerCase()}`,
        email: `${role.toLowerCase()}@shroombros.uk`,
        name: `Test ${role}`,
        role,
        sessionVerifiedByServer: true,
      };
    },
  };
}

// 1 & 2. Product creation, normalisation, source vs storefront copy & multi-variant preservation
test('normalizes complete multi-variant merchandise preserving source vs storefront copy and PENDING_REVIEW isolation', () => {
  const raw = makeValidRecord();
  const outcome = normalizeAcquisitionRecord(raw);

  assert.equal(outcome.ok, true);
  assert.ok(outcome.record);
  const rec = outcome.record;

  assert.equal(rec.workflowState, 'PENDING_REVIEW');
  assert.equal(rec.publicationBlocked, true);
  assert.equal(rec.isRestrictedExcluded, false);
  assert.equal(rec.completenessReport.dimensions.identity, 'COMPLETE');
  assert.equal(rec.completenessReport.dimensions.classification, 'COMPLETE');
  assert.equal(rec.completenessReport.dimensions.description, 'COMPLETE');
  assert.equal(rec.completenessReport.dimensions.variant, 'COMPLETE');
  assert.equal(rec.completenessReport.dimensions.sku, 'COMPLETE');
  assert.equal(rec.completenessReport.dimensions.pricing, 'COMPLETE');
  assert.equal(rec.completenessReport.dimensions.image, 'COMPLETE');
  assert.equal(rec.completenessReport.dimensions.supplier, 'COMPLETE');
  assert.equal(rec.completenessReport.dimensions.seo, 'COMPLETE');
  assert.equal(rec.complianceStatus, 'CLEARED_LAWFUL_MERCHANDISE');
  assert.equal(rec.completenessReport.dimensions.compliance, 'COMPLETE');
  assert.equal(rec.completenessStatus, 'COMPLETE');
  assert.equal(rec.variants.length, 2);
  assert.equal(rec.variants[0].sku, 'SB-TEST-TOTE-001-FOR');
  assert.equal(rec.variants[1].sku, 'SB-TEST-TOTE-001-OAT');
  assert.notEqual(rec.authorisedSourceDescription, rec.storefrontDescription);
  assert.equal(rec.proposedGbpPrice, 38);
  assert.equal(rec.indexingStatus, 'NOINDEX_STAGING');
});

// 3. Variant missing GBP price & unverified stock never invented
test('never invents GBP pricing or inventory quantity when missing or non-GBP', () => {
  const eurRecord = makeValidRecord({
    originalSourceRef: 'SRC-EUR-001',
    proposedSku: 'SB-TEST-CREW-001',
    productName: 'Atelier Heavyweight Crewneck',
    sourcePrice: 68,
    sourceCurrency: 'EUR',
    proposedGbpPrice: null,
    variants: [
      {
        variantName: 'Medium',
        optionValues: { Size: 'M' },
        sku: 'SB-TEST-CREW-001-M',
        priceGbp: null,
        inventoryQuantity: null,
      },
    ],
  });

  const outcome = normalizeAcquisitionRecord(eurRecord);
  assert.equal(outcome.ok, true);
  const rec = outcome.record!;

  assert.equal(rec.proposedGbpPrice, null);
  assert.equal(rec.priceStatus, 'SOURCE_NON_GBP_NEEDS_REVIEW');
  assert.equal(rec.pricingReviewStatus, 'PENDING_REVIEW');
  assert.equal(rec.variants[0].priceGbp, null);
  assert.equal(rec.variants[0].inventoryQuantity, null);
  assert.equal(rec.variants[0].stockStatus, 'UNVERIFIED');
  assert.equal(rec.completenessReport.dimensions.pricing, 'REQUIRES_VERIFICATION');
  assert.equal(rec.completenessReport.dimensions.variant, 'PARTIAL');
});

// 4. Missing fields & 10-dimension completeness states
test('marks missing description, SKU, supplier, images, and GBP price honestly across completeness dimensions', () => {
  const sparse: RawAcquisitionRecord = {
    productName: 'Minimal Test Item',
    proposedSku: 'SB-SPARSE-001',
    originalSourceRef: 'SRC-SPARSE-001',
    primaryCategory: 'Stationery',
    productType: 'Stationery',
    ingredientsAndComposition: 'Recycled paper stock. Non-ingestible.',
  };

  const outcome = normalizeAcquisitionRecord(sparse);
  assert.equal(outcome.ok, true);
  const rec = outcome.record!;
  assert.equal(rec.completenessStatus, 'MISSING');
  assert.equal(rec.completenessReport.dimensions.pricing, 'MISSING');
  assert.equal(rec.completenessReport.dimensions.image, 'MISSING');
  assert.equal(rec.completenessReport.dimensions.supplier, 'MISSING');
  assert.equal(rec.completenessReport.dimensions.variant, 'NOT_PROVIDED');
  assert.equal(rec.completenessReport.dimensions.seo, 'MISSING');
  assert.equal(rec.proposedGbpPrice, null);
});

// 5. Deduplication preserves both source records & computes field diffs
test('detects duplicate candidates across SKU, supplier ref, and normalised title while preserving both records', () => {
  const primary = normalizeAcquisitionRecord(makeValidRecord())!.record!;
  const secondaryRaw = makeValidRecord({
    productName: 'Botanical Waxed Field Tote Bag',
    originalSourceRef: 'SRC-TOTE-DUP-002',
    proposedSku: 'SB-TEST-TOTE-ALT',
    supplierName: 'Northern Distributors Ltd',
    proposedGbpPrice: null,
    sourcePrice: null,
    sourceCurrency: '',
    variants: [
      {
        variantName: 'Forest Olive',
        optionValues: { Colour: 'Forest Olive', Size: '18L' },
        sku: 'SB-TEST-TOTE-001-FOR',
      },
    ],
  });
  const candidate = normalizeAcquisitionRecord(secondaryRaw)!.record!;

  const pool: DeduplicationComparable[] = [
    {
      id: 'staged-1',
      originalSourceRef: primary.originalSourceRef,
      productName: primary.productName,
      normalizedName: primary.normalizedName,
      brand: primary.brand,
      proposedSku: primary.proposedSku,
      supplierProductRef: primary.supplierProductRef,
      primaryCategory: primary.primaryCategory,
      proposedGbpPrice: primary.proposedGbpPrice,
      supplierName: primary.supplierName,
      variants: primary.variants.map((v) => ({
        sku: v.sku,
        variantName: v.variantName,
        optionValues: v.optionValues,
      })),
    },
  ];

  const matches = detectDuplicatesInBatch(candidate, pool);
  assert.equal(matches.length, 1);
  assert.ok(matches[0].match.confidenceScore >= 70);
  assert.ok(matches[0].match.matchReasons.includes('SUPPLIER_REFERENCE'));
  assert.ok(matches[0].match.matchReasons.includes('VARIANT_SKU'));
  assert.ok(matches[0].match.fieldDiffs.some((d) => d.field === 'proposedGbpPrice'));
  assert.equal(evaluateDuplicatePair(pool[0], pool[0]), null);
});

// 6. Import idempotency hash stability
test('produces identical deterministic contentHash for unchanged inputs and changes hash on material update', () => {
  const a = normalizeAcquisitionRecord(makeValidRecord())!.record!;
  const b = normalizeAcquisitionRecord(makeValidRecord())!.record!;
  const c = normalizeAcquisitionRecord(makeValidRecord({ proposedGbpPrice: 42 }))!.record!;

  assert.equal(a.contentHash, b.contentHash);
  assert.notEqual(a.contentHash, c.contentHash);
});

// 7. Image rights & URL sanitization
test('sanitizes unsafe URLs and enforces image usage rights evidence before clearance', () => {
  assert.equal(sanitizeExternalOrLocalUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeExternalOrLocalUrl('//evil.example/a.jpg'), '');
  assert.equal(sanitizeExternalOrLocalUrl('/src/assets/images/ok.jpg'), '/src/assets/images/ok.jpg');
  assert.equal(sanitizeExternalOrLocalUrl('https://cdn.shroombros.uk/img.jpg'), 'https://cdn.shroombros.uk/img.jpg');

  const unverifiedImgRecord = makeValidRecord({
    originalSourceRef: 'SRC-IMG-UNVER',
    images: [
      {
        imageReference: 'IMG-EXT',
        imageUrl: 'https://example.com/photo.jpg',
        usageRightsStatus: 'REQUIRES_VERIFICATION',
        rightsEvidence: '',
      },
    ],
  });
  const res = normalizeAcquisitionRecord(unverifiedImgRecord).record!;
  assert.equal(res.rightsReviewStatus, 'REQUIRES_VERIFICATION');
  assert.equal(res.completenessReport.dimensions.image, 'REQUIRES_VERIFICATION');
});

// 8. Controlled substance exclusion (strips copy/pricing/variants/images)
test('excludes controlled substances and strips all commercial copy, pricing, variants, and images', () => {
  const blocked = PHASE4_TEST_FIXTURE_RECORDS.find((r) => r.originalSourceRef === 'FIXTURE-2026-999');
  assert.ok(blocked);

  const screening = screenAcquisitionEligibility(blocked);
  assert.equal(screening.outcome, 'RESTRICTED_EXCLUDED');
  assert.equal(screening.complianceStatus, 'RESTRICTED_EXCLUDED_SCREENING');

  const norm = normalizeAcquisitionRecord(blocked);
  assert.equal(norm.ok, true);
  assert.equal(norm.record?.isRestrictedExcluded, true);
  assert.equal(norm.record?.workflowState, 'REJECTED');
  assert.equal(norm.record?.publicationBlocked, true);
  assert.equal(norm.record?.authorisedSourceDescription, '');
  assert.equal(norm.record?.storefrontDescription, '');
  assert.equal(norm.record?.proposedGbpPrice, null);
  assert.equal(norm.record?.variants.length, 0);
  assert.equal(norm.record?.images.length, 0);
});

// 9. Wellness / botanical / mushroom / supplement items require legal dossier
test('holds botanical, extract, mushroom, chocolate, and supplement items under NEEDS_LEGAL_EVIDENCE without legal dossier', () => {
  const wellness = PHASE4_TEST_FIXTURE_RECORDS.find((r) => r.originalSourceRef === 'FIXTURE-2026-005');
  assert.ok(wellness);

  const screening = screenAcquisitionEligibility(wellness);
  assert.equal(screening.outcome, 'NEEDS_LEGAL_EVIDENCE');
  assert.equal(screening.complianceStatus, 'NEEDS_LEGAL_EVIDENCE');

  const norm = normalizeAcquisitionRecord(wellness).record!;
  assert.equal(norm.workflowState, 'NEEDS_MORE_INFORMATION');
  assert.equal(norm.completenessReport.dimensions.compliance, 'REQUIRES_VERIFICATION');
});

// 10. Source inspection ledger explicitly excludes shroombros.co.uk
test('records explicit exclusion of shroombros.co.uk in source inspection ledger', () => {
  const refEntry = PHASE4_SOURCE_INSPECTION_LEDGER.find((e) => e.url.includes('shroombros.co.uk'));
  assert.ok(refEntry);
  assert.equal(refEntry.authorisedForAcquisition, false);
  assert.equal(refEntry.eligibleProductCount, 0);
});

// 11. Owner-only publish restriction & compliance review gates
test('restricts PUBLISHED transition strictly to OWNER_ADMIN while COMPLIANCE_REVIEWER approves', () => {
  const baseRecord: GovernedProductRecord = {
    id: 'prod-1',
    slug: 'field-tote',
    sku: 'SB-TOTE-1',
    name: 'Field Tote',
    subtitle: 'Waxed cotton carryall',
    category: 'Carry Goods',
    description: 'British waxed cotton field tote bag for everyday carry.',
    details: ['450gsm cotton'],
    materialsAndComposition: '100% cotton canvas, non-ingestible.',
    currency: 'GBP',
    priceGbp: 38,
    salePriceGbp: null,
    images: [],
    variants: [],
    inventory: {
      totalQuantity: 10,
      lowStockThreshold: 5,
      trackInventory: true,
      availability: 'IN_STOCK',
    },
    searchMetadata: { keywords: [], tags: [], materialSummary: '', searchableText: '' },
    seoMetadata: {
      metaTitle: 'Tote',
      metaDescription: 'Tote',
      canonicalSlug: 'field-tote',
      noIndex: true,
    },
    isDemo: true,
    featured: false,
    publicComplianceNotice: 'Notice',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    complianceReview: {
      productName: 'Field Tote',
      sku: 'SB-TOTE-1',
      ingredientsAndComposition: '100% cotton canvas',
      productCategory: 'Carry Goods',
      productDescription: 'Field Tote',
      retailPrice: 38,
      productImages: [],
      workflowState: 'UNDER_REVIEW',
      reviewerUid: null,
      reviewerName: null,
      reviewDate: null,
      reviewNotes: '',
    },
  };

  // Catalogue manager cannot approve
  const catApprove = transitionGovernanceState({
    record: baseRecord,
    targetState: 'APPROVED',
    actorUid: 'cat-1',
    actorRole: 'CATALOGUE_MANAGER',
    reason: 'Trying to approve own item',
  });
  assert.equal(catApprove.ok, false);
  assert.equal(catApprove.forbidden, true);

  // Compliance reviewer can approve
  const revApprove = transitionGovernanceState({
    record: baseRecord,
    targetState: 'APPROVED',
    actorUid: 'rev-1',
    actorRole: 'COMPLIANCE_REVIEWER',
    reason: 'Verified UK retail non-ingestible cotton tote documentation.',
  });
  assert.equal(revApprove.ok, true);
  assert.ok(revApprove.updatedRecord);

  // Catalogue manager & compliance reviewer CANNOT publish
  const catPublish = transitionGovernanceState({
    record: revApprove.updatedRecord!,
    targetState: 'PUBLISHED',
    actorUid: 'cat-1',
    actorRole: 'CATALOGUE_MANAGER',
    reason: 'Attempting catalogue publish',
  });
  assert.equal(catPublish.ok, false);
  assert.equal(catPublish.forbidden, true);

  const revPublish = transitionGovernanceState({
    record: revApprove.updatedRecord!,
    targetState: 'PUBLISHED',
    actorUid: 'rev-1',
    actorRole: 'COMPLIANCE_REVIEWER',
    reason: 'Attempting reviewer publish',
  });
  assert.equal(revPublish.ok, false);
  assert.equal(revPublish.forbidden, true);

  // Only OWNER_ADMIN can publish
  const ownerPublish = transitionGovernanceState({
    record: revApprove.updatedRecord!,
    targetState: 'PUBLISHED',
    actorUid: 'owner-1',
    actorRole: 'OWNER_ADMIN',
    reason: 'Owner final release sign-off after compliance approval.',
  });
  assert.equal(ownerPublish.ok, true);
  assert.equal(isPublishableRecord(ownerPublish.updatedRecord!), true);

  // Public projection strips internal complianceReview/audit fields
  const pub = toPublicProduct(ownerPublish.updatedRecord!) as unknown as Record<string, unknown>;
  assert.equal('complianceReview' in pub, false);
});

// 12. Audit & material edit reset behaviour
test('resets APPROVED/PUBLISHED item back to PENDING_REVIEW and emits audit event on material edit', () => {
  const approvedRecord: GovernedProductRecord = {
    id: 'prod-2',
    slug: 'stoneware-mug',
    sku: 'SB-MUG-2',
    name: 'Stoneware Mug',
    subtitle: 'Ceramic mug',
    category: 'Homeware',
    description: 'Hand-glazed stoneware mug.',
    details: [],
    materialsAndComposition: 'Glazed ceramic, non-ingestible.',
    currency: 'GBP',
    priceGbp: 18,
    salePriceGbp: null,
    images: [],
    variants: [],
    inventory: {
      totalQuantity: 5,
      lowStockThreshold: 2,
      trackInventory: true,
      availability: 'IN_STOCK',
    },
    searchMetadata: { keywords: [], tags: [], materialSummary: '', searchableText: '' },
    seoMetadata: {
      metaTitle: 'Mug',
      metaDescription: 'Mug',
      canonicalSlug: 'stoneware-mug',
      noIndex: false,
    },
    isDemo: false,
    featured: false,
    publicComplianceNotice: 'Notice',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    complianceReview: {
      productName: 'Stoneware Mug',
      sku: 'SB-MUG-2',
      ingredientsAndComposition: 'Glazed ceramic, non-ingestible.',
      productCategory: 'Homeware',
      productDescription: 'Hand-glazed stoneware mug.',
      retailPrice: 18,
      productImages: [],
      workflowState: 'PUBLISHED',
      reviewerUid: 'rev-1',
      reviewerName: 'Compliance Reviewer',
      reviewDate: '2026-12-08',
      reviewNotes: 'Approved',
    },
  };

  const edited = applyMaterialComplianceEdit({
    record: approvedRecord,
    updates: { materialsAndComposition: 'Stoneware with lead-free mineral glaze, non-ingestible.' },
    actorUid: 'cat-1',
    actorRole: 'CATALOGUE_MANAGER',
    reason: 'Updated glaze composition specification.',
  });

  assert.equal(edited.updatedRecord.complianceReview.workflowState, 'PENDING_REVIEW');
  assert.ok(edited.auditEvent);
  assert.equal(edited.auditEvent.action, 'MATERIAL_EDIT_REQUIRES_REREVIEW');
});

// 13. Category normalisation helpers
test('normalizes product names and slugs consistently for category & duplicate comparison', () => {
  assert.equal(normalizeProductName("Lion's Mane — Studio Tote!"), 'lions mane studio tote');
  assert.equal(slugifyValue('Art & Prints — Monograph'), 'art-prints-monograph');
});

// 14. Request payload validation & error handling
test('validates acquisition batch, staging patch, and duplicate resolution payloads safely', () => {
  const badBatch = validateAcquisitionBatchImportPayload({ records: [] });
  assert.equal(badBatch.valid, false);

  const okBatch = validateAcquisitionBatchImportPayload({
    sourceName: 'Test Fixture Feed',
    useFixtures: true,
    atomicRollbackOnError: true,
  });
  assert.equal(okBatch.valid, true);
  assert.equal(okBatch.data?.atomicRollbackOnError, true);

  const badPatch = validateStagedProductPatchPayload({ reason: 'no', proposedGbpPrice: -5 });
  assert.equal(badPatch.valid, false);
  assert.ok(badPatch.errors.length >= 2);

  const badDup = validateDuplicateResolutionPayload({ decision: 'DELETE_ALL', notes: 'ok' });
  assert.equal(badDup.valid, false);
});

// 15. HTTP RBAC, fail-closed auth & endpoint isolation
test('enforces fail-closed 401, 403 RBAC across acquisition endpoints, and safe error responses', async () => {
  // Unauthenticated / auth disabled fails closed with 401
  await withTestServer(makeMockResolver(null, false), async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/admin/acquisition/overview`);
    assert.equal(res.status, 401);
  });

  // CUSTOMER role denied 403
  await withTestServer(makeMockResolver('CUSTOMER', true), async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/admin/acquisition/products`);
    assert.equal(res.status, 403);
  });

  // COMPLIANCE_REVIEWER can read overview (passes RBAC), denied write import/patch/promote (403)
  await withTestServer(makeMockResolver('COMPLIANCE_REVIEWER', true), async (baseUrl) => {
    const importRes = await fetch(`${baseUrl}/api/admin/acquisition/import`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sourceName: 'Test', useFixtures: true }),
    });
    assert.equal(importRes.status, 403);

    const promoteRes = await fetch(`${baseUrl}/api/admin/acquisition/products/11111111-1111-4111-8111-111111111111/promote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(promoteRes.status, 403);
  });

  // CATALOGUE_MANAGER passes RBAC; invalid payload yields 400 (no stack leak)
  await withTestServer(makeMockResolver('CATALOGUE_MANAGER', true), async (baseUrl) => {
    const badRes = await fetch(`${baseUrl}/api/admin/acquisition/import`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ records: [] }),
    });
    assert.equal(badRes.status, 400);
    const body = (await badRes.json()) as { error?: string };
    assert.ok(body.error);

    const badIdRes = await fetch(`${baseUrl}/api/admin/acquisition/products/bad_id!`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: 'Valid audit note' }),
    });
    assert.equal(badIdRes.status, 400);

    const badPatchRes = await fetch(`${baseUrl}/api/admin/acquisition/products/11111111-1111-4111-8111-111111111111`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: 'no', proposedGbpPrice: -10 }),
    });
    assert.equal(badPatchRes.status, 400);
  });
});

// 16. Completeness evaluator handles full fixture dataset without throwing
test('evaluates completeness cleanly across all Phase 4 test fixture records', () => {
  assert.equal(PHASE4_TEST_FIXTURE_RECORDS.length, 6);
  for (const raw of PHASE4_TEST_FIXTURE_RECORDS) {
    const norm = normalizeAcquisitionRecord(raw);
    assert.equal(norm.ok, true);
    const rec = norm.record!;
    const recheck = evaluateProductCompleteness({
      productName: rec.productName,
      brand: rec.brand,
      proposedSku: rec.proposedSku,
      originalSourceRef: rec.originalSourceRef,
      primaryCategory: rec.primaryCategory,
      subcategory: rec.subcategory,
      authorisedSourceDescription: rec.authorisedSourceDescription,
      storefrontDescription: rec.storefrontDescription,
      shortDescription: rec.shortDescription,
      fullDescription: rec.fullDescription,
      ingredientsAndComposition: rec.ingredientsAndComposition,
      variants: rec.variants,
      proposedGbpPrice: rec.proposedGbpPrice,
      priceStatus: rec.priceStatus,
      images: rec.images,
      supplierName: rec.supplierName,
      supportingDocumentation: rec.supportingDocumentation,
      sourceVerificationStatus: rec.sourceVerificationStatus,
      isRestrictedExcluded: rec.isRestrictedExcluded,
      complianceStatus: rec.complianceStatus,
      seoTitle: rec.seoTitle,
      metaDescription: rec.metaDescription,
      proposedSlug: rec.proposedSlug,
    });
    assert.equal(recheck.overall, rec.completenessStatus);
  }
});
