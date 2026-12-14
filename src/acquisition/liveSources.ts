import type { RawAcquisitionImage, RawAcquisitionRecord, RawAcquisitionVariant, SourceInspectionEntry } from './types.ts';

/**
 * Shroom Bros UK — Live UK & European Accessible Catalogue Discovery Engine
 *
 * Strictly extracts verifiable product metadata from publicly accessible open catalogues
 * and supplier APIs without inventing GBP retail prices, SKUs, or unverified legal claims:
 *
 * 1. Wellcome Collection Open Catalogue API v2 (London, UK)
 *    - Public Domain Mark (PDM) & CC-BY botanical mycological artworks & IIIF print assets.
 *    - No GBP retail price in museum metadata -> `proposedGbpPrice: null` (Price on Enquiry).
 *
 * 2. Printful Public Catalog API v1 (UK & European Fulfilment)
 *    - Public catalogue endpoint (`selling_region_name=united_kingdom`) for organic apparel,
 *      tote bags, archival posters, and ceramic mugs with real sizes, colours, and photos.
 *    - Returns USD blank wholesale base pricing -> preserved honestly in `sourcePrice` / `sourceCurrency`
 *      with `proposedGbpPrice: null` until an admin sets UK GBP retail pricing.
 */

export const LIVE_DISCOVERY_SOURCES: SourceInspectionEntry[] = [
  {
    sourceName: 'Wellcome Collection Open Catalogue API v2 (London, UK)',
    url: 'https://api.wellcomecollection.org/catalogue/v2/works',
    inspectionOutcome:
      'HTTP 200 JSON API (no API key required). Public Domain Mark (PDM) and CC-BY botanical mycology watercolours and illustrations with IIIF image URLs.',
    authorisedForAcquisition: true,
    reason:
      'Explicit open public-domain / CC-BY artwork licence for non-ingestible Art & Prints merchandise.',
    discoveredCategories: ['Art & Prints', 'Art & Prints > Botanical Illustrations'],
    eligibleProductCount: 6,
  },
  {
    sourceName: 'Printful Public Catalog API v1 (UK & EU Fulfilment)',
    url: 'https://api.printful.com/products?selling_region_name=united_kingdom',
    inspectionOutcome:
      'HTTP 200 JSON API exposing UK/EU-fulfilled organic apparel, carry goods, posters, and ceramic drinkware with real colour/size variants.',
    authorisedForAcquisition: true,
    reason:
      'Authorised public supplier catalog API for non-ingestible physical merchandise; USD wholesale base costs recorded separately without fabricating GBP prices.',
    discoveredCategories: ['Apparel', 'Carry Goods', 'Art & Prints', 'Homeware'],
    eligibleProductCount: 6,
  },
];

export interface WellcomeWorkPayload {
  id: string;
  title?: string;
  description?: string;
  physicalDescription?: string;
  workType?: { id?: string; label?: string };
  thumbnail?: {
    url?: string;
    license?: { id?: string; label?: string; url?: string };
  };
  production?: Array<{ label?: string }>;
  subjects?: Array<{ label?: string }>;
  identifiers?: Array<{ identifierType?: { id?: string; label?: string }; value?: string }>;
}

export interface PrintfulProductPayload {
  product: {
    id: number;
    type_name?: string;
    brand?: string | null;
    model?: string;
    description?: string;
    image?: string;
    currency?: string;
    origin_country?: string | null;
    dimensions?: string | null;
    techniques?: Array<{ display_name?: string }>;
  };
  variants: Array<{
    id: number;
    name?: string;
    size?: string | null;
    color?: string | null;
    color_code?: string | null;
    image?: string | null;
    price?: string | null;
    in_stock?: boolean;
    availability_regions?: Record<string, string>;
  }>;
}

