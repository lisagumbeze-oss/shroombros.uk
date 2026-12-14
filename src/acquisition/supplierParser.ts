/**
 * Shroom Bros UK — Phase 4.1 Multi-Format Supplier Catalogue Parser & Mapper
 *
 * Supports CSV, XLSX, XML, and JSON supplier feeds with:
 * - Strict security protections (XXE / DOCTYPE blocking on XML, payload byte/row limits)
 * - Automatic column/field discovery and synonym-based mapping suggestion
 * - Configurable manual/custom column mapping override
 * - Parent-child variant grouping (never collapsing variants or inventing SKUs/prices/stock)
 * - Preservation of all unmapped source attributes inside `rawSourceMetadata`
 * - Row-level validation error reporting with 1-based source row numbers
 */

import { parse as parseCsv } from 'csv-parse/sync';
import ExcelJS from 'exceljs';
import { XMLParser } from 'fast-xml-parser';
import type {
  ImageRightsStatus,
  RawAcquisitionImage,
  RawAcquisitionRecord,
  RawAcquisitionVariant,
  SupplierVerificationStatus,
} from './types.ts';

export type SupplierFeedFormat = 'CSV' | 'XLSX' | 'XML' | 'JSON';

export const MAX_SUPPLIER_FILE_BYTES = 5 * 1024 * 1024; // 5 MB safety limit
export const MAX_SUPPLIER_SOURCE_ROWS = 5000;

export const TARGET_ACQUISITION_FIELDS = [
  'productName',
  'brand',
  'productType',
  'parentProductRef',
  'proposedSlug',
  'proposedSku',
  'supplierProductRef',
  'originalSourceRef',
  'sourceUrl',
  'primaryCategory',
  'subcategory',
  'additionalCategories',
  'tags',
  'collections',
  'authorisedSourceDescription',
  'originalFactualInfo',
  'storefrontDescription',
  'shortDescription',
  'fullDescription',
  'keyFeatures',
  'ingredientsAndComposition',
  'usageOrCareInstructions',
  'warnings',
  'storageInfo',
  'additionalNotes',
  'variantName',
  'variantSku',
  'variantExternalId',
  'variantSupplierRef',
  'variantOptionName',
  'variantOptionValue',
  'variantPriceGbp',
  'variantStockQty',
  'variantStockStatus',
  'variantWeightGrams',
  'variantDimensions',
  'variantImageRef',
  'sourcePrice',
  'sourceCurrency',
  'originalPrice',
  'discountedPrice',
  'proposedGbpPrice',
  'imageUrl',
  'imageReference',
  'imageRole',
  'imageAltText',
  'usageRightsStatus',
  'rightsEvidence',
  'supplierName',
  'supplierWebsite',
  'supplierContactRef',
  'supportingDocumentation',
  'sourceVerificationStatus',
  'seoTitle',
  'metaDescription',
  'canonicalUrl',
  'legalEligibilityDossierRef',
] as const;

export type TargetAcquisitionField = (typeof TARGET_ACQUISITION_FIELDS)[number];
export type ColumnMappingConfig = Partial<Record<TargetAcquisitionField, string>>;

export interface InspectedSupplierSource {
  format: SupplierFeedFormat;
  fileName: string;
  totalSourceRows: number;
  detectedColumns: string[];
  sampleRows: Array<Record<string, unknown>>;
  suggestedMapping: ColumnMappingConfig;
  unmappedColumns: string[];
  rows: Array<Record<string, unknown>>;
}

export interface RowMappingValidationError {
  rowNumber: number;
  sourceReference: string;
  sku?: string;
  error: string;
}

export interface MappedSupplierFeedResult {
  format: SupplierFeedFormat;
  sourceRowsCount: number;
  mappedRecords: RawAcquisitionRecord[];
  parentProductsCount: number;
  variantsCount: number;
  imagesCount: number;
  categoriesCount: number;
  validationErrors: RowMappingValidationError[];
  unmappedColumns: string[];
  appliedMapping: ColumnMappingConfig;
}

