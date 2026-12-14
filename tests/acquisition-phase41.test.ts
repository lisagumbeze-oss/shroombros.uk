import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import ExcelJS from 'exceljs';
import { screenAcquisitionEligibility } from '../src/acquisition/eligibility.ts';
import {
  mapPrintfulProductToAcquisitionRecord,
  mapWellcomeWorkToAcquisitionRecord,
  resolveWellcomeIiifImageUrl,
} from '../src/acquisition/liveSources.ts';
import { normalizeAcquisitionRecord } from '../src/acquisition/normalizer.ts';
import {
  inspectSupplierSource,
  mapSupplierRowsToRecords,
} from '../src/acquisition/supplierParser.ts';
import { createApp } from '../src/server/app.ts';
import type { SessionResolverAdapter, VerifiedServerPrincipal } from '../src/server/authRbac.ts';
import { runAcquisitionImportBatch } from '../src/server/repositories/acquisitionRepository.ts';
import {
  validateAdminProductPayload,
  validateLiveDiscoverPayload,
  validateProductStatusTogglePayload,
  validateSupplierFileImportPayload,
  validateSupplierFileInspectPayload,
} from '../src/server/validation.ts';
import type { UserRole } from '../src/shared/types.ts';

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
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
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

// 1. CSV parsing + configurable mapping + unmapped rawSourceMetadata preservation
test('parses UTF-8 BOM CSV with custom mapping and preserves unmapped source attributes in rawSourceMetadata', async () => {
  const csvContent =
    '\uFEFFItem Title,Master SKU,Vendor ID,Department,Custom Origin Note,Wholesale Price,Currency,Qty\n' +
    'Lancashire Field Apron,SB-SUP-APR-01,SRC-APR-1,Apparel,Woven in Burnley,32.50,GBP,15\n' +
    'Ceramic Pour-Over Dripper,SB-SUP-DRP-02,SRC-DRP-2,Homeware,Kiln Batch B,POA,EUR,\n';

  const inspected = await inspectSupplierSource({
    fileName: 'pennine-merch.csv',
    buffer: Buffer.from(csvContent, 'utf8'),
  });

  assert.equal(inspected.format, 'CSV');
  assert.equal(inspected.totalSourceRows, 2);
  assert.ok(inspected.detectedColumns.includes('Custom Origin Note'));

  const mapped = mapSupplierRowsToRecords({
    format: inspected.format,
    rows: inspected.rows,
    mapping: {
      productName: 'Item Title',
      proposedSku: 'Master SKU',
      originalSourceRef: 'Vendor ID',
      primaryCategory: 'Department',
      sourcePrice: 'Wholesale Price',
      sourceCurrency: 'Currency',
      variantStockQty: 'Qty',
      variantName: 'Item Title',
      variantSku: 'Master SKU',
    },
    sourceName: 'Pennine CSV Sheet',
    defaultSupplierName: 'Pennine Heritage Textiles Ltd',
  });

  assert.equal(mapped.validationErrors.length, 0);
  assert.equal(mapped.parentProductsCount, 2);
  assert.equal(mapped.mappedRecords[0].proposedGbpPrice, 32.5);
  assert.equal(mapped.mappedRecords[0].rawSourceMetadata?.['Custom Origin Note'], 'Woven in Burnley');
  // Second row had POA / EUR — must NEVER invent GBP price or stock
  assert.equal(mapped.mappedRecords[1].sourcePrice, null);
  assert.equal(mapped.mappedRecords[1].proposedGbpPrice, null);
  assert.equal(mapped.mappedRecords[1].variants?.[0]?.inventoryQuantity, null);

  const norm1 = normalizeAcquisitionRecord(mapped.mappedRecords[0]);
  assert.equal(norm1.ok, true);
  assert.equal(norm1.record?.rawSourceMetadata['Custom Origin Note'], 'Woven in Burnley');
  assert.equal(norm1.record?.workflowState, 'PENDING_REVIEW');
  assert.equal(norm1.record?.publicationBlocked, true);
});

