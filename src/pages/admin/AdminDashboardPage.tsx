import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Database, Lock, LogOut, ShieldAlert, ShieldCheck } from 'lucide-react';
import { ADMIN_NAV_ITEMS, AdminShell, type AdminSectionKey } from '../../components/admin/AdminShell';
import { ToastProvider } from '../../components/admin/ToastProvider';
import { useRouter } from '../../context/RouterContext';
import {
  AdminApiError,
  fetchAdminSession,
  type AdminPrincipal,
} from '../../services/adminClient';
import {
  fetchAuthStatus,
  signInWithEmail,
  signOutSession,
  type AuthStatusResponse,
} from '../../services/authClient';
import { AdminAcquisitionView } from './views/AdminAcquisitionView';
import { AdminAuditView } from './views/AdminAuditView';
import { AdminAutoBlogView } from './views/AdminAutoBlogView';
import { AdminCategoriesView } from './views/AdminCategoriesView';
import { AdminEmailOutboxView } from './views/AdminEmailOutboxView';
import { AdminInventoryView } from './views/AdminInventoryView';
import { AdminOrdersView } from './views/AdminOrdersView';
import { AdminOverviewView } from './views/AdminOverviewView';
import { AdminProductsView } from './views/AdminProductsView';
import { AdminReviewsView } from './views/AdminReviewsView';
import { AdminStaffView } from './views/AdminStaffView';
import { AdminStagingView } from './views/AdminStagingView';
import { AdminWholesaleView } from './views/AdminWholesaleView';

function resolveSectionFromPath(pathname: string): AdminSectionKey {
  if (pathname === '/admin') return 'overview';
  const matched = ADMIN_NAV_ITEMS.find(
    (item) => item.key !== 'overview' && pathname === item.path
  );
  return matched?.key ?? 'overview';
}

const SECTION_META: Record<AdminSectionKey, { title: string; subtitle: string }> = {
  overview: {
    title: 'Administrative Overview',
    subtitle: 'Real-time orders, product workflow, compliance queue, and inventory metrics from Neon PostgreSQL.',
  },
  orders: {
    title: 'Customer Orders Management',
    subtitle: 'View, edit, update fulfillment status, add tracking numbers, and manage UK, EU & International orders.',
  },
  wholesale: {
    title: 'Wholesale Tiers & Inquiries',
    subtitle: 'Review active public bulk discount tiers and manage 500+ unit wholesale quote requests.',
  },
  'auto-blog': {
    title: 'Auto-Blog Engine & 12-Week Content Calendar',
    subtitle: 'Monitor the 3x/week publishing schedule, automated quality gates, quarantine log, and kill switch.',
  },
  products: {
    title: 'Product Catalogue Management',
    subtitle: 'Create drafts, edit metadata, archive items, and publish manually approved products.',
  },
  categories: {
    title: 'Product Categories',
    subtitle: 'Manage storefront taxonomy, display order, active flags, and safe category reassignment.',
  },
  inventory: {
    title: 'Inventory & Stock Control',
    subtitle: 'Monitor variant stock levels, low-stock thresholds, and audited stock adjustments.',
  },
  acquisition: {
    title: 'Catalogue Acquisition & Review Center',
    subtitle:
      'Normalised staging workbench for product completeness, variants, image rights, duplicate resolution, and import batches.',
  },
  staging: {
    title: 'Staging Import Queue',
    subtitle: 'Inspect supplier records, edit metadata, submit candidates for review, or reject incomplete entries.',
  },
  reviews: {
    title: 'Compliance Review Workspace',
    subtitle: 'Human UK retail legality assessment, workflow transitions, and material change verification.',
  },
  audit: {
    title: 'Governance Audit History',
    subtitle: 'Append-only chronological record of compliance decisions, staff changes, and stock adjustments.',
  },
  staff: {
    title: 'Staff & RBAC Management',
    subtitle: 'Owner-only directory for provisioning staff accounts, assigning roles, and revoking access.',
  },
  'email-outbox': {
    title: 'Transactional Email Outbox',
    subtitle: 'Monitor Resend delivery statuses and safely retry FAILED notifications.',
  },
};