const FIELD_SYNONYMS: Record<TargetAcquisitionField, string[]> = {
  productName: ['product_name', 'productname', 'title', 'name', 'item_name', 'product_title'],
  brand: ['brand', 'manufacturer', 'maker', 'label'],
  productType: ['product_type', 'producttype', 'type', 'merchandise_type'],
  parentProductRef: ['parent_product_ref', 'parent_ref', 'parent_id', 'parent_sku', 'handle', 'group_id', 'product_group'],
  proposedSlug: ['proposed_slug', 'slug', 'url_slug', 'handle'],
  proposedSku: ['proposed_sku', 'sku', 'parent_sku', 'master_sku', 'product_sku', 'item_sku'],
  supplierProductRef: ['supplier_product_ref', 'supplier_ref', 'vendor_sku', 'mpn', 'supplier_code'],
  originalSourceRef: ['original_source_ref', 'source_ref', 'external_id', 'source_id', 'feed_id', 'id'],
  sourceUrl: ['source_url', 'product_url', 'url', 'link'],
  primaryCategory: ['primary_category', 'category', 'main_category', 'department'],
  subcategory: ['subcategory', 'sub_category', 'child_category', 'category_2'],
  additionalCategories: ['additional_categories', 'extra_categories', 'other_categories'],
  tags: ['tags', 'keywords', 'product_tags'],
  collections: ['collections', 'collection'],
  authorisedSourceDescription: ['authorised_source_description', 'source_description', 'supplier_description', 'description', 'body_html', 'long_description'],
  originalFactualInfo: ['original_factual_info', 'factual_info', 'fact_sheet', 'specs_summary'],
  storefrontDescription: ['storefront_description', 'retail_description', 'uk_description'],
  shortDescription: ['short_description', 'subtitle', 'summary', 'excerpt'],
  fullDescription: ['full_description', 'detailed_description'],
  keyFeatures: ['key_features', 'features', 'bullet_points', 'highlights'],
  ingredientsAndComposition: ['ingredients_and_composition', 'ingredients', 'composition', 'materials', 'materials_and_composition'],
  usageOrCareInstructions: ['usage_or_care_instructions', 'usage_instructions', 'care_instructions', 'directions'],
  warnings: ['warnings', 'safety_warnings', 'caution'],
  storageInfo: ['storage_info', 'storage', 'storage_instructions'],
  additionalNotes: ['additional_notes', 'notes', 'compliance_notes'],
  variantName: ['variant_name', 'option_label', 'variant_title', 'variant'],
  variantSku: ['variant_sku', 'child_sku', 'option_sku'],
  variantExternalId: ['variant_external_id', 'variant_id'],
  variantSupplierRef: ['variant_supplier_ref', 'variant_vendor_ref'],
  variantOptionName: ['variant_option_name', 'option_name', 'option1_name', 'attribute_name'],
  variantOptionValue: ['variant_option_value', 'option_value', 'option1_value', 'option_values', 'size', 'colour', 'color'],
  variantPriceGbp: ['variant_price_gbp', 'variant_price', 'option_price'],
  variantStockQty: ['variant_stock_qty', 'inventory_quantity', 'stock_qty', 'quantity', 'qty', 'stock'],
  variantStockStatus: ['variant_stock_status', 'stock_status', 'availability'],
  variantWeightGrams: ['variant_weight_grams', 'weight_grams', 'weight_g', 'weight'],
  variantDimensions: ['variant_dimensions', 'dimensions', 'size_dimensions'],
  variantImageRef: ['variant_image_ref', 'variant_image', 'variant_img'],
  sourcePrice: ['source_price', 'price', 'unit_price', 'wholesale_price', 'retail_price', 'cost_price'],
  sourceCurrency: ['source_currency', 'currency', 'curr'],
  originalPrice: ['original_price', 'rrp', 'compare_at_price', 'msrp'],
  discountedPrice: ['discounted_price', 'sale_price', 'promo_price'],
  proposedGbpPrice: ['proposed_gbp_price', 'price_gbp', 'gbp_price', 'uk_price_gbp'],
  imageUrl: ['image_url', 'image', 'image_src', 'photo_url', 'main_image'],
  imageReference: ['image_reference', 'image_ref', 'image_id'],
  imageRole: ['image_role', 'img_role'],
  imageAltText: ['image_alt_text', 'alt_text', 'image_alt'],
  usageRightsStatus: ['usage_rights_status', 'image_rights_status', 'rights_status'],
  rightsEvidence: ['rights_evidence', 'licence_ref', 'license_ref', 'image_licence'],
  supplierName: ['supplier_name', 'supplier', 'vendor', 'wholesaler'],
  supplierWebsite: ['supplier_website', 'vendor_url', 'supplier_url'],
  supplierContactRef: ['supplier_contact_ref', 'supplier_email', 'supplier_contact'],
  supportingDocumentation: ['supporting_documentation', 'documentation', 'agreement_ref', 'compliance_docs'],
  sourceVerificationStatus: ['source_verification_status', 'supplier_status'],
  seoTitle: ['seo_title', 'meta_title', 'page_title'],
  metaDescription: ['meta_description', 'seo_description'],
  canonicalUrl: ['canonical_url'],
  legalEligibilityDossierRef: ['legal_eligibility_dossier_ref', 'legal_dossier', 'dossier_ref', 'novel_food_ref'],
};