// 2. XLSX workbook parsing + Parent-Child multi-row variant grouping
test('parses XLSX spreadsheet and groups child rows into single parent with multiple preserved variants', async () => {
  const wb = new ExcelJS.Workbook();
  const sheet = wb.addWorksheet('Supplier Feed');
  sheet.addRow([
    'product_name',
    'parent_product_ref',
    'proposed_sku',
    'original_source_ref',
    'primary_category',
    'subcategory',
    'variant_name',
    'variant_sku',
    'variant_option_name',
    'variant_option_value',
    'variant_price_gbp',
    'variant_stock_qty',
    'source_currency',
    'season_tag',
  ]);
  sheet.addRow([
    'Organic Hemp Crew Tee',
    'GRP-TEE-01',
    'SB-TEE-100',
    'XLSX-TEE-100-S',
    'Apparel',
    'Tees',
    'Small Forest',
    'SB-TEE-100-S',
    'Size',
    'S',
    28.0,
    10,
    'GBP',
    'AW26',
  ]);
  sheet.addRow([
    'Organic Hemp Crew Tee',
    'GRP-TEE-01',
    'SB-TEE-100',
    'XLSX-TEE-100-M',
    'Apparel',
    'Tees',
    'Medium Forest',
    'SB-TEE-100-M',
    'Size',
    'M',
    28.0,
    '',
    'GBP',
    'AW26',
  ]);

  const xlsxBuf = Buffer.from(await wb.xlsx.writeBuffer());
  const inspected = await inspectSupplierSource({
    fileName: 'mill-feed.xlsx',
    buffer: xlsxBuf,
  });

  assert.equal(inspected.format, 'XLSX');
  assert.equal(inspected.totalSourceRows, 2);

  const mapped = mapSupplierRowsToRecords({
    format: inspected.format,
    rows: inspected.rows,
    mapping: inspected.suggestedMapping,
    sourceName: 'EU Knitwear XLSX',
  });

  assert.equal(mapped.sourceRowsCount, 2);
  assert.equal(mapped.parentProductsCount, 1);
  assert.equal(mapped.variantsCount, 2);
  assert.equal(mapped.mappedRecords[0].variants?.length, 2);
  assert.equal(mapped.mappedRecords[0].variants?.[0]?.sku, 'SB-TEE-100-S');
  assert.equal(mapped.mappedRecords[0].variants?.[0]?.inventoryQuantity, 10);
  assert.equal(mapped.mappedRecords[0].variants?.[1]?.sku, 'SB-TEE-100-M');
  assert.equal(mapped.mappedRecords[0].variants?.[1]?.inventoryQuantity, null);
  assert.equal(mapped.mappedRecords[0].rawSourceMetadata?.['season_tag'], 'AW26');
});

