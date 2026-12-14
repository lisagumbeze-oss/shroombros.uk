import crypto from 'crypto';
import { evaluateProductCompleteness } from './completeness.ts';
import { screenAcquisitionEligibility } from './eligibility.ts';
import type {
  NormalisedImageRecord,
  NormalisedStagedProduct,
  NormalisedVariantRecord,
  PriceStatus,
  PricingReviewStatus,
  RawAcquisitionRecord,
} from './types.ts';

export function normalizeProductName(name: string): string {
  return name
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

export function slugifyValue(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 110);
}

export function sanitizeExternalOrLocalUrl(rawUrl: string | undefined): string {
  const clean = (rawUrl ?? '').trim();
  if (!clean) return '';
  if (clean.startsWith('/') && !clean.startsWith('//')) {
    return clean;
  }
  try {
    const parsed = new URL(clean);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

function roundMoneyOrNull(value: number | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return null;
  return Math.round(num * 100) / 100;
}

export interface NormalizationOutcome {
  ok: boolean;
  errors: string[];
  record?: NormalisedStagedProduct;
}

/**
 * Normalises a raw authorised/fixture product payload into an isolated staging record.
 *
 * Strictly enforces:
 * - Default workflowState = PENDING_REVIEW and publicationBlocked = true
 * - Never invents GBP prices, variants, or stock quantities
 * - Separates source factual/authorised content from storefront copy
 * - Strips prohibited commercial sales copy, pricing, variants, and images for restricted/controlled records
 */
export function normalizeAcquisitionRecord(raw: RawAcquisitionRecord): NormalizationOutcome {
  const errors: string[] = [];

  const productName = typeof raw.productName === 'string' ? raw.productName.trim() : '';
  const originalSourceRef =
    typeof raw.originalSourceRef === 'string' ? raw.originalSourceRef.trim() : '';
  const proposedSku =
    typeof raw.proposedSku === 'string' ? raw.proposedSku.trim().toUpperCase() : '';
  const primaryCategory =
    typeof raw.primaryCategory === 'string' ? raw.primaryCategory.trim() : '';

  if (productName.length < 3 || productName.length > 180) {
    errors.push('productName must be 3–180 characters.');
  }
  if (!originalSourceRef) {
    errors.push('originalSourceRef is required for source traceability.');
  }
  if (!/^[A-Z0-9-]{4,48}$/.test(proposedSku)) {
    errors.push('proposedSku must be 4–48 uppercase alphanumeric characters or hyphens.');
  }
  if (!primaryCategory) {
    errors.push('primaryCategory is required.');
  }

  const screening = screenAcquisitionEligibility(raw);
  const isRestrictedExcluded = screening.outcome === 'RESTRICTED_EXCLUDED';

  const sourcePrice = isRestrictedExcluded ? null : roundMoneyOrNull(raw.sourcePrice);
  const originalPrice = isRestrictedExcluded ? null : roundMoneyOrNull(raw.originalPrice);
  const discountedPrice = isRestrictedExcluded ? null : roundMoneyOrNull(raw.discountedPrice);
  const explicitProposedGbp = isRestrictedExcluded ? null : roundMoneyOrNull(raw.proposedGbpPrice);
  const sourceCurrency = isRestrictedExcluded
    ? ''
    : (raw.sourceCurrency ?? (sourcePrice !== null || explicitProposedGbp !== null ? 'GBP' : ''))
        .trim()
        .toUpperCase();

  if (!isRestrictedExcluded && originalPrice !== null && discountedPrice !== null && discountedPrice >= originalPrice) {
    errors.push('discountedPrice must be lower than originalPrice.');
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  const normalizedName = normalizeProductName(productName);
  const proposedSlug = slugifyValue(raw.proposedSlug || productName);

  // Never invent GBP prices from non-GBP or missing source pricing.
  let proposedGbpPrice: number | null = explicitProposedGbp;
  if (proposedGbpPrice === null && sourceCurrency === 'GBP' && sourcePrice !== null) {
    proposedGbpPrice = sourcePrice;
  }

  let priceStatus: PriceStatus = 'MISSING';
  let pricingReviewStatus: PricingReviewStatus = 'MISSING_PRICE';
  if (!isRestrictedExcluded) {
    if (proposedGbpPrice !== null) {
      priceStatus = discountedPrice !== null ? 'DISCOUNTED_VERIFIED' : 'VERIFIED_GBP';
      pricingReviewStatus = 'PENDING_REVIEW';
    } else if (sourcePrice !== null && sourceCurrency && sourceCurrency !== 'GBP') {
      priceStatus = 'SOURCE_NON_GBP_NEEDS_REVIEW';
      pricingReviewStatus = 'PENDING_REVIEW';
    }
  }

  // Strictly withhold commercial copy, variants, and media for restricted/controlled records
  const authorisedSourceDescription = isRestrictedExcluded
    ? ''
    : (raw.authorisedSourceDescription ?? '').trim();
  const originalFactualInfo = isRestrictedExcluded
    ? ''
    : (raw.originalFactualInfo ?? '').trim();
  const storefrontDescription = isRestrictedExcluded
    ? ''
    : (raw.storefrontDescription ?? '').trim();
  const shortDescription = isRestrictedExcluded ? '' : (raw.shortDescription ?? '').trim();
  const fullDescription = isRestrictedExcluded
    ? ''
    : (raw.fullDescription ?? storefrontDescription ?? authorisedSourceDescription).trim();
  const ingredientsAndComposition = isRestrictedExcluded
    ? '[REDACTED RESTRICTED SCREENING]'
    : (raw.ingredientsAndComposition ?? '').trim();

  // Preserve all eligible source variants verbatim without collapsing or inventing
  const variants: NormalisedVariantRecord[] = isRestrictedExcluded
    ? []
    : (raw.variants ?? []).map((v, idx) => ({
        variantExternalId: (v.variantExternalId ?? '').trim(),
        variantName: v.variantName.trim(),
        optionValues: v.optionValues ?? {},
        sku: v.sku.trim().toUpperCase(),
        supplierReference: (v.supplierReference ?? '').trim(),
        priceGbp: roundMoneyOrNull(v.priceGbp),
        sourceCurrency: (v.sourceCurrency ?? (v.priceGbp !== null && v.priceGbp !== undefined ? 'GBP' : '')).trim().toUpperCase(),
        stockStatus: v.stockStatus ?? (typeof v.inventoryQuantity === 'number' ? (v.inventoryQuantity > 0 ? 'IN_STOCK' : 'OUT_OF_STOCK') : 'UNVERIFIED'),
        inventoryQuantity:
          typeof v.inventoryQuantity === 'number' && Number.isFinite(v.inventoryQuantity)
            ? Math.max(0, Math.floor(v.inventoryQuantity))
            : null,
        variantImageRef: (v.variantImageRef ?? '').trim(),
        weightGrams:
          typeof v.weightGrams === 'number' && Number.isFinite(v.weightGrams)
            ? Math.max(0, Math.floor(v.weightGrams))
            : null,
        dimensions: (v.dimensions ?? '').trim(),
        active: v.active ?? true,
        sortOrder: idx,
        rawSourceMetadata: v.rawSourceMetadata ?? {},
      }));

  // Images & usage rights (never assume publicly accessible images are licensed)
  const images: NormalisedImageRecord[] = isRestrictedExcluded
    ? []
    : (raw.images ?? []).map((img, idx) => ({
        imageReference: img.imageReference.trim(),
        imageUrl: sanitizeExternalOrLocalUrl(img.imageUrl),
        imageRole: img.imageRole ?? (idx === 0 ? 'HERO' : 'GALLERY'),
        displayOrder: img.displayOrder ?? idx,
        altText: (img.altText ?? '').trim(),
        source: (img.source ?? raw.sourceName ?? '').trim(),
        usageRightsStatus: img.usageRightsStatus ?? 'REQUIRES_VERIFICATION',
        rightsEvidence: (img.rightsEvidence ?? '').trim(),
        variantSkuRef: (img.variantSkuRef ?? '').trim().toUpperCase(),
      }));

  let rightsReviewStatus: NormalisedStagedProduct['rightsReviewStatus'] = 'REQUIRES_VERIFICATION';
  if (isRestrictedExcluded) {
    rightsReviewStatus = 'RESTRICTED';
  } else if (images.length === 0) {
    rightsReviewStatus = 'MISSING_EVIDENCE';
  } else if (images.some((i) => i.usageRightsStatus === 'PROHIBITED_UNLICENSED')) {
    rightsReviewStatus = 'RESTRICTED';
  } else if (
    images.every(
      (i) =>
        (i.usageRightsStatus === 'LICENSED' ||
          i.usageRightsStatus === 'OWNER_CREATED' ||
          i.usageRightsStatus === 'SUPPLIER_AUTHORISED') &&
        i.rightsEvidence.length >= 5
    )
  ) {
    rightsReviewStatus = 'CLEARED';
  }

  const supplierName = (raw.supplierName ?? '').trim();
  const supportingDocumentation = (raw.supportingDocumentation ?? '').trim();
  const sourceVerificationStatus = raw.sourceVerificationStatus ?? (supplierName && supportingDocumentation ? 'PENDING_VERIFICATION' : 'UNVERIFIED');

  const seoTitle = isRestrictedExcluded ? '' : (raw.seoTitle ?? '').trim();
  const metaDescription = isRestrictedExcluded ? '' : (raw.metaDescription ?? '').trim();
  const canonicalUrl = isRestrictedExcluded
    ? ''
    : sanitizeExternalOrLocalUrl(raw.canonicalUrl) || `https://www.shroombros.uk/shop/${proposedSlug}`;

  const completenessReport = evaluateProductCompleteness({
    productName,
    brand: (raw.brand ?? '').trim(),
    proposedSku,
    originalSourceRef,
    primaryCategory,
    subcategory: (raw.subcategory ?? '').trim(),
    authorisedSourceDescription,
    storefrontDescription,
    shortDescription,
    fullDescription,
    ingredientsAndComposition,
    variants,
    proposedGbpPrice,
    priceStatus,
    images,
    supplierName,
    supportingDocumentation,
    sourceVerificationStatus,
    isRestrictedExcluded,
    complianceStatus: screening.complianceStatus,
    seoTitle,
    metaDescription,
    proposedSlug,
  });

  const canonicalHashPayload = JSON.stringify({
    productName,
    brand: raw.brand ?? '',
    proposedSku,
    originalSourceRef,
    primaryCategory,
    subcategory: raw.subcategory ?? '',
    authorisedSourceDescription,
    storefrontDescription,
    ingredientsAndComposition,
    proposedGbpPrice,
    sourcePrice,
    sourceCurrency,
    supplierName,
    supportingDocumentation,
    variants,
    images,
    rawSourceMetadata: isRestrictedExcluded ? {} : raw.rawSourceMetadata ?? {},
    isRestrictedExcluded,
  });
  const contentHash = crypto.createHash('sha256').update(canonicalHashPayload).digest('hex');

  return {
    ok: true,
    errors: [],
    record: {
      productName,
      normalizedName,
      brand: (raw.brand ?? '').trim(),
      productType: (raw.productType ?? 'Physical Merchandise').trim(),
      parentProductRef: (raw.parentProductRef ?? '').trim(),
      proposedSlug,
      proposedSku,
      supplierProductRef: (raw.supplierProductRef ?? '').trim(),
      originalSourceRef,
      sourceUrl: sanitizeExternalOrLocalUrl(raw.sourceUrl),
      sourceName: (raw.sourceName ?? '').trim(),
      workflowState: isRestrictedExcluded
        ? 'REJECTED'
        : screening.outcome === 'NEEDS_LEGAL_EVIDENCE'
          ? 'NEEDS_MORE_INFORMATION'
          : 'PENDING_REVIEW',
      publicationBlocked: true,

      primaryCategory,
      subcategory: (raw.subcategory ?? '').trim(),
      additionalCategories: Array.from(new Set((raw.additionalCategories ?? []).map((c) => c.trim()).filter(Boolean))),
      tags: Array.from(new Set((raw.tags ?? []).map((t) => t.trim()).filter(Boolean))),
      collections: Array.from(new Set((raw.collections ?? []).map((c) => c.trim()).filter(Boolean))),
      attributes: raw.attributes ?? {},

      authorisedSourceDescription,
      originalFactualInfo,
      storefrontDescription,
      shortDescription,
      fullDescription,
      keyFeatures: isRestrictedExcluded ? [] : (raw.keyFeatures ?? []).map((k) => k.trim()).filter(Boolean),
      specifications: isRestrictedExcluded ? {} : raw.specifications ?? {},
      ingredientsAndComposition,
      usageOrCareInstructions: isRestrictedExcluded ? '' : (raw.usageOrCareInstructions ?? '').trim(),
      warnings: isRestrictedExcluded ? '' : (raw.warnings ?? '').trim(),
      storageInfo: isRestrictedExcluded ? '' : (raw.storageInfo ?? '').trim(),
      additionalNotes: (raw.additionalNotes ?? '').trim(),

      sourcePrice,
      sourceCurrency,
      originalPrice,
      discountedPrice,
      priceStatus,
      proposedGbpPrice,
      pricingReviewStatus,
      priceLastVerifiedAt: raw.priceLastVerifiedAt ? new Date(raw.priceLastVerifiedAt) : null,

      supplierName,
      supplierWebsite: sanitizeExternalOrLocalUrl(raw.supplierWebsite),
      supplierContactRef: (raw.supplierContactRef ?? '').trim(),
      supportingDocumentation,
      sourceVerificationStatus,
      supplierLastVerifiedAt: raw.supplierLastVerifiedAt ? new Date(raw.supplierLastVerifiedAt) : null,

      inventorySource: (raw.inventorySource ?? 'NOT_PROVIDED').trim(),
      lowStockThreshold: Math.max(0, Math.floor(raw.lowStockThreshold ?? 5)),
      lastInventoryUpdate: variants.some((v) => v.inventoryQuantity !== null) ? new Date() : null,

      seoTitle,
      metaDescription,
      canonicalUrl,
      structuredAttributes: isRestrictedExcluded ? {} : raw.structuredAttributes ?? {},
      indexingStatus: 'NOINDEX_STAGING',

      isRestrictedExcluded,
      complianceStatus: screening.complianceStatus,
      complianceScreeningNotes: screening.reason,
      rightsReviewStatus,
      completenessStatus: completenessReport.overall,
      completenessReport,
      contentHash,
      isFixture: Boolean(raw.isFixture),

      variants,
      images,
      rawSourceMetadata: isRestrictedExcluded
        ? { redactedRestrictedSource: true }
        : raw.rawSourceMetadata ?? {},
    },
  };
}