function normalizeHeaderToken(header: string): string {
  return header
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export function detectFormatFromFileName(fileName: string, explicitFormat?: string): SupplierFeedFormat {
  const upper = (explicitFormat ?? '').trim().toUpperCase();
  if (upper === 'CSV' || upper === 'XLSX' || upper === 'XML' || upper === 'JSON') {
    return upper;
  }
  const ext = fileName.trim().toLowerCase().split('.').pop() ?? '';
  if (ext === 'csv' || ext === 'tsv') return 'CSV';
  if (ext === 'xlsx' || ext === 'xlsm') return 'XLSX';
  if (ext === 'xml') return 'XML';
  if (ext === 'json') return 'JSON';
  throw new Error(`Unsupported supplier feed extension ".${ext}". Supported formats: CSV, XLSX, XML, JSON.`);
}

function sanitizeCellValue(value: unknown): unknown {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    if ('result' in obj && obj.result !== undefined) return sanitizeCellValue(obj.result);
    if ('text' in obj && typeof obj.text === 'string') return obj.text.trim();
    if ('richText' in obj && Array.isArray(obj.richText)) {
      return obj.richText.map((part) => String((part as { text?: unknown }).text ?? '')).join('').trim();
    }
    if ('hyperlink' in obj && typeof obj.hyperlink === 'string') {
      return typeof obj.text === 'string' && obj.text ? obj.text : obj.hyperlink;
    }
    return value;
  }
  if (typeof value === 'string') return value.trim();
  return value;
}

function flattenXmlOrJsonEntry(
  item: Record<string, unknown>,
  prefix = ''
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [rawKey, val] of Object.entries(item)) {
    const cleanKey = rawKey.startsWith('@_') ? rawKey.slice(2) : rawKey;
    const key = prefix ? `${prefix}.${cleanKey}` : cleanKey;

    if (
      cleanKey === 'variants' ||
      cleanKey === 'images' ||
      cleanKey === 'specifications' ||
      cleanKey === 'attributes' ||
      cleanKey === 'optionValues'
    ) {
      out[cleanKey] = val;
      continue;
    }

    if (Array.isArray(val)) {
      if (val.every((el) => typeof el !== 'object' || el === null)) {
        out[key] = val.map((el) => String(el)).join(' | ');
      } else {
        out[key] = val;
      }
    } else if (val && typeof val === 'object' && !(val instanceof Date)) {
      const nested = flattenXmlOrJsonEntry(val as Record<string, unknown>, key);
      Object.assign(out, nested);
    } else {
      out[key] = sanitizeCellValue(val);
    }
  }
  return out;
}

function findObjectArrayInTree(node: unknown, depth = 0): Array<Record<string, unknown>> | null {
  if (depth > 6 || !node || typeof node !== 'object') return null;
  if (Array.isArray(node)) {
    const objs = node.filter((el): el is Record<string, unknown> => Boolean(el && typeof el === 'object' && !Array.isArray(el)));
    if (objs.length > 0) return objs;
    return null;
  }
  const obj = node as Record<string, unknown>;
  const preferredKeys = ['products', 'product', 'items', 'item', 'records', 'record', 'entries', 'entry', 'rows', 'catalogue', 'catalog'];
  for (const k of preferredKeys) {
    if (k in obj) {
      const candidate = obj[k];
      if (Array.isArray(candidate)) {
        const objs = candidate.filter((el): el is Record<string, unknown> => Boolean(el && typeof el === 'object'));
        if (objs.length > 0) return objs;
      }
      if (candidate && typeof candidate === 'object') {
        if ('product' in (candidate as Record<string, unknown>)) {
          const inner = (candidate as Record<string, unknown>).product;
          if (Array.isArray(inner)) return inner as Array<Record<string, unknown>>;
          if (inner && typeof inner === 'object') return [inner as Record<string, unknown>];
        }
        if ('item' in (candidate as Record<string, unknown>)) {
          const inner = (candidate as Record<string, unknown>).item;
          if (Array.isArray(inner)) return inner as Array<Record<string, unknown>>;
          if (inner && typeof inner === 'object') return [inner as Record<string, unknown>];
        }
        const deep = findObjectArrayInTree(candidate, depth + 1);
        if (deep) return deep;
      }
    }
  }
  for (const val of Object.values(obj)) {
    const deep = findObjectArrayInTree(val, depth + 1);
    if (deep) return deep;
  }
  return null;
}