// 3. XML parsing + XXE / DOCTYPE security rejection
test('parses valid XML supplier feed and rejects DOCTYPE/ENTITY XXE injection attempts', async () => {
  const maliciousXml = `<?xml version="1.0"?>
<!DOCTYPE foo [ <!ENTITY xxe SYSTEM "file:///etc/passwd"> ]>
<catalogue><product><product_name>&xxe;</product_name></product></catalogue>`;

  await assert.rejects(
    () =>
      inspectSupplierSource({
        fileName: 'evil.xml',
        buffer: Buffer.from(maliciousXml, 'utf8'),
      }),
    /DOCTYPE and external ENTITY declarations are prohibited/i
  );

  const validXml = `<?xml version="1.0" encoding="UTF-8"?>
<catalogue>
  <products>
    <product>
      <product_name>Botanical Brass Bookmark</product_name>
      <proposed_sku>SB-XML-BMK-01</proposed_sku>
      <original_source_ref>XML-BMK-01</original_source_ref>
      <primary_category>Stationery</primary_category>
      <source_price>14.00</source_price>
      <source_currency>GBP</source_currency>
      <extra_material_note>Etched recycled brass</extra_material_note>
    </product>
    <product>
      <product_name>Psilocybin Extract Capsules</product_name>
      <proposed_sku>SB-XML-BLK-99</proposed_sku>
      <original_source_ref>XML-BLK-99</original_source_ref>
      <primary_category>Gifting</primary_category>
      <source_price>40.00</source_price>
      <source_currency>GBP</source_currency>
    </product>
  </products>
</catalogue>`;

  const inspected = await inspectSupplierSource({
    fileName: 'valid-feed.xml',
    buffer: Buffer.from(validXml, 'utf8'),
  });
  assert.equal(inspected.format, 'XML');
  assert.equal(inspected.totalSourceRows, 2);

  const mapped = mapSupplierRowsToRecords({
    format: inspected.format,
    rows: inspected.rows,
    mapping: inspected.suggestedMapping,
    sourceName: 'Bristol Press XML',
  });

  assert.equal(mapped.parentProductsCount, 2);
  assert.equal(mapped.mappedRecords[0].rawSourceMetadata?.['extra_material_note'], 'Etched recycled brass');

  // Dry-run import must exclude controlled drug product cleanly and emit full 18 metrics
  const dryOutcome = await runAcquisitionImportBatch({
    sourceName: 'Bristol Press XML',
    sourceFormat: mapped.format,
    sourceRowsCount: mapped.sourceRowsCount,
    records: mapped.mappedRecords,
    actor: null,
    dryRun: true,
  });

  assert.equal(dryOutcome.dryRun, true);
  assert.equal(dryOutcome.metrics.sourceFormat, 'XML');
  assert.equal(dryOutcome.metrics.sourceRowsCount, 2);
  assert.equal(dryOutcome.metrics.parentProducts, 2);
  assert.equal(dryOutcome.metrics.eligibleProductRecords, 1);
  assert.equal(dryOutcome.recordsRestrictedExcluded, 1);
  assert.equal(dryOutcome.metrics.databasePersistenceVerified, false);
  assert.equal(dryOutcome.previewRecords.length, 2);
});

// 4. JSON parsing, malformed row validation error reporting & atomic rollback
test('reports malformed rows accurately and respects atomicRollbackOnError', async () => {
  const jsonFeed = JSON.stringify({
    products: [
      {
        productName: 'Good Canvas Pouch',
        proposedSku: 'SB-JSON-PCH-1',
        originalSourceRef: 'JSON-PCH-1',
        primaryCategory: 'Carry Goods',
        sourcePrice: 19.5,
        sourceCurrency: 'GBP',
      },
      {
        productName: '',
        proposedSku: 'SB-BAD-ROW',
        originalSourceRef: 'JSON-BAD-2',
        primaryCategory: 'Carry Goods',
      },
    ],
  });

  const inspected = await inspectSupplierSource({
    fileName: 'supplier.json',
    buffer: Buffer.from(jsonFeed, 'utf8'),
  });
  const mapped = mapSupplierRowsToRecords({
    format: inspected.format,
    rows: inspected.rows,
    mapping: inspected.suggestedMapping,
    sourceName: 'JSON Feed',
  });

  assert.equal(mapped.parentProductsCount, 1);
  assert.equal(mapped.validationErrors.length, 1);
  assert.equal(mapped.validationErrors[0].rowNumber, 2);

  const rolledBackOutcome = await runAcquisitionImportBatch({
    sourceName: 'JSON Feed',
    sourceFormat: mapped.format,
    sourceRowsCount: mapped.sourceRowsCount,
    preMappingErrors: mapped.validationErrors.map((e) => ({
      sourceReference: `Row ${e.rowNumber} (${e.sourceReference})`,
      sku: e.sku,
      error: e.error,
    })),
    records: mapped.mappedRecords,
    actor: null,
    dryRun: false,
    atomicRollbackOnError: true,
  });

  assert.equal(rolledBackOutcome.ok, false);
  assert.equal(rolledBackOutcome.rolledBack, true);
  assert.equal(rolledBackOutcome.metrics.validationErrorsCount, 1);
  assert.equal(rolledBackOutcome.metrics.databasePersistenceVerified, false);
});

