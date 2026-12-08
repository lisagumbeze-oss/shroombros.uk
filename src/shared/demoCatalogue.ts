import type { PublicProduct } from './types.ts';

/**
 * Public Storefront Fallback Catalogue — Shroom Bros UK (Phase 1 Demo).
 *
 * Strictly contains ONLY non-controlled demonstration merchandise projections
 * with zero internal reviewer identities, compliance notes, or staging records.
 */
export const PUBLIC_DEMO_PRODUCTS: PublicProduct[] = [
  {
    id: 'demo-merch-001',
    slug: 'botanical-field-canvas-tote',
    sku: 'SB-MERCH-TOTE-001',
    name: 'Botanical Field Canvas Tote',
    subtitle: 'Heavyweight unbleached organic cotton carryall (Demo Item)',
    category: 'Carry Goods',
    description:
      'Demonstration retail listing: A structured everyday tote woven from 420gsm unbleached organic cotton canvas, screen-printed with water-based deep forest botanical line work. Designed to showcase Shroom Bros UK apparel and carry-goods layout geometry.',
    details: [
      '420gsm GOTS-certified unbleached organic cotton canvas',
      'Reinforced gusseted base and internal slip pocket',
      'Water-based forest green botanical illustration',
      'Dimensions: 39cm × 36cm × 12cm (demonstration spec)',
    ],
    materialsAndComposition:
      '100% unbleached organic cotton canvas; water-based pigment ink. Non-ingestible textile merchandise.',
    currency: 'GBP',
    priceGbp: 24.0,
    salePriceGbp: null,
    images: [
      {
        id: 'img-tote-1',
        url: '/src/assets/images/merch_canvas_tote_1796660643895.jpg',
        alt: 'Heavyweight unbleached organic cotton canvas tote bag with forest green botanical line art on travertine stone',
        aspectRatio: '4:3',
        isPrimary: true,
      },
    ],
    variants: [
      {
        id: 'var-tote-natural',
        sku: 'SB-MERCH-TOTE-001-NAT',
        label: 'Natural Unbleached',
        optionName: 'Colourway',
        optionValue: 'Natural Unbleached',
        priceGbp: 24.0,
        salePriceGbp: null,
        inventoryQuantity: 18,
        availability: 'DEMO_ONLY',
      },
    ],
    inventory: {
      totalQuantity: 18,
      lowStockThreshold: 5,
      trackInventory: true,
      availability: 'DEMO_ONLY',
    },
    searchMetadata: {
      keywords: ['tote', 'canvas', 'cotton', 'bag', 'carry goods', 'botanical', 'merchandise'],
      tags: ['Demo Merchandise', 'Organic Cotton'],
      materialSummary: '100% Organic Cotton Canvas',
      searchableText:
        'Botanical Field Canvas Tote Carry Goods SB-MERCH-TOTE-001 unbleached organic cotton bag',
    },
    seoMetadata: {
      metaTitle: 'Botanical Field Canvas Tote (Demo) — Shroom Bros UK',
      metaDescription:
        'Demonstration carry-goods listing for Shroom Bros UK. Non-controlled organic cotton tote bag.',
      canonicalSlug: 'botanical-field-canvas-tote',
      noIndex: true,
    },
    isDemo: true,
    featured: true,
    publicComplianceNotice: 'Non-controlled lifestyle merchandise · Demonstration listing only.',
  },
  {
    id: 'demo-merch-002',
    slug: 'highland-stoneware-studio-mug',
    sku: 'SB-MERCH-MUG-002',
    name: 'Highland Stoneware Studio Mug',
    subtitle: 'Speckled mineral clay vessel in forest & cream glaze (Demo Item)',
    category: 'Homeware',
    description:
      'Demonstration retail listing: A tactile 340ml stoneware mug featuring a raw speckled clay upper band and dipped deep forest green mineral glaze. Built to illustrate homeware variants, composition disclosures, and GBP pricing.',
    details: [
      '340ml capacity stoneware ceramic body',
      'Lead-free and cadmium-free mineral glaze',
      'Dishwasher-safe satin matte finish',
      'Dimensions: 9.2cm height × 8.5cm diameter (demonstration spec)',
    ],
    materialsAndComposition:
      '100% kiln-fired stoneware clay with lead-free mineral glaze. Non-ingestible ceramic homeware.',
    currency: 'GBP',
    priceGbp: 28.0,
    salePriceGbp: null,
    images: [
      {
        id: 'img-mug-1',
        url: '/src/assets/images/merch_stoneware_mug_1796660643507.jpg',
        alt: 'Speckled cream and deep forest green glazed stoneware ceramic mug on limestone',
        aspectRatio: '4:3',
        isPrimary: true,
      },
    ],
    variants: [
      {
        id: 'var-mug-forest',
        sku: 'SB-MERCH-MUG-002-FOR',
        label: 'Cream & Forest Dip',
        optionName: 'Glaze',
        optionValue: 'Cream & Forest Dip',
        priceGbp: 28.0,
        salePriceGbp: null,
        inventoryQuantity: 12,
        availability: 'DEMO_ONLY',
      },
      {
        id: 'var-mug-ochre',
        sku: 'SB-MERCH-MUG-002-OCH',
        label: 'Cream & Ochre Rim',
        optionName: 'Glaze',
        optionValue: 'Cream & Ochre Rim',
        priceGbp: 30.0,
        salePriceGbp: 26.0,
        inventoryQuantity: 6,
        availability: 'DEMO_ONLY',
      },
    ],
    inventory: {
      totalQuantity: 18,
      lowStockThreshold: 5,
      trackInventory: true,
      availability: 'DEMO_ONLY',
    },
    searchMetadata: {
      keywords: ['mug', 'ceramic', 'stoneware', 'homeware', 'cup', 'pottery'],
      tags: ['Demo Merchandise', 'Homeware'],
      materialSummary: 'Kiln-Fired Stoneware Clay',
      searchableText:
        'Highland Stoneware Studio Mug Homeware SB-MERCH-MUG-002 speckled ceramic glaze',
    },
    seoMetadata: {
      metaTitle: 'Highland Stoneware Studio Mug (Demo) — Shroom Bros UK',
      metaDescription:
        'Demonstration ceramic homeware listing for Shroom Bros UK. Non-controlled lifestyle merchandise.',
      canonicalSlug: 'highland-stoneware-studio-mug',
      noIndex: true,
    },
    isDemo: true,
    featured: true,
    publicComplianceNotice: 'Non-controlled lifestyle merchandise · Demonstration listing only.',
  },
  {
    id: 'demo-merch-003',
    slug: 'linen-botanical-field-notebook',
    sku: 'SB-MERCH-BOOK-003',
    name: 'Linen Botanical Field Notebook',
    subtitle: 'A5 hardcover journal with archival dot-grid pages (Demo Item)',
    category: 'Stationery',
    description:
      'Demonstration retail listing: Hardbound A5 field journal wrapped in deep forest bookcloth linen with subtle foil botanical emblem and 192 numbered 120gsm archival pages.',
    details: [
      'A5 format (148mm × 210mm), 192 numbered pages',
      '120gsm acid-free FSC-certified cream paper',
      'Smyth-sewn lay-flat binding with woven ribbon marker',
      'Foil-stamped forest linen bookcloth cover',
    ],
    materialsAndComposition:
      'Woven linen bookcloth, FSC-certified wood-free paper, metallic stamping foil. Non-ingestible stationery.',
    currency: 'GBP',
    priceGbp: 18.5,
    salePriceGbp: null,
    images: [
      {
        id: 'img-notebook-1',
        url: '/src/assets/images/merch_field_notebook_1796660644748.jpg',
        alt: 'Forest green linen-bound hardcover botanical field notebook beside a brass pen on travertine',
        aspectRatio: '4:3',
        isPrimary: true,
      },
    ],
    variants: [
      {
        id: 'var-book-dot',
        sku: 'SB-MERCH-BOOK-003-DOT',
        label: '5mm Dot Grid',
        optionName: 'Ruling',
        optionValue: '5mm Dot Grid',
        priceGbp: 18.5,
        salePriceGbp: null,
        inventoryQuantity: 25,
        availability: 'DEMO_ONLY',
      },
      {
        id: 'var-book-plain',
        sku: 'SB-MERCH-BOOK-003-PLN',
        label: 'Unruled Archival',
        optionName: 'Ruling',
        optionValue: 'Unruled Archival',
        priceGbp: 18.5,
        salePriceGbp: null,
        inventoryQuantity: 14,
        availability: 'DEMO_ONLY',
      },
    ],
    inventory: {
      totalQuantity: 39,
      lowStockThreshold: 5,
      trackInventory: true,
      availability: 'DEMO_ONLY',
    },
    searchMetadata: {
      keywords: ['notebook', 'journal', 'stationery', 'paper', 'linen', 'field notes'],
      tags: ['Demo Merchandise', 'Stationery'],
      materialSummary: 'Linen Bookcloth & 120gsm Paper',
      searchableText:
        'Linen Botanical Field Notebook Stationery SB-MERCH-BOOK-003 A5 journal dot grid',
    },
    seoMetadata: {
      metaTitle: 'Linen Botanical Field Notebook (Demo) — Shroom Bros UK',
      metaDescription:
        'Demonstration stationery listing for Shroom Bros UK. Non-controlled A5 hardcover notebook.',
      canonicalSlug: 'linen-botanical-field-notebook',
      noIndex: true,
    },
    isDemo: true,
    featured: true,
    publicComplianceNotice: 'Non-controlled lifestyle merchandise · Demonstration listing only.',
  },
  {
    id: 'demo-merch-004',
    slug: 'atelier-heavyweight-organic-tee',
    sku: 'SB-MERCH-TEE-004',
    name: 'Atelier Heavyweight Organic Tee',
    subtitle: '280gsm combed cotton jersey in muted sage (Demo Item)',
    category: 'Apparel',
    description:
      'Demonstration retail listing: Relaxed boxy-fit crew neck t-shirt knitted from 280gsm organic ring-spun cotton in muted botanical sage. Features multi-size variant selection for product detail validation.',
    details: [
      '280gsm combed organic cotton single jersey',
      'Garment-dyed muted botanical sage tone',
      'Twin-needle hem and ribbed collar',
      'Pre-shrunk demonstration garment specification',
    ],
    materialsAndComposition:
      '100% organic ring-spun cotton; reactive water-based garment dye. Non-ingestible apparel.',
    currency: 'GBP',
    priceGbp: 36.0,
    salePriceGbp: null,
    images: [
      {
        id: 'img-tee-1',
        url: '/src/assets/images/merch_botanical_tee_1796660644754.jpg',
        alt: 'Folded heavyweight muted sage organic cotton t-shirt on a stone plinth',
        aspectRatio: '4:3',
        isPrimary: true,
      },
    ],
    variants: [
      {
        id: 'var-tee-s',
        sku: 'SB-MERCH-TEE-004-S',
        label: 'Small',
        optionName: 'Size',
        optionValue: 'S',
        priceGbp: 36.0,
        salePriceGbp: null,
        inventoryQuantity: 8,
        availability: 'DEMO_ONLY',
      },
      {
        id: 'var-tee-m',
        sku: 'SB-MERCH-TEE-004-M',
        label: 'Medium',
        optionName: 'Size',
        optionValue: 'M',
        priceGbp: 36.0,
        salePriceGbp: null,
        inventoryQuantity: 14,
        availability: 'DEMO_ONLY',
      },
      {
        id: 'var-tee-l',
        sku: 'SB-MERCH-TEE-004-L',
        label: 'Large',
        optionName: 'Size',
        optionValue: 'L',
        priceGbp: 36.0,
        salePriceGbp: null,
        inventoryQuantity: 10,
        availability: 'DEMO_ONLY',
      },
    ],
    inventory: {
      totalQuantity: 32,
      lowStockThreshold: 6,
      trackInventory: true,
      availability: 'DEMO_ONLY',
    },
    searchMetadata: {
      keywords: ['t-shirt', 'tee', 'apparel', 'organic cotton', 'sage', 'clothing'],
      tags: ['Demo Merchandise', 'Apparel'],
      materialSummary: '280gsm Organic Cotton Jersey',
      searchableText:
        'Atelier Heavyweight Organic Tee Apparel SB-MERCH-TEE-004 sage cotton shirt',
    },
    seoMetadata: {
      metaTitle: 'Atelier Heavyweight Organic Tee (Demo) — Shroom Bros UK',
      metaDescription:
        'Demonstration apparel listing for Shroom Bros UK. Non-controlled organic cotton t-shirt.',
      canonicalSlug: 'atelier-heavyweight-organic-tee',
      noIndex: true,
    },
    isDemo: true,
    featured: false,
    publicComplianceNotice: 'Non-controlled lifestyle merchandise · Demonstration listing only.',
  },
  {
    id: 'demo-merch-005',
    slug: 'kraft-linen-archival-gift-wrap-set',
    sku: 'SB-MERCH-GIFT-005',
    name: 'Kraft & Linen Gift Presentation Set',
    subtitle: 'Recycled presentation box, linen twine & paper swatches (Demo Item)',
    category: 'Gifting',
    description:
      'Demonstration retail listing: Plastic-free kraft presentation box bundled with natural flax twine and deckled cotton gift tags, demonstrating packaging and gifting category taxonomy.',
    details: [
      '100% recycled rigid kraft presentation carton',
      '15 metres unbleached natural flax twine',
      '6 deckled-edge botanical cotton paper gift tags',
      'Plastic-free recyclable studio assembly',
    ],
    materialsAndComposition:
      'Recycled kraft paperboard, natural flax twine, cotton rag paper tags. Non-ingestible packaging merchandise.',
    currency: 'GBP',
    priceGbp: 14.0,
    salePriceGbp: null,
    images: [
      {
        id: 'img-gift-1',
        url: '/src/assets/images/editorial_studio_craft_1796660645131.jpg',
        alt: 'Recycled kraft gift boxes, natural linen twine spools, and cotton paper swatches on oak workbench',
        aspectRatio: '4:3',
        isPrimary: true,
      },
    ],
    variants: [
      {
        id: 'var-gift-std',
        sku: 'SB-MERCH-GIFT-005-STD',
        label: 'Standard Set',
        optionName: 'Edition',
        optionValue: 'Standard Set',
        priceGbp: 14.0,
        salePriceGbp: null,
        inventoryQuantity: 22,
        availability: 'DEMO_ONLY',
      },
    ],
    inventory: {
      totalQuantity: 22,
      lowStockThreshold: 5,
      trackInventory: true,
      availability: 'DEMO_ONLY',
    },
    searchMetadata: {
      keywords: ['gift', 'box', 'kraft', 'twine', 'wrapping', 'packaging'],
      tags: ['Demo Merchandise', 'Gifting'],
      materialSummary: 'Recycled Kraft & Flax Twine',
      searchableText:
        'Kraft Linen Gift Presentation Set Gifting SB-MERCH-GIFT-005 box twine tags',
    },
    seoMetadata: {
      metaTitle: 'Kraft & Linen Gift Presentation Set (Demo) — Shroom Bros UK',
      metaDescription: 'Demonstration gifting merchandise listing for Shroom Bros UK.',
      canonicalSlug: 'kraft-linen-archival-gift-wrap-set',
      noIndex: true,
    },
    isDemo: true,
    featured: false,
    publicComplianceNotice: 'Non-controlled lifestyle merchandise · Demonstration listing only.',
  },
];