export async function parseSupplierFileToRows(params: {
  fileName: string;
  buffer: Buffer;
  explicitFormat?: string;
}): Promise<{ format: SupplierFeedFormat; rows: Array<Record<string, unknown>> }> {
  if (!Buffer.isBuffer(params.buffer) || params.buffer.byteLength === 0) {
    throw new Error('Uploaded supplier feed is empty.');
  }
  if (params.buffer.byteLength > MAX_SUPPLIER_FILE_BYTES) {
    throw new Error(`Supplier feed exceeds ${MAX_SUPPLIER_FILE_BYTES / (1024 * 1024)} MB safety limit.`);
  }

  const format = detectFormatFromFileName(params.fileName, params.explicitFormat);
  let rows: Array<Record<string, unknown>> = [];

  if (format === 'CSV') {
    const text = params.buffer.toString('utf8');
    const parsed = parseCsv(text, {
      bom: true,
      columns: (headers: string[]) => headers.map((h) => String(h ?? '').trim()),
      skip_empty_lines: true,
      trim: true,
      relax_column_count: true,
    }) as Array<Record<string, unknown>>;
    rows = parsed.map((row) => {
      const clean: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(row)) {
        if (!k) continue;
        clean[k.trim()] = sanitizeCellValue(v);
      }
      return clean;
    });
  } else if (format === 'XLSX') {
    const workbook = new ExcelJS.Workbook();
    // ExcelJS supports loading from ArrayBuffer / Buffer
    await workbook.xlsx.load(params.buffer as unknown as ArrayBuffer);
    const worksheet = workbook.worksheets.find((ws) => ws.rowCount > 1) ?? workbook.worksheets[0];
    if (!worksheet) {
      throw new Error('XLSX workbook does not contain any readable worksheet.');
    }
    const headers: string[] = [];
    const headerRow = worksheet.getRow(1);
    headerRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      headers[colNumber] = String(sanitizeCellValue(cell.value) ?? '').trim();
    });

    worksheet.eachRow({ includeEmpty: false }, (row, rowNum) => {
      if (rowNum === 1) return;
      const obj: Record<string, unknown> = {};
      let hasData = false;
      for (let c = 1; c < headers.length; c++) {
        const header = headers[c];
        if (!header) continue;
        const val = sanitizeCellValue(row.getCell(c).value);
        if (val !== '' && val !== null && val !== undefined) {
          hasData = true;
        }
        obj[header] = val;
      }
      if (hasData) rows.push(obj);
    });
  } else if (format === 'XML') {
    const text = params.buffer.toString('utf8');
    // Strict XXE / entity-expansion blocking
    if (/<!\s*(DOCTYPE|ENTITY)\b/i.test(text)) {
      throw new Error('Rejected XML payload: DOCTYPE and external ENTITY declarations are prohibited.');
    }
    const parser = new XMLParser({
      ignoreAttributes: false,
      attributeNamePrefix: '@_',
      processEntities: false,
      trimValues: true,
      parseTagValue: false,
      isArray: (name) =>
        name === 'product' || name === 'item' || name === 'record' || name === 'variant' || name === 'image',
    });
    const parsed = parser.parse(text) as unknown;
    const rawArr = findObjectArrayInTree(parsed);
    if (!rawArr || rawArr.length === 0) {
      throw new Error('XML feed does not contain any recognizable product/item element array.');
    }
    rows = rawArr.map((item) => flattenXmlOrJsonEntry(item));
  } else if (format === 'JSON') {
    const text = params.buffer.toString('utf8');
    const parsed = JSON.parse(text) as unknown;
    const rawArr = findObjectArrayInTree(parsed);
    if (!rawArr || rawArr.length === 0) {
      throw new Error('JSON feed must contain an array of product records (or { products/items/records: [...] }).');
    }
    rows = rawArr.map((item) => flattenXmlOrJsonEntry(item));
  }

  if (rows.length > MAX_SUPPLIER_SOURCE_ROWS) {
    throw new Error(`Supplier feed contains ${rows.length} rows, exceeding ${MAX_SUPPLIER_SOURCE_ROWS} row limit.`);
  }

  return { format, rows };
}

export function suggestColumnMapping(columns: string[]): ColumnMappingConfig {
  const mapping: ColumnMappingConfig = {};
  const normalizedLookup = new Map<string, string>();
  for (const col of columns) {
    const norm = normalizeHeaderToken(col);
    if (!normalizedLookup.has(norm)) {
      normalizedLookup.set(norm, col);
    }
  }

  for (const field of TARGET_ACQUISITION_FIELDS) {
    const fieldNorm = normalizeHeaderToken(field);
    if (normalizedLookup.has(fieldNorm)) {
      mapping[field] = normalizedLookup.get(fieldNorm);
      continue;
    }
    const synonyms = FIELD_SYNONYMS[field];
    for (const syn of synonyms) {
      const matched = normalizedLookup.get(normalizeHeaderToken(syn));
      if (matched) {
        mapping[field] = matched;
        break;
      }
    }
  }

  return mapping;
}

export async function inspectSupplierSource(params: {
  fileName: string;
  buffer: Buffer;
  explicitFormat?: string;
}): Promise<InspectedSupplierSource> {
  const { format, rows } = await parseSupplierFileToRows(params);
  const columnSet = new Set<string>();
  for (const row of rows.slice(0, 200)) {
    for (const key of Object.keys(row)) {
      columnSet.add(key);
    }
  }
  const detectedColumns = Array.from(columnSet);
  const suggestedMapping = suggestColumnMapping(detectedColumns);
  const mappedColSet = new Set(Object.values(suggestedMapping).filter(Boolean));
  const unmappedColumns = detectedColumns.filter((c) => !mappedColSet.has(c));

  return {
    format,
    fileName: params.fileName,
    totalSourceRows: rows.length,
    detectedColumns,
    sampleRows: rows.slice(0, 5),
    suggestedMapping,
    unmappedColumns,
    rows,
  };
}