// 5. Validation + HTTP RBAC for /inspect-file & /import-file
test('enforces payload validation and strict RBAC on supplier file inspect and import endpoints', async () => {
  const csvB64 = Buffer.from(
    'product_name,proposed_sku,original_source_ref,primary_category,source_price,source_currency\nStudio Notebook,SB-NB-01,SRC-NB-01,Stationery,16.00,GBP\n',
    'utf8'
  ).toString('base64');

  const badVal = validateSupplierFileInspectPayload({ fileName: '', fileContentBase64: '' });
  assert.equal(badVal.valid, false);

  const badMapVal = validateSupplierFileImportPayload({
    fileName: 'feed.csv',
    fileContentBase64: csvB64,
    columnMapping: { nonexistentTargetField: 'col1' },
  });
  assert.equal(badMapVal.valid, false);

  // Unauthenticated fails closed (401)
  await withTestServer(makeMockResolver(null, false), async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/admin/acquisition/inspect-file`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fileName: 'feed.csv', fileContentBase64: csvB64 }),
    });
    assert.equal(res.status, 401);
  });

  // COMPLIANCE_REVIEWER denied file upload/import (403)
  await withTestServer(makeMockResolver('COMPLIANCE_REVIEWER', true), async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/admin/acquisition/import-file`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fileName: 'feed.csv',
        fileContentBase64: csvB64,
        sourceName: 'Test Feed',
        dryRun: true,
      }),
    });
    assert.equal(res.status, 403);
  });

  // CATALOGUE_MANAGER can inspect and dry-run import CSV
  await withTestServer(makeMockResolver('CATALOGUE_MANAGER', true), async (baseUrl) => {
    const inspectRes = await fetch(`${baseUrl}/api/admin/acquisition/inspect-file`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fileName: 'feed.csv', fileContentBase64: csvB64 }),
    });
    assert.equal(inspectRes.status, 200);
    const inspected = (await inspectRes.json()) as { format: string; totalSourceRows: number };
    assert.equal(inspected.format, 'CSV');
    assert.equal(inspected.totalSourceRows, 1);

    const dryImportRes = await fetch(`${baseUrl}/api/admin/acquisition/import-file`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fileName: 'feed.csv',
        fileContentBase64: csvB64,
        sourceName: 'Supplier CSV Feed',
        dryRun: true,
      }),
    });
    assert.equal(dryImportRes.status, 200);
    const dryBody = (await dryImportRes.json()) as {
      ok: boolean;
      dryRun: boolean;
      metrics: { sourceRowsCount: number; parentProducts: number };
    };
    assert.equal(dryBody.ok, true);
    assert.equal(dryBody.dryRun, true);
    assert.equal(dryBody.metrics.sourceRowsCount, 1);
    assert.equal(dryBody.metrics.parentProducts, 1);
  });
});

// 6. Simple Catalogue Import — eligibility screening for lawful merch vs ingestibles vs controlled drugs
test('clears ordinary mushroom/botanical physical merchandise while holding ingestibles and blocking controlled terms', () => {
  const apparelResult = screenAcquisitionEligibility({
    productName: 'Botanical Amanita Hoodie',
    proposedSku: 'SB-T-HD-01',
    originalSourceRef: 'TEST-HD-01',
    primaryCategory: 'Apparel',
    subcategory: 'Hoodies',
    authorisedSourceDescription: 'Heavyweight organic cotton pullover embroidered hoodie.',
    ingredientsAndComposition: '85% organic combed cotton, 15% recycled polyester. Non-ingestible garment.',
  });
  assert.equal(apparelResult.outcome, 'ELIGIBLE_FOR_STAGING');
  assert.equal(apparelResult.complianceStatus, 'CLEARED_LAWFUL_MERCHANDISE');
  assert.equal(apparelResult.isOrdinaryLawfulMerch, true);

  const artResult = screenAcquisitionEligibility({
    productName: 'Agaricus campestris botanical watercolour print',
    proposedSku: 'SB-T-ART-02',
    originalSourceRef: 'TEST-ART-02',
    primaryCategory: 'Art & Prints',
    subcategory: 'Botanical Illustrations',
    authorisedSourceDescription: '19th-century archival mycology plate.',
    ingredientsAndComposition: 'Archival pigment ink on cotton museum paper.',
  });
  assert.equal(artResult.outcome, 'ELIGIBLE_FOR_STAGING');
  assert.equal(artResult.complianceStatus, 'CLEARED_LAWFUL_MERCHANDISE');

  const supplementResult = screenAcquisitionEligibility({
    productName: 'Mushroom Extract Gummies',
    proposedSku: 'SB-T-GUM-03',
    originalSourceRef: 'TEST-GUM-03',
    primaryCategory: 'Gifting',
    authorisedSourceDescription: 'Daily functional mushroom extract gummies.',
    ingredientsAndComposition: 'Pectin, lion mane extract, vitamin B12.',
  });
  assert.equal(supplementResult.outcome, 'NEEDS_LEGAL_EVIDENCE');
  assert.equal(supplementResult.complianceStatus, 'NEEDS_LEGAL_EVIDENCE');
  assert.equal(supplementResult.isOrdinaryLawfulMerch, false);

  const controlledResult = screenAcquisitionEligibility({
    productName: 'Psilocybin Research Kit',
    proposedSku: 'SB-T-BLK-04',
    originalSourceRef: 'TEST-BLK-04',
    primaryCategory: 'Homeware',
    authorisedSourceDescription: 'Contains psilocybin reference.',
  });
  assert.equal(controlledResult.outcome, 'RESTRICTED_EXCLUDED');
  assert.equal(controlledResult.complianceStatus, 'RESTRICTED_EXCLUDED_SCREENING');
  assert.equal(controlledResult.isOrdinaryLawfulMerch, false);
});

