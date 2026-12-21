import { PUBLIC_DEMO_PRODUCTS } from '../shared/demoCatalogue';
import type { PublicProduct } from '../shared/types';

export interface CatalogueApiResponse {
  isDemoCatalogue: boolean;
  currency: 'GBP';
  count: number;
  total?: number;
  products: PublicProduct[];
}

export interface GovernanceAccessProbeResult {
  httpStatus: number;
  failClosedProtected: boolean;
  code?: string;
  message: string;
}

export async function fetchPublishedCatalogueWithMeta(filters?: {
  category?: string;
  q?: string;
  page?: number;
  limit?: number;
}): Promise<CatalogueApiResponse> {
  const params = new URLSearchParams();
  if (filters?.category && filters.category !== 'All') {
    params.set('category', filters.category);
  }
  if (filters?.q && filters.q.trim().length > 0) {
    params.set('q', filters.q.trim());
  }
  if (filters?.page) {
    params.set('page', String(filters.page));
  }
  params.set('limit', String(filters?.limit ?? 300));
  const queryString = params.toString();
  const url = queryString ? `/api/catalogue?${queryString}` : '/api/catalogue';

  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Catalogue request failed (${response.status})`);
    }
    return (await response.json()) as CatalogueApiResponse;
  } catch {
    return {
      isDemoCatalogue: true,
      currency: 'GBP',
      count: PUBLIC_DEMO_PRODUCTS.length,
      products: PUBLIC_DEMO_PRODUCTS,
    };
  }
}

export async function fetchPublishedCatalogue(filters?: {
  category?: string;
  q?: string;
}): Promise<PublicProduct[]> {
  const res = await fetchPublishedCatalogueWithMeta(filters);
  return res.products;
}

export async function fetchPublishedProductDetail(slug: string): Promise<{
  product: PublicProduct | null;
  isDemoItem: boolean;
}> {
  try {
    const response = await fetch(`/api/catalogue/${encodeURIComponent(slug)}`);
    if (response.status === 404) {
      return { product: null, isDemoItem: false };
    }
    if (!response.ok) {
      throw new Error(`Product request failed (${response.status})`);
    }
    const data = (await response.json()) as { product: PublicProduct; isDemoItem?: boolean };
    return {
      product: data.product,
      isDemoItem: data.isDemoItem ?? Boolean(data.product?.isDemo),
    };
  } catch {
    const demo = PUBLIC_DEMO_PRODUCTS.find((item) => item.slug === slug) ?? null;
    return { product: demo, isDemoItem: Boolean(demo) };
  }
}

export async function fetchPublishedProductBySlug(slug: string): Promise<PublicProduct | null> {
  const res = await fetchPublishedProductDetail(slug);
  return res.product;
}

/**
 * Probes the fail-closed governance staging endpoint without credentials
 * to confirm unauthenticated access is denied by server-side RBAC.
 */
export async function probeGovernanceEndpointAccess(): Promise<GovernanceAccessProbeResult> {
  const response = await fetch('/api/governance/staging');
  const body = (await response.json().catch(() => ({}))) as {
    code?: string;
    message?: string;
    error?: string;
  };
  return {
    httpStatus: response.status,
    failClosedProtected: response.status === 401 || response.status === 403,
    code: body.code,
    message:
      body.message ??
      body.error ??
      (response.ok
        ? 'Endpoint returned a 2xx response.'
        : 'Protected governance endpoint rejected unauthenticated access.'),
  };
}

export async function testGovernanceWriteFailClosed(): Promise<GovernanceAccessProbeResult> {
  const response = await fetch('/api/governance/staging/validate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      productName: 'Unauthenticated Probe Item',
      proposedSku: 'SB-PROBE-001',
      ingredientsAndComposition: 'Ceramic clay',
      productCategory: 'Homeware',
      productDescription: 'Verification check confirming server-side RBAC rejects unauthenticated writes.',
      retailPriceGbp: 20,
    }),
  });
  const body = (await response.json().catch(() => ({}))) as {
    code?: string;
    message?: string;
    error?: string;
  };
  return {
    httpStatus: response.status,
    failClosedProtected: response.status === 401 || response.status === 403,
    code: body.code,
    message:
      body.message ??
      body.error ??
      'Server-side RBAC rejected unauthenticated staging submission.',
  };
}

export async function submitNewsletterPlaceholder(email: string): Promise<{
  accepted: boolean;
  message?: string;
  errors?: string[];
}> {
  const response = await fetch('/api/newsletter', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  return (await response.json()) as {
    accepted: boolean;
    message?: string;
    errors?: string[];
  };
}

export async function submitContactPlaceholder(payload: {
  name: string;
  email: string;
  topic: string;
  message: string;
}): Promise<{
  accepted: boolean;
  referenceCode?: string;
  message?: string;
  errors?: string[];
}> {
  const response = await fetch('/api/contact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return (await response.json()) as {
    accepted: boolean;
    referenceCode?: string;
    message?: string;
    errors?: string[];
  };
}