function readMappedString(row: Record<string, unknown>, colName: string | undefined): string {
  if (!colName) return '';
  const val = row[colName];
  if (val === null || val === undefined) return '';
  if (Array.isArray(val)) return val.map((v) => String(v ?? '').trim()).filter(Boolean).join(' | ');
  if (typeof val === 'object') return '';
  return String(val).trim();
}

function parseNullableMoney(rawVal: unknown): { value: number | null; malformed: boolean } {
  if (rawVal === null || rawVal === undefined) return { value: null, malformed: false };
  const s = String(rawVal).trim();
  if (!s || /^(n\/?a|tbd|poa|null|none|-)$/i.test(s)) return { value: null, malformed: false };
  const cleaned = s.replace(/[£$€,\s]/g, '');
  const n = Number(cleaned);
  if (!Number.isFinite(n) || n < 0) return { value: null, malformed: true };
  return { value: Math.round(n * 100) / 100, malformed: false };
}

function parseNullableInt(rawVal: unknown): { value: number | null; malformed: boolean } {
  if (rawVal === null || rawVal === undefined) return { value: null, malformed: false };
  const s = String(rawVal).trim();
  if (!s || /^(n\/?a|tbd|unverified|null|none|-)$/i.test(s)) return { value: null, malformed: false };
  const n = Number(s);
  if (!Number.isFinite(n) || n < 0) return { value: null, malformed: true };
  return { value: Math.floor(n), malformed: false };
}

function splitMultiList(rawVal: string): string[] {
  if (!rawVal) return [];
  const sep = rawVal.includes('|') ? '|' : rawVal.includes(';') ? ';' : ',';
  return Array.from(
    new Set(
      rawVal
        .split(sep)
        .map((s) => s.trim())
        .filter(Boolean)
    )
  );
}

function parseOptionValues(optionName: string, optionValue: string): Record<string, string> {
  if (!optionValue) return {};
  if (optionValue.includes(':')) {
    const out: Record<string, string> = {};
    for (const part of optionValue.split('|')) {
      const idx = part.indexOf(':');
      if (idx > 0) {
        const k = part.slice(0, idx).trim();
        const v = part.slice(idx + 1).trim();
        if (k && v) out[k] = v;
      }
    }
    if (Object.keys(out).length > 0) return out;
  }
  return { [optionName || 'Option']: optionValue };
}

function parseImageRights(raw: string): ImageRightsStatus {
  const upper = raw.trim().toUpperCase();
  if (
    upper === 'LICENSED' ||
    upper === 'OWNER_CREATED' ||
    upper === 'SUPPLIER_AUTHORISED' ||
    upper === 'REQUIRES_VERIFICATION' ||
    upper === 'PROHIBITED_UNLICENSED'
  ) {
    return upper;
  }
  return 'REQUIRES_VERIFICATION';
}

function parseSupplierStatus(raw: string): SupplierVerificationStatus | undefined {
  const upper = raw.trim().toUpperCase();
  if (
    upper === 'VERIFIED' ||
    upper === 'PENDING_VERIFICATION' ||
    upper === 'UNVERIFIED' ||
    upper === 'REJECTED'
  ) {
    return upper;
  }
  return undefined;
}

function extractNestedVariants(rawVariants: unknown): RawAcquisitionVariant[] {
  const container =
    Array.isArray(rawVariants)
      ? rawVariants
      : rawVariants && typeof rawVariants === 'object' && 'variant' in (rawVariants as Record<string, unknown>)
        ? (Array.isArray((rawVariants as Record<string, unknown>).variant)
            ? (rawVariants as Record<string, unknown>).variant
            : [(rawVariants as Record<string, unknown>).variant])
        : null;
  if (!Array.isArray(container)) return [];
  return container
    .filter((v): v is Record<string, unknown> => Boolean(v && typeof v === 'object'))
    .map((v) => {
      const price = parseNullableMoney(v.priceGbp ?? v.price_gbp ?? v.price);
      const qty = parseNullableInt(v.inventoryQuantity ?? v.inventory_quantity ?? v.qty ?? v.stock);
      const weight = parseNullableInt(v.weightGrams ?? v.weight_grams ?? v.weight);
      const optionValues =
        v.optionValues && typeof v.optionValues === 'object' && !Array.isArray(v.optionValues)
          ? Object.fromEntries(
              Object.entries(v.optionValues as Record<string, unknown>).map(([k, val]) => [
                k,
                String(val ?? ''),
              ])
            )
          : parseOptionValues(String(v.optionName ?? 'Option'), String(v.optionValue ?? v.variantName ?? 'Standard'));

      return {
        variantExternalId: String(v.variantExternalId ?? v.variant_external_id ?? v.id ?? '').trim(),
        variantName: String(v.variantName ?? v.variant_name ?? v.label ?? v.name ?? '').trim(),
        optionValues,
        sku: String(v.sku ?? '').trim().toUpperCase(),
        supplierReference: String(v.supplierReference ?? v.supplier_reference ?? '').trim(),
        priceGbp: price.value,
        sourceCurrency: String(v.sourceCurrency ?? v.source_currency ?? '').trim().toUpperCase(),
        stockStatus: (String(v.stockStatus ?? v.stock_status ?? '').trim().toUpperCase() || undefined) as RawAcquisitionVariant['stockStatus'],
        inventoryQuantity: qty.value,
        variantImageRef: String(v.variantImageRef ?? v.variant_image_ref ?? '').trim(),
        weightGrams: weight.value,
        dimensions: String(v.dimensions ?? '').trim(),
        active: v.active === false || String(v.active).toLowerCase() === 'false' ? false : true,
        rawSourceMetadata: v,
      };
    })
    .filter((v) => Boolean(v.variantName && v.sku));
}

