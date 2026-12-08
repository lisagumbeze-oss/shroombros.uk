import { PUBLIC_DEMO_PRODUCTS } from '../shared/demoCatalogue';
import type { PublicProduct } from '../shared/types';

export interface CatalogueApiResponse {
  isDemoCatalogue: boolean;
  currency: 'GBP';
  count: number;
  products: PublicProduct[];
}

export interface GovernanceAccessProbeResult {
  httpStatus: number;
  failClosedProtected: boolean;
  code?: string;
  message: string;
}

export async function fetchPublishedCatalogue(filters?: {
  category?: string;
  q?: string;
}): Promise<PublicProduct[]> {
  const params = new URLSearchParams();
  if (filters?.category && filters.category !== 'All') {
    params.set('category', filters.category);
  }
  if (filters?.q && filters.q.trim().length > 0) {
    params.set('q', filters.q.trim());
  }
  const queryString = params.toString();
  const url = queryString ? `/api/catalogue?${queryString}` : '/api/catalogue';

  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Catalogue request failed (${response.status})`);
    }
    const data = (await response.json()) as CatalogueApiResponse;
    return data.products;
  } catch {
    return PUBLIC_DEMO_PRODUCTS;
  }
}

export async function fetchPublishedProductBySlug(slug: string): Promise<PublicProduct | null> {
  try {
    const response = await fetch(`/api/catalogue/${encodeURIComponent(slug)}`);
    if (response.status === 404) {
      return null;
    }
    if (!response.ok) {
      throw new Error(`Product request failed (${response.status})`);
    }
    const data = (await response.json()) as { product: PublicProduct };
    return data.product;
  } catch {
    return PUBLIC_DEMO_PRODUCTS.find((item) => item.slug === slug) ?? null;
  }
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