// 7. Live UK/EU source mappers preserve nullable pricing and IIIF/variant structure without fabrication
test('maps Wellcome and Printful payloads cleanly without inventing GBP prices or SKUs', () => {
  assert.equal(
    resolveWellcomeIiifImageUrl('https://iiif.wellcomecollection.org/image/abc123/info.json'),
    'https://iiif.wellcomecollection.org/image/abc123/full/1000,/0/default.jpg'
  );

  const wellcomeMapped = mapWellcomeWorkToAcquisitionRecord({
    id: 'w12345ab',
    title: 'Boletus edulis (Penny Bun)',
    description: 'Watercolour botanical study of woodland fungi.',
    workType: { label: 'Pictures' },
    thumbnail: {
      url: 'https://iiif.wellcomecollection.org/image/b123.jpg/info.json',
      license: { id: 'pdm', label: 'Public Domain Mark 1.0', url: 'https://creativecommons.org/publicdomain/mark/1.0/' },
    },
    subjects: [{ label: 'Fungi' }, { label: 'Watercolours' }],
  });

  assert.ok(wellcomeMapped);
  assert.equal(wellcomeMapped.proposedGbpPrice, null);
  assert.equal(wellcomeMapped.primaryCategory, 'Art & Prints');
  assert.equal(wellcomeMapped.variants?.length, 0);
  assert.equal(
    wellcomeMapped.images?.[0]?.imageUrl,
    'https://iiif.wellcomecollection.org/image/b123.jpg/full/1000,/0/default.jpg'
  );
  assert.equal(wellcomeMapped.images?.[0]?.usageRightsStatus, 'LICENSED');
  assert.equal(wellcomeMapped.specifications?.['Image Licence'], 'Public Domain Mark 1.0');

  const printfulMapped = mapPrintfulProductToAcquisitionRecord(
    {
      product: {
        id: 456,
        brand: 'Stanley/Stella',
        model: 'Unisex Organic Cotton T-Shirt',
        description: 'GOTS-certified organic ringspun combed cotton tee.',
        image: 'https://files.cdn.printful.com/products/456/product_1.jpg',
        currency: 'USD',
        origin_country: 'BD',
      },
      variants: [
        {
          id: 11859,
          name: 'Unisex Organic Cotton T-Shirt (Black / M)',
          size: 'M',
          color: 'Black',
          image: 'https://files.cdn.printful.com/products/456/var_1.jpg',
          price: '16.50',
          in_stock: true,
        },
        {
          id: 11860,
          name: 'Unisex Organic Cotton T-Shirt (Forest / L)',
          size: 'L',
          color: 'Forest',
          image: 'https://files.cdn.printful.com/products/456/var_2.jpg',
          price: '16.50',
          in_stock: true,
        },
      ],
    },
    { category: 'Apparel', subcategory: 'T-Shirts', productType: 'Apparel' }
  );

  assert.ok(printfulMapped);
  assert.equal(printfulMapped.sourceCurrency, 'USD');
  assert.equal(printfulMapped.sourcePrice, 16.5);
  assert.equal(printfulMapped.proposedGbpPrice, null);
  assert.equal(printfulMapped.variants?.length, 2);
  assert.equal(printfulMapped.images?.[0]?.usageRightsStatus, 'SUPPLIER_AUTHORISED');
  assert.equal('Supplier Base Cost (USD)' in (printfulMapped.specifications ?? {}), false);
  assert.equal('Supplier Catalog ID' in (printfulMapped.specifications ?? {}), false);
});