function extractNestedImages(rawImages: unknown, defaultSourceName: string): RawAcquisitionImage[] {
  const container =
    Array.isArray(rawImages)
      ? rawImages
      : rawImages && typeof rawImages === 'object' && 'image' in (rawImages as Record<string, unknown>)
        ? (Array.isArray((rawImages as Record<string, unknown>).image)
            ? (rawImages as Record<string, unknown>).image
            : [(rawImages as Record<string, unknown>).image])
        : null;
  if (!Array.isArray(container)) return [];
  return container
    .filter((i): i is Record<string, unknown> => Boolean(i && typeof i === 'object'))
    .map((img, idx) => ({
      imageReference: String(img.imageReference ?? img.image_reference ?? `IMG-SRC-${idx + 1}`).trim(),
      imageUrl: String(img.imageUrl ?? img.image_url ?? img.url ?? '').trim(),
      imageRole: (String(img.imageRole ?? img.image_role ?? (idx === 0 ? 'HERO' : 'GALLERY')).trim().toUpperCase() as RawAcquisitionImage['imageRole']),
      displayOrder: idx,
      altText: String(img.altText ?? img.alt_text ?? '').trim(),
      source: String(img.source ?? defaultSourceName).trim(),
      usageRightsStatus: parseImageRights(String(img.usageRightsStatus ?? img.usage_rights_status ?? '')),
      rightsEvidence: String(img.rightsEvidence ?? img.rights_evidence ?? '').trim(),
      variantSkuRef: String(img.variantSkuRef ?? img.variant_sku_ref ?? '').trim().toUpperCase(),
    }))
    .filter((i) => Boolean(i.imageUrl || i.imageReference));
}