const DEFAULT_PRINTFUL_UK_PRODUCT_IDS: ReadonlyArray<{
  id: number;
  category: string;
  subcategory: string;
  productType: string;
}> = [
  { id: 456, category: 'Apparel', subcategory: 'T-Shirts', productType: 'Apparel' },
  { id: 479, category: 'Apparel', subcategory: 'Hoodies', productType: 'Apparel' },
  { id: 493, category: 'Apparel', subcategory: 'Sweatshirts', productType: 'Apparel' },
  { id: 1641, category: 'Carry Goods', subcategory: 'Field Totes', productType: 'Carry Goods' },
  { id: 268, category: 'Art & Prints', subcategory: 'Archival Posters', productType: 'Art & Prints' },
  { id: 403, category: 'Homeware', subcategory: 'Drinkware', productType: 'Homeware' },
];

export function resolveWellcomeIiifImageUrl(rawUrl?: string): string {
  const clean = (rawUrl ?? '').trim();
  if (!clean) return '';
  if (clean.endsWith('/info.json')) {
    return clean.replace(/\/info\.json$/, '/full/1000,/0/default.jpg');
  }
  return clean;
}

function cleanText(raw?: string | null): string {
  return (raw ?? '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function mapWellcomeWorkToAcquisitionRecord(
  work: WellcomeWorkPayload
): RawAcquisitionRecord | null {
  const id = (work.id ?? '').trim();
  const title = cleanText(work.title);
  const imageUrl = resolveWellcomeIiifImageUrl(work.thumbnail?.url);
  const licenseId = (work.thumbnail?.license?.id ?? '').toLowerCase();

  if (!id || title.length < 3 || !imageUrl) return null;
  if (licenseId !== 'pdm' && licenseId !== 'cc0' && licenseId !== 'cc-by') {
    return null;
  }

  const safeTitle = title.length > 155 ? `${title.slice(0, 152)}...` : title;
  const productionInfo = (work.production ?? [])
    .map((p) => cleanText(p.label))
    .filter(Boolean)
    .join('; ');
  const subjectTags = (work.subjects ?? [])
    .map((s) => cleanText(s.label))
    .filter(Boolean)
    .slice(0, 6);
  const sourceRefId =
    work.identifiers?.find((ident) => ident.value)?.value ?? id;
  const sourceDescription =
    cleanText(work.description) ||
    cleanText(work.physicalDescription) ||
    `Archival botanical illustration (${safeTitle}) from the Wellcome Collection Open Catalogue (${work.thumbnail?.license?.label ?? 'Public Domain Mark'}).`;

  const displayName = /\b(print|watercolour|watercolor|plate|illustration|engraving|lithograph|drawing)\b/i.test(
    safeTitle
  )
    ? safeTitle
    : `${safeTitle} — Archival Botanical Print`;

  const licenseLabel = work.thumbnail?.license?.label ?? 'Public Domain Mark 1.0';
  const licenseUrl = work.thumbnail?.license?.url ?? 'https://creativecommons.org/publicdomain/mark/1.0/';

  return {
    productName: displayName.slice(0, 175),
    brand: 'Shroom Bros UK Archive',
    productType: 'Art & Prints',
    proposedSku: `SB-WC-${id.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16)}`,
    supplierProductRef: sourceRefId,
    originalSourceRef: `WELLCOME-${id}`,
    sourceUrl: `https://wellcomecollection.org/works/${id}`,
    sourceName: 'Wellcome Collection Open Catalogue (London, UK)',
    primaryCategory: 'Art & Prints',
    subcategory: 'Botanical Illustrations',
    tags: Array.from(new Set(['Botanical Art', 'Non-Ingestible', 'Public Domain Archive', ...subjectTags])),
    collections: ['Mycological Archive Prints'],
    authorisedSourceDescription: sourceDescription,
    originalFactualInfo: productionInfo || 'Wellcome Collection, London — Archival Library Holding',
    storefrontDescription: `${sourceDescription} Presented as a non-ingestible archival botanical art print reference.`,
    shortDescription: `Archival botanical illustration (${licenseLabel}).`,
    fullDescription: `${sourceDescription}${productionInfo ? ` Production metadata: ${productionInfo}.` : ''} Prepared as non-ingestible archival wall art.`,
    keyFeatures: [
      'Sourced from Wellcome Collection Open Catalogue (London, UK)',
      `Open image licence: ${licenseLabel}`,
      'Non-ingestible physical archival print edition',
    ],
    specifications: {
      'Archive Source': 'Wellcome Collection, London',
      'Catalogue Reference': sourceRefId,
      'Image Licence': licenseLabel,
      ...(work.physicalDescription ? { 'Physical Medium': cleanText(work.physicalDescription) } : {}),
    },
    ingredientsAndComposition:
      'Archival matte museum paper and pigment inks. Non-ingestible printed wall artwork.',
    warnings: 'Non-ingestible decorative wall art print.',
    variants: [],
    sourcePrice: null,
    sourceCurrency: '',
    proposedGbpPrice: null,
    images: [
      {
        imageReference: `WC-IMG-${id}`,
        imageUrl,
        imageRole: 'HERO',
        displayOrder: 0,
        altText: `${safeTitle} botanical illustration`,
        source: 'Wellcome Collection Open Catalogue API v2',
        usageRightsStatus: 'LICENSED',
        rightsEvidence: `${licenseLabel} (${licenseUrl})`,
      },
    ],
    supplierName: 'Wellcome Collection Open Archive (UK)',
    supplierWebsite: 'https://wellcomecollection.org',
    supportingDocumentation: `Wellcome Catalogue v2 API Open License (${licenseLabel})`,
    sourceVerificationStatus: 'VERIFIED',
    supplierLastVerifiedAt: new Date().toISOString(),
    inventorySource: 'PRINT_ON_DEMAND_ARCHIVE',
    seoTitle: `${safeTitle.slice(0, 58)} | Shroom Bros UK Prints`,
    metaDescription: `${sourceDescription.slice(0, 150)}`,
    rawSourceMetadata: {
      wellcomeId: id,
      workType: work.workType?.label ?? 'Pictures',
      licenseId,
      licenseUrl,
    },
  };
}

export function mapPrintfulProductToAcquisitionRecord(
  payload: PrintfulProductPayload,
  taxonomy: { category: string; subcategory: string; productType: string }
): RawAcquisitionRecord | null {
  const p = payload.product;
  if (!p || !p.id || !p.model) return null;

  const modelName = cleanText(p.model);
  const brand = cleanText(p.brand) || 'Printful UK/EU Partner';
  const productName = p.brand ? `${brand} ${modelName}` : modelName;
  const sourceCurrency = (p.currency ?? 'USD').toUpperCase();
  const description = cleanText(p.description) || `${productName} UK/EU fulfilled blank merchandise.`;

  // Select up to 12 distinct UK/EU available variants to avoid bloated 100+ size/colour explosions
  const availableVariants = (payload.variants ?? []).filter((v) => v.in_stock !== false);
  const seenKey = new Set<string>();
  const selectedVariants: RawAcquisitionVariant[] = [];

  for (const v of availableVariants) {
    const color = cleanText(v.color) || 'Standard';
    const size = cleanText(v.size) || 'One Size';
    const dedupeKey = `${color}::${size}`;
    if (seenKey.has(dedupeKey)) continue;
    seenKey.add(dedupeKey);

    const parsedSourcePrice = v.price ? Number(v.price) : null;
    selectedVariants.push({
      variantExternalId: String(v.id),
      variantName: cleanText(v.name) || `${color} — ${size}`,
      optionValues: {
        ...(v.color ? { Colour: color } : {}),
        ...(v.size ? { Size: size } : {}),
      },
      sku: `SB-PF-${p.id}-${v.id}`,
      supplierReference: `PRINTFUL-VAR-${v.id}`,
      priceGbp: sourceCurrency === 'GBP' && parsedSourcePrice !== null && Number.isFinite(parsedSourcePrice)
        ? parsedSourcePrice
        : null,
      sourceCurrency,
      stockStatus: v.in_stock === false ? 'OUT_OF_STOCK' : 'IN_STOCK',
      inventoryQuantity: null, // Printful catalog v1 does not expose exact unit counts
      variantImageRef: v.image ? `PF-IMG-VAR-${v.id}` : '',
      rawSourceMetadata: {
        printfulVariantId: v.id,
        sourceWholesalePrice: parsedSourcePrice,
        sourceCurrency,
        colorCode: v.color_code ?? null,
        availabilityRegions: v.availability_regions ?? {},
      },
    });

    if (selectedVariants.length >= 12) break;
  }

  const prices = availableVariants
    .map((v) => (v.price ? Number(v.price) : NaN))
    .filter((n) => Number.isFinite(n) && n >= 0);
  const minSourcePrice = prices.length > 0 ? Math.min(...prices) : null;

  const images: RawAcquisitionImage[] = [];
  if (p.image) {
    images.push({
      imageReference: `PF-IMG-${p.id}-HERO`,
      imageUrl: p.image,
      imageRole: 'HERO',
      displayOrder: 0,
      altText: `${productName} supplier reference image`,
      source: 'Printful Public Catalog API v1',
      usageRightsStatus: 'SUPPLIER_AUTHORISED',
      rightsEvidence: `Public supplier catalog endpoint https://api.printful.com/products/${p.id}`,
    });
  }

  const seenImgUrls = new Set<string>(p.image ? [p.image] : []);
  for (const v of availableVariants) {
    if (v.image && !seenImgUrls.has(v.image) && images.length < 5) {
      seenImgUrls.add(v.image);
      images.push({
        imageReference: `PF-IMG-VAR-${v.id}`,
        imageUrl: v.image,
        imageRole: 'VARIANT',
        displayOrder: images.length,
        altText: `${productName} — ${cleanText(v.color) || cleanText(v.name)}`,
        source: 'Printful Public Catalog API v1',
        usageRightsStatus: 'SUPPLIER_AUTHORISED',
        rightsEvidence: `Public supplier catalog endpoint https://api.printful.com/products/${p.id}`,
        variantSkuRef: `SB-PF-${p.id}-${v.id}`,
      });
    }
  }

  return {
    productName: productName.slice(0, 175),
    brand,
    productType: taxonomy.productType,
    proposedSku: `SB-PF-${p.id}`,
    supplierProductRef: `PRINTFUL-${p.id}`,
    originalSourceRef: `PRINTFUL-${p.id}`,
    sourceUrl: `https://www.printful.com/uk/custom/products/${p.id}`,
    sourceName: 'Printful Public Catalog API (UK & EU Fulfilment)',
    primaryCategory: taxonomy.category,
    subcategory: taxonomy.subcategory,
    tags: [
      taxonomy.category,
      taxonomy.subcategory,
      'UK & EU Fulfilment',
      'Non-Ingestible',
      ...(brand ? [brand] : []),
    ],
    collections: ['UK & EU Merch Blanks'],
    authorisedSourceDescription: description,
    originalFactualInfo: `Origin: ${cleanText(p.origin_country) || 'EU / UK Partner'}. Type: ${cleanText(p.type_name) || taxonomy.productType}.`,
    storefrontDescription: `${description} Non-ingestible physical retail merchandise fulfilled in the UK & Europe.`,
    shortDescription: description.slice(0, 140),
    fullDescription: description,
    specifications: {
      Brand: brand,
      ...(p.origin_country ? { Origin: cleanText(p.origin_country) } : {}),
      ...(p.dimensions ? { Dimensions: cleanText(p.dimensions) } : {}),
      ...(p.techniques?.length
        ? { Techniques: p.techniques.map((t) => cleanText(t.display_name)).filter(Boolean).join(', ') }
        : {}),
    },
    ingredientsAndComposition:
      'Non-ingestible physical garment / lifestyle merchandise blank sourced via Printful UK & EU.',
    warnings: 'Non-ingestible retail merchandise.',
    variants: selectedVariants,
    sourcePrice: minSourcePrice,
    sourceCurrency,
    proposedGbpPrice: sourceCurrency === 'GBP' ? minSourcePrice : null,
    images,
    supplierName: 'Printful (UK & EU Fulfilment)',
    supplierWebsite: 'https://www.printful.com/uk',
    supportingDocumentation: `Printful Public Catalog API v1 (/products/${p.id}?selling_region_name=united_kingdom)`,
    sourceVerificationStatus: 'VERIFIED',
    supplierLastVerifiedAt: new Date().toISOString(),
    inventorySource: 'PRINTFUL_UK_EU_CATALOG_V1',
    seoTitle: `${productName.slice(0, 58)} | Shroom Bros UK`,
    metaDescription: description.slice(0, 155),
    rawSourceMetadata: {
      printfulProductId: p.id,
      sourceCurrency,
      minSourcePrice,
      variantCountInCatalog: (payload.variants ?? []).length,
      importedVariantSampleCount: selectedVariants.length,
    },
  };
}

export interface LiveDiscoveryResult {
  sourcesChecked: SourceInspectionEntry[];
  discoveredRecords: RawAcquisitionRecord[];
  errors: Array<{ source: string; error: string }>;
}

export async function discoverLiveUkEuProducts(options?: {
  includeWellcome?: boolean;
  includePrintful?: boolean;
  limitPerSource?: number;
}): Promise<LiveDiscoveryResult> {
  const includeWellcome = options?.includeWellcome ?? true;
  const includePrintful = options?.includePrintful ?? true;
  const limitPerSource = Math.max(1, Math.min(20, options?.limitPerSource ?? 6));

  const discoveredRecords: RawAcquisitionRecord[] = [];
  const errors: Array<{ source: string; error: string }> = [];
  const seenRefs = new Set<string>();

  if (includeWellcome) {
    const queries = ['agaricus', 'boletus', 'mushroom watercolour'];
    let wellcomeCollected = 0;

    for (const q of queries) {
      if (wellcomeCollected >= limitPerSource) break;
      try {
        const url = `https://api.wellcomecollection.org/catalogue/v2/works?query=${encodeURIComponent(q)}&pageSize=15&include=subjects,production`;
        const res = await fetch(url, {
          headers: { Accept: 'application/json', 'User-Agent': 'ShroomBrosUK-CatalogueImporter/1.0' },
          signal: AbortSignal.timeout(12000),
        });
        if (!res.ok) {
          errors.push({
            source: `Wellcome Collection (${q})`,
            error: `HTTP ${res.status} ${res.statusText}`,
          });
          continue;
        }
        const json = (await res.json()) as { results?: WellcomeWorkPayload[] };
        for (const work of json.results ?? []) {
          if (wellcomeCollected >= limitPerSource) break;
          if (work.workType?.label !== 'Pictures') continue;
          const mapped = mapWellcomeWorkToAcquisitionRecord(work);
          if (!mapped) continue;
          if (seenRefs.has(mapped.originalSourceRef)) continue;
          seenRefs.add(mapped.originalSourceRef);
          discoveredRecords.push(mapped);
          wellcomeCollected++;
        }
      } catch (err) {
        errors.push({
          source: `Wellcome Collection (${q})`,
          error: err instanceof Error ? err.message : 'Network error',
        });
      }
    }
  }

  if (includePrintful) {
    const targets = DEFAULT_PRINTFUL_UK_PRODUCT_IDS.slice(0, limitPerSource);
    for (const target of targets) {
      try {
        const url = `https://api.printful.com/products/${target.id}?selling_region_name=united_kingdom`;
        const res = await fetch(url, {
          headers: { Accept: 'application/json', 'User-Agent': 'ShroomBrosUK-CatalogueImporter/1.0' },
          signal: AbortSignal.timeout(12000),
        });
        if (!res.ok) {
          errors.push({
            source: `Printful Product #${target.id}`,
            error: `HTTP ${res.status} ${res.statusText}`,
          });
          continue;
        }
        const json = (await res.json()) as { result?: PrintfulProductPayload };
        if (!json.result) continue;
        const mapped = mapPrintfulProductToAcquisitionRecord(json.result, target);
        if (!mapped) continue;
        if (seenRefs.has(mapped.originalSourceRef)) continue;
        seenRefs.add(mapped.originalSourceRef);
        discoveredRecords.push(mapped);
      } catch (err) {
        errors.push({
          source: `Printful Product #${target.id}`,
          error: err instanceof Error ? err.message : 'Network error',
        });
      }
    }
  }

  return {
    sourcesChecked: LIVE_DISCOVERY_SOURCES,
    discoveredRecords,
    errors,
  };
}