// 8. Admin product nullable pricing, variant deduplication, status toggle & live discovery RBAC
test('validates Price-on-Enquiry admin payloads and enforces OWNER_ADMIN RBAC for direct publish and delete', async () => {
  const enquiryValidation = validateAdminProductPayload({
    name: 'Wellcome Boletus Watercolour Print',
    slug: 'wellcome-boletus-print',
    sku: 'SB-WC-BOLETUS-01',
    categoryId: '11111111-1111-1111-1111-111111111111',
    subtitle: 'Archival botanical print edition.',
    description: 'High-resolution archival giclee print produced from an open-licensed botanical plate.',
    materialsAndComposition: 'Cotton rag museum paper and archival pigment inks.',
    enquiryOnly: true,
    priceGbp: null,
    variants: [],
  });
  assert.equal(enquiryValidation.valid, true);
  assert.equal(enquiryValidation.data?.enquiryOnly, true);
  assert.equal(enquiryValidation.data?.priceGbp, null);

  const dupVariantCheck = validateAdminProductPayload({
    name: 'Botanical Organic Hoodie',
    slug: 'botanical-organic-hoodie',
    sku: 'SB-HD-01',
    categoryId: '11111111-1111-1111-1111-111111111111',
    subtitle: 'Organic fleece hoodie.',
    description: 'Heavyweight 350gsm organic cotton fleece sweatshirt with botanical embroidery.',
    materialsAndComposition: '85% organic cotton, 15% recycled polyester.',
    priceGbp: 48,
    variants: [
      { sku: 'SB-HD-01-S', label: 'Small', quantity: 5, availability: 'IN_STOCK' },
      { sku: 'SB-HD-01-S', label: 'Medium', quantity: 5, availability: 'IN_STOCK' },
    ],
  });
  assert.equal(dupVariantCheck.valid, false);

  assert.equal(validateProductStatusTogglePayload({ active: false }).valid, true);
  assert.equal(validateLiveDiscoverPayload({ includeWellcome: false, includePrintful: false }).valid, false);

  await withTestServer(makeMockResolver(null, false), async (baseUrl) => {
    const statusRes = await fetch(
      `${baseUrl}/api/admin/products/11111111-1111-1111-1111-111111111111/status`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: false }),
      }
    );
    assert.equal(statusRes.status, 401);

    const discoverRes = await fetch(`${baseUrl}/api/admin/acquisition/discover-live`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dryRun: true }),
    });
    assert.equal(discoverRes.status, 401);
  });

  await withTestServer(makeMockResolver('CATALOGUE_MANAGER', true), async (baseUrl) => {
    const autoPublishDiscover = await fetch(`${baseUrl}/api/admin/acquisition/discover-live`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ includeWellcome: true, includePrintful: false, dryRun: false, autoPublish: true }),
    });
    assert.equal(autoPublishDiscover.status, 403);

    const publishNowCreate = await fetch(`${baseUrl}/api/admin/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Forbidden Publish Product',
        slug: 'forbidden-publish-product',
        sku: 'SB-TEST-403',
        categoryId: '11111111-1111-1111-1111-111111111111',
        subtitle: 'Organic cotton tote.',
        description: 'Heavyweight unbleached organic cotton canvas bag.',
        materialsAndComposition: '100% organic cotton canvas.',
        priceGbp: 18,
        publishNow: true,
        variants: [],
      }),
    });
    assert.equal(publishNowCreate.status, 403);

    const deleteProduct = await fetch(
      `${baseUrl}/api/admin/products/11111111-1111-1111-1111-111111111111`,
      {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: 'Unauthorized delete check' }),
      }
    );
    assert.equal(deleteProduct.status, 403);
  });
});