export function mapSupplierRowsToRecords(params: {
  format: SupplierFeedFormat;
  rows: Array<Record<string, unknown>>;
  mapping: ColumnMappingConfig;
  sourceName: string;
  sourceUrl?: string;
  defaultSupplierName?: string;
}): MappedSupplierFeedResult {
  const { format, rows, mapping, sourceName, sourceUrl, defaultSupplierName } = params;

  const detectedCols = new Set<string>();
  for (const r of rows) {
    for (const k of Object.keys(r)) detectedCols.add(k);
  }
  const mappedColSet = new Set(Object.values(mapping).filter(Boolean));
  const structuralKeys = new Set(['variants', 'images', 'specifications', 'attributes', 'optionValues']);
  const unmappedColumns = Array.from(detectedCols).filter(
    (c) => !mappedColSet.has(c) && !structuralKeys.has(c)
  );

  const validationErrors: RowMappingValidationError[] = [];
  const groupedRecords = new Map<string, RawAcquisitionRecord>();
  const singleRecords: RawAcquisitionRecord[] = [];

  for (let i = 0; i < rows.length; i++) {
    const rowNum = i + 1;
    const row = rows[i];

    const productName = readMappedString(row, mapping.productName);
    const parentProductRef = readMappedString(row, mapping.parentProductRef);
    const proposedSku = readMappedString(row, mapping.proposedSku).toUpperCase();
    const originalSourceRef =
      readMappedString(row, mapping.originalSourceRef) ||
      (proposedSku ? `FEED-${proposedSku}-R${rowNum}` : '');
    const primaryCategory = readMappedString(row, mapping.primaryCategory);

    // Collect every unmapped/extra column so ZERO source attributes are lost
    const rowRawMeta: Record<string, unknown> = { sourceRowNumber: rowNum };
    for (const col of unmappedColumns) {
      const val = row[col];
      if (val !== undefined && val !== '') {
        rowRawMeta[col] = val;
      }
    }

    const rowErrors: string[] = [];
    if (!productName) rowErrors.push('Missing mapped productName.');
    if (!originalSourceRef) rowErrors.push('Missing mapped originalSourceRef.');
    if (!proposedSku) rowErrors.push('Missing mapped proposedSku.');
    if (!primaryCategory) rowErrors.push('Missing mapped primaryCategory.');

    const parsedSourcePrice = parseNullableMoney(row[mapping.sourcePrice ?? '']);
    const parsedProposedGbp = parseNullableMoney(row[mapping.proposedGbpPrice ?? '']);
    const parsedOrigPrice = parseNullableMoney(row[mapping.originalPrice ?? '']);
    const parsedDiscPrice = parseNullableMoney(row[mapping.discountedPrice ?? '']);
    const parsedVariantPrice = parseNullableMoney(row[mapping.variantPriceGbp ?? '']);
    const parsedVariantQty = parseNullableInt(row[mapping.variantStockQty ?? '']);
    const parsedWeight = parseNullableInt(row[mapping.variantWeightGrams ?? '']);

    if (parsedSourcePrice.malformed) rowErrors.push(`Malformed sourcePrice on row ${rowNum}.`);
    if (parsedProposedGbp.malformed) rowErrors.push(`Malformed proposedGbpPrice on row ${rowNum}.`);
    if (parsedVariantPrice.malformed) rowErrors.push(`Malformed variantPriceGbp on row ${rowNum}.`);
    if (parsedVariantQty.malformed) rowErrors.push(`Malformed variantStockQty on row ${rowNum}.`);

    if (rowErrors.length > 0) {
      validationErrors.push({
        rowNumber: rowNum,
        sourceReference: originalSourceRef || `ROW-${rowNum}`,
        sku: proposedSku || undefined,
        error: rowErrors.join(' '),
      });
      continue;
    }

    const sourceCurrency = readMappedString(row, mapping.sourceCurrency).toUpperCase();
    const variantSku = readMappedString(row, mapping.variantSku).toUpperCase();
    const variantName = readMappedString(row, mapping.variantName);
    const optionName = readMappedString(row, mapping.variantOptionName);
    const optionValue = readMappedString(row, mapping.variantOptionValue);

    const rowVariants: RawAcquisitionVariant[] = extractNestedVariants(row.variants);
    if (variantSku || variantName) {
      const vSku = variantSku || proposedSku;
      const vPriceGbp =
        parsedVariantPrice.value !== null
          ? parsedVariantPrice.value
          : sourceCurrency === 'GBP'
            ? parsedProposedGbp.value ?? parsedSourcePrice.value
            : null;

      rowVariants.push({
        variantExternalId: readMappedString(row, mapping.variantExternalId),
        variantName: variantName || optionValue || 'Standard',
        optionValues: parseOptionValues(optionName, optionValue || variantName),
        sku: vSku,
        supplierReference: readMappedString(row, mapping.variantSupplierRef),
        priceGbp: vPriceGbp,
        sourceCurrency,
        stockStatus:
          (readMappedString(row, mapping.variantStockStatus).toUpperCase() as RawAcquisitionVariant['stockStatus']) ||
          (parsedVariantQty.value !== null
            ? parsedVariantQty.value > 0
              ? 'IN_STOCK'
              : 'OUT_OF_STOCK'
            : 'UNVERIFIED'),
        inventoryQuantity: parsedVariantQty.value,
        variantImageRef: readMappedString(row, mapping.variantImageRef),
        weightGrams: parsedWeight.value,
        dimensions: readMappedString(row, mapping.variantDimensions),
        active: true,
        rawSourceMetadata: rowRawMeta,
      });
    }

    const rowImages: RawAcquisitionImage[] = extractNestedImages(row.images, sourceName);
    const imgUrlRaw = readMappedString(row, mapping.imageUrl);
    const imgRefRaw = readMappedString(row, mapping.imageReference);
    if (imgUrlRaw) {
      const urls = splitMultiList(imgUrlRaw);
      urls.forEach((u, idx) => {
        rowImages.push({
          imageReference: imgRefRaw ? (urls.length > 1 ? `${imgRefRaw}-${idx + 1}` : imgRefRaw) : `IMG-${proposedSku}-${idx + 1}`,
          imageUrl: u,
          imageRole:
            (readMappedString(row, mapping.imageRole).toUpperCase() as RawAcquisitionImage['imageRole']) ||
            (idx === 0 ? 'HERO' : 'GALLERY'),
          displayOrder: rowImages.length,
          altText: readMappedString(row, mapping.imageAltText) || productName,
          source: sourceName,
          usageRightsStatus: parseImageRights(readMappedString(row, mapping.usageRightsStatus)),
          rightsEvidence: readMappedString(row, mapping.rightsEvidence),
          variantSkuRef: variantSku || '',
        });
      });
    }

    const buildRecord = (): RawAcquisitionRecord => ({
      productName,
      brand: readMappedString(row, mapping.brand),
      productType: readMappedString(row, mapping.productType) || primaryCategory,
      parentProductRef,
      proposedSlug: readMappedString(row, mapping.proposedSlug),
      proposedSku,
      supplierProductRef: readMappedString(row, mapping.supplierProductRef),
      originalSourceRef,
      sourceUrl: readMappedString(row, mapping.sourceUrl) || sourceUrl || '',
      sourceName,
      primaryCategory,
      subcategory: readMappedString(row, mapping.subcategory),
      additionalCategories: splitMultiList(readMappedString(row, mapping.additionalCategories)),
      tags: splitMultiList(readMappedString(row, mapping.tags)),
      collections: splitMultiList(readMappedString(row, mapping.collections)),
      attributes:
        row.attributes && typeof row.attributes === 'object' && !Array.isArray(row.attributes)
          ? (row.attributes as Record<string, string>)
          : {},
      authorisedSourceDescription: readMappedString(row, mapping.authorisedSourceDescription),
      originalFactualInfo: readMappedString(row, mapping.originalFactualInfo),
      storefrontDescription: readMappedString(row, mapping.storefrontDescription),
      shortDescription: readMappedString(row, mapping.shortDescription),
      fullDescription: readMappedString(row, mapping.fullDescription),
      keyFeatures: splitMultiList(readMappedString(row, mapping.keyFeatures)),
      specifications:
        row.specifications && typeof row.specifications === 'object' && !Array.isArray(row.specifications)
          ? (row.specifications as Record<string, string>)
          : {},
      ingredientsAndComposition: readMappedString(row, mapping.ingredientsAndComposition),
      usageOrCareInstructions: readMappedString(row, mapping.usageOrCareInstructions),
      warnings: readMappedString(row, mapping.warnings),
      storageInfo: readMappedString(row, mapping.storageInfo),
      additionalNotes: readMappedString(row, mapping.additionalNotes),
      variants: rowVariants,
      sourcePrice: parsedSourcePrice.value,
      sourceCurrency,
      originalPrice: parsedOrigPrice.value,
      discountedPrice: parsedDiscPrice.value,
      proposedGbpPrice:
        parsedProposedGbp.value !== null
          ? parsedProposedGbp.value
          : sourceCurrency === 'GBP'
            ? parsedSourcePrice.value
            : null,
      images: rowImages,
      supplierName: readMappedString(row, mapping.supplierName) || defaultSupplierName || '',
      supplierWebsite: readMappedString(row, mapping.supplierWebsite),
      supplierContactRef: readMappedString(row, mapping.supplierContactRef),
      supportingDocumentation: readMappedString(row, mapping.supportingDocumentation),
      sourceVerificationStatus: parseSupplierStatus(
        readMappedString(row, mapping.sourceVerificationStatus)
      ),
      seoTitle: readMappedString(row, mapping.seoTitle),
      metaDescription: readMappedString(row, mapping.metaDescription),
      canonicalUrl: readMappedString(row, mapping.canonicalUrl),
      legalEligibilityDossierRef: readMappedString(row, mapping.legalEligibilityDossierRef),
      isFixture: false,
      rawSourceMetadata: {
        ...rowRawMeta,
        sourceFormat: format,
      },
    });

    if (parentProductRef) {
      const existingParent = groupedRecords.get(parentProductRef);
      if (existingParent) {
        existingParent.variants = [...(existingParent.variants ?? []), ...rowVariants];
        for (const img of rowImages) {
          if (!existingParent.images?.some((e) => e.imageUrl === img.imageUrl && e.variantSkuRef === img.variantSkuRef)) {
            existingParent.images = [...(existingParent.images ?? []), img];
          }
        }
        const prevMeta = (existingParent.rawSourceMetadata ?? {}) as Record<string, unknown>;
        const prevRows = Array.isArray(prevMeta.childSourceRows) ? prevMeta.childSourceRows : [];
        existingParent.rawSourceMetadata = {
          ...prevMeta,
          childSourceRows: [...prevRows, rowRawMeta],
        };
      } else {
        groupedRecords.set(parentProductRef, buildRecord());
      }
    } else {
      singleRecords.push(buildRecord());
    }
  }

  const mappedRecords = [...Array.from(groupedRecords.values()), ...singleRecords];
  const variantsCount = mappedRecords.reduce((acc, rec) => acc + (rec.variants?.length ?? 0), 0);
  const imagesCount = mappedRecords.reduce((acc, rec) => acc + (rec.images?.length ?? 0), 0);
  const categorySet = new Set(mappedRecords.map((r) => r.primaryCategory).filter(Boolean));

  return {
    format,
    sourceRowsCount: rows.length,
    mappedRecords,
    parentProductsCount: mappedRecords.length,
    variantsCount,
    imagesCount,
    categoriesCount: categorySet.size,
    validationErrors,
    unmappedColumns,
    appliedMapping: mapping,
  };
}