function AdminWorkspaceContent() {
  const { currentPath, navigate } = useRouter();
  const [authStatus, setAuthStatus] = useState<AuthStatusResponse | null>(null);
  const [principal, setPrincipal] = useState<AdminPrincipal | null>(null);
  const [gateState, setGateState] = useState<
    'checking' | 'unconfigured' | 'unauthenticated' | 'forbidden' | 'ready'
  >('checking');
  const [gateDetail, setGateDetail] = useState<string>('');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const verifyAdminAccess = useCallback(async () => {
    setGateState('checking');
    setGateDetail('');
    const status = await fetchAuthStatus();
    setAuthStatus(status);

    if (!status.configured) {
      setPrincipal(null);
      setGateState('unconfigured');
      setGateDetail(
        status.reasonIfDisabled ??
          'Neon DATABASE_URL and BETTER_AUTH_SECRET must be configured before staff sign-in is enabled.'
      );
      return;
    }

    if (!status.authenticated) {
      setPrincipal(null);
      setGateState('unauthenticated');
      return;
    }

    try {
      const sessionRes = await fetchAdminSession();
      setPrincipal(sessionRes.user);
      setGateState('ready');
    } catch (err) {
      setPrincipal(null);
      if (err instanceof AdminApiError && err.status === 403) {
        setGateState('forbidden');
        setGateDetail(err.message);
      } else if (err instanceof AdminApiError && err.status === 401) {
        setGateState('unauthenticated');
      } else {
        setGateState('forbidden');
        setGateDetail(
          err instanceof Error ? err.message : 'Server denied administrative session.'
        );
      }
    }
  }, []);

  useEffect(() => {
    void verifyAdminAccess();
  }, [verifyAdminAccess]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (signingIn) return;
    setSigningIn(true);
    setLoginError(null);
    try {
      const result = await signInWithEmail({ email: email.trim(), password });
      if (!result.ok) {
        setLoginError(result.message);
        return;
      }
      await verifyAdminAccess();
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOutSession();
    setPrincipal(null);
    await verifyAdminAccess();
  };

  if (gateState === 'checking') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream p-6 text-charcoal">
        <div className="w-full max-w-md rounded-lg border border-charcoal/15 bg-paper p-8 text-center">
          <ShieldCheck className="mx-auto h-7 w-7 text-forest" aria-hidden="true" />
          <h1 className="mt-3 font-display text-xl font-semibold text-charcoal">
            Verifying Administrative Session
          </h1>
          <p className="mt-1.5 text-sm text-charcoal-muted">
            Checking Better Auth session and server-side RBAC permissions...
          </p>
        </div>
      </div>
    );
  }

  if (gateState === 'unconfigured') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream p-4 sm:p-6">
        <div className="w-full max-w-lg rounded-lg border border-charcoal/15 bg-paper p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-forest text-ochre">
              <Database className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-mono text-[11px] font-semibold tracking-wider text-forest uppercase">
                Fail-Closed Security Mode
              </p>
              <h1 className="font-display text-2xl font-semibold text-charcoal">
                Admin Authentication Requires Setup
              </h1>
            </div>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-charcoal-muted">
            All <code className="font-mono text-xs text-charcoal">/api/admin/*</code> endpoints
            enforce Better Auth session verification and PostgreSQL staff roles on the server. No
            mock admin login or fabricated database data is active.
          </p>

          <div className="mt-4 rounded-md border border-charcoal/12 bg-cream p-4 text-xs text-charcoal">
            <p className="font-semibold">Status Detail</p>
            <p className="mt-1 leading-relaxed text-charcoal-muted">{gateDetail}</p>
            <p className="mt-2 font-mono text-[11px] text-forest">
              Required environment variables: DATABASE_URL, BETTER_AUTH_SECRET
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-md bg-forest px-4 text-sm font-medium text-cream hover:bg-forest-deep"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Return to Storefront
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (gateState === 'unauthenticated') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream p-4 sm:p-6">
        <div className="w-full max-w-md rounded-lg border border-charcoal/15 bg-paper p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <img
              src="/logo.png"
              alt="Shroom Bros UK"
              className="h-11 w-auto shrink-0 object-contain"
            />
            <div>
              <p className="font-mono text-[11px] font-semibold tracking-wider text-forest uppercase">
                Shroom Bros UK
              </p>
              <h1 className="font-display text-2xl font-semibold text-charcoal">
                Staff Admin Sign In
              </h1>
            </div>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-charcoal-muted">
            Sign in with a verified staff Better Auth account assigned an OWNER_ADMIN,
            COMPLIANCE_REVIEWER, or CATALOGUE_MANAGER role.
          </p>

          <form onSubmit={handleSignIn} className="mt-5 space-y-4">
            {loginError && (
              <div
                role="alert"
                className="rounded-md border border-red-800/30 bg-red-50 p-3 text-xs text-red-900"
              >
                {loginError}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-charcoal" htmlFor="admin-email">
                Staff Email Address
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                placeholder="support@shroombros.uk"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2.5 text-sm text-charcoal"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal" htmlFor="admin-password">
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2.5 text-sm text-charcoal"
              />
            </div>

            <button
              type="submit"
              disabled={signingIn}
              className="min-h-[44px] w-full rounded-md bg-forest px-4 text-sm font-medium text-cream hover:bg-forest-deep disabled:opacity-60"
            >
              {signingIn ? 'Authenticating...' : 'Sign In to Admin Workspace'}
            </button>
          </form>

          <div className="mt-5 border-t border-charcoal/12 pt-4">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-charcoal-muted hover:text-forest"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to public storefront
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (gateState === 'forbidden' || !principal) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream p-4 sm:p-6">
        <div className="w-full max-w-md rounded-lg border border-red-800/30 bg-paper p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <ShieldAlert className="h-6 w-6 shrink-0 text-red-800" aria-hidden="true" />
            <h1 className="font-display text-2xl font-semibold text-charcoal">
              Access Restricted (403)
            </h1>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-charcoal-muted">
            {gateDetail ||
              'Your account does not hold an active administrative role on Shroom Bros UK.'}
          </p>
          {authStatus?.session && (
            <p className="mt-2 font-mono text-xs text-charcoal">
              Signed in as {authStatus.session.email} ({authStatus.session.role})
            </p>
          )}
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-md bg-forest px-4 text-sm font-medium text-cream hover:bg-forest-deep"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Return to Storefront
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-md border border-charcoal/20 bg-paper px-4 text-sm font-medium text-charcoal hover:bg-cream-surface"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  const section = resolveSectionFromPath(currentPath);
  const navEntry = ADMIN_NAV_ITEMS.find((i) => i.key === section);
  const sectionAllowed = navEntry ? navEntry.allowedRoles.includes(principal.role) : true;
  const meta = SECTION_META[section];

  const renderSection = () => {
    if (!sectionAllowed) {
      return (
        <div className="rounded-lg border border-red-800/30 bg-red-50/70 p-6">
          <h2 className="font-display text-xl font-semibold text-red-950">
            Role Permission Required (403)
          </h2>
          <p className="mt-1.5 text-sm text-red-900">
            Your assigned role (<strong className="font-mono">{principal.role}</strong>) does not
            have permission to access this module.
          </p>
          <button
            type="button"
            onClick={() => navigate('/admin')}
            className="mt-4 min-h-[40px] rounded-md bg-forest px-4 text-xs font-medium text-cream hover:bg-forest-deep"
          >
            Return to Overview
          </button>
        </div>
      );
    }

    switch (section) {
      case 'overview':
        return <AdminOverviewView principal={principal} onNavigate={navigate} />;
      case 'orders':
        return <AdminOrdersView principal={principal} />;
      case 'wholesale':
        return <AdminWholesaleView />;
      case 'auto-blog':
        return <AdminAutoBlogView />;
      case 'products':
        return <AdminProductsView principal={principal} onNavigate={navigate} />;
      case 'categories':
        return <AdminCategoriesView principal={principal} />;
      case 'inventory':
        return <AdminInventoryView principal={principal} />;
      case 'acquisition':
        return <AdminAcquisitionView principal={principal} onNavigate={navigate} />;
      case 'staging':
        return <AdminStagingView principal={principal} />;
      case 'reviews':
        return <AdminReviewsView principal={principal} />;
      case 'audit':
        return <AdminAuditView />;
      case 'staff':
        return <AdminStaffView principal={principal} />;
      case 'email-outbox':
        return <AdminEmailOutboxView principal={principal} />;
    }
  };

  return (
    <AdminShell
      principal={principal}
      activeSection={section}
      pageTitle={meta.title}
      pageSubtitle={meta.subtitle}
      onNavigate={navigate}
      onSignOut={() => void handleSignOut()}
    >
      {renderSection()}
    </AdminShell>
  );
}

export function AdminDashboardPage() {
  return (
    <ToastProvider>
      <AdminWorkspaceContent />
    </ToastProvider>
  );
}
