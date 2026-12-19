/**
 * Centralised Application Configuration for Shroom Bros UK.
 * Keep all public storefront constants and feature gates here.
 * Never store private secrets, database URLs, or API keys in client-side config.
 */

export const SITE_CONFIG = {
  brandName: 'Shroom Bros UK',
  domain: 'https://shroombros.uk',
  supportEmail: 'support@shroombros.uk',
  whatsappUrl: 'https://wa.me/447456046099',
  country: 'United Kingdom',
  currencyCode: 'GBP' as const,
  currencySymbol: '£',
  minimumOrderGbp: 100,
  phaseLabel: 'Phase 2 Infrastructure Foundation (Demonstration Storefront)',
  infrastructure: {
    hosting: 'Vercel (lhr1)',
    database: 'Neon Serverless PostgreSQL',
    orm: 'Drizzle ORM',
    auth: 'Better Auth',
    email: 'Resend + React Email',
  },
  features: {
    checkoutEnabled: false,
    paymentsEnabled: false,
    shippingCalculationEnabled: false,
  },
  responsiveBreakpoints: [360, 390, 768, 1024, 1440] as const,
} as const;
