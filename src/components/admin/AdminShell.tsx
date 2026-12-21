import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Boxes,
  Calendar,
  ChevronRight,
  ClipboardCheck,
  FileSpreadsheet,
  FolderTree,
  History,
  Layers,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Package,
  ShoppingBag,
  Users,
  X,
} from 'lucide-react';
import type { UserRole } from '../../shared/types';
import type { AdminPrincipal } from '../../services/adminClient';

export type AdminSectionKey =
  | 'overview'
  | 'orders'
  | 'wholesale'
  | 'auto-blog'
  | 'products'
  | 'categories'
  | 'inventory'
  | 'acquisition'
  | 'staging'
  | 'reviews'
  | 'audit'
  | 'staff'
  | 'email-outbox';

export interface AdminNavItem {
  key: AdminSectionKey;
  label: string;
  path: string;
  allowedRoles: UserRole[];
  Icon: React.ComponentType<{ className?: string }>;
}

export const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  {
    key: 'overview',
    label: 'Dashboard',
    path: '/admin',
    allowedRoles: ['OWNER_ADMIN', 'COMPLIANCE_REVIEWER', 'CATALOGUE_MANAGER'],
    Icon: LayoutDashboard,
  },
  {
    key: 'orders',
    label: 'Orders',
    path: '/admin/orders',
    allowedRoles: ['OWNER_ADMIN', 'CATALOGUE_MANAGER', 'COMPLIANCE_REVIEWER'],
    Icon: ShoppingBag,
  },
  {
    key: 'wholesale',
    label: 'Wholesale',
    path: '/admin/wholesale',
    allowedRoles: ['OWNER_ADMIN', 'CATALOGUE_MANAGER'],
    Icon: Boxes,
  },
  {
    key: 'auto-blog',
    label: 'Auto-Blog',
    path: '/admin/auto-blog',
    allowedRoles: ['OWNER_ADMIN', 'CATALOGUE_MANAGER'],
    Icon: Calendar,
  },
  {
    key: 'products',
    label: 'Products',
    path: '/admin/products',
    allowedRoles: ['OWNER_ADMIN', 'COMPLIANCE_REVIEWER', 'CATALOGUE_MANAGER'],
    Icon: Package,
  },
  {
    key: 'categories',
    label: 'Categories',
    path: '/admin/categories',
    allowedRoles: ['OWNER_ADMIN', 'CATALOGUE_MANAGER'],
    Icon: FolderTree,
  },
  {
    key: 'inventory',
    label: 'Inventory',
    path: '/admin/inventory',
    allowedRoles: ['OWNER_ADMIN', 'CATALOGUE_MANAGER'],
    Icon: Boxes,
  },
  {
    key: 'acquisition',
    label: 'Catalogue Review',
    path: '/admin/acquisition',
    allowedRoles: ['OWNER_ADMIN', 'CATALOGUE_MANAGER', 'COMPLIANCE_REVIEWER'],
    Icon: Layers,
  },
  {
    key: 'staging',
    label: 'Staging Imports',
    path: '/admin/staging',
    allowedRoles: ['OWNER_ADMIN', 'CATALOGUE_MANAGER', 'COMPLIANCE_REVIEWER'],
    Icon: FileSpreadsheet,
  },
  {
    key: 'reviews',
    label: 'Compliance Review',
    path: '/admin/reviews',
    allowedRoles: ['OWNER_ADMIN', 'COMPLIANCE_REVIEWER'],
    Icon: ClipboardCheck,
  },
  {
    key: 'audit',
    label: 'Audit History',
    path: '/admin/audit',
    allowedRoles: ['OWNER_ADMIN', 'COMPLIANCE_REVIEWER'],
    Icon: History,
  },
  {
    key: 'staff',
    label: 'Staff & RBAC',
    path: '/admin/staff',
    allowedRoles: ['OWNER_ADMIN'],
    Icon: Users,
  },
  {
    key: 'email-outbox',
    label: 'Email Outbox',
    path: '/admin/email-outbox',
    allowedRoles: ['OWNER_ADMIN', 'COMPLIANCE_REVIEWER'],
    Icon: Mail,
  },
];

interface AdminShellProps {
  principal: AdminPrincipal;
  activeSection: AdminSectionKey;
  pageTitle: string;
  pageSubtitle: string;
  onNavigate: (path: string) => void;
  onSignOut: () => void;
  children: React.ReactNode;
}

export function AdminShell({
  principal,
  activeSection,
  pageTitle,
  pageSubtitle,
  onNavigate,
  onSignOut,
  children,
}: AdminShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const visibleNav = ADMIN_NAV_ITEMS.filter((item) => item.allowedRoles.includes(principal.role));
  const activeNavItem = ADMIN_NAV_ITEMS.find((i) => i.key === activeSection);

  const handleNavClick = (path: string) => {
    setMobileMenuOpen(false);
    onNavigate(path);
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col bg-forest text-cream">
      <div className="flex items-center justify-between border-b border-cream/15 px-5 py-4">
        <button
          type="button"
          onClick={() => handleNavClick('/admin')}
          className="text-left focus-visible:outline-ochre"
        >
          <span className="block font-display text-lg font-semibold tracking-tight text-cream">
            Shroom Bros UK
          </span>
          <span className="mt-0.5 block font-mono text-[11px] tracking-wider text-ochre uppercase">
            Governance &amp; Catalogue
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation drawer"
          className="inline-flex h-10 w-10 items-center justify-center rounded-md text-cream/80 hover:bg-forest-deep hover:text-cream lg:hidden"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <nav aria-label="Admin sections" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {visibleNav.map((item) => {
          const isActive = item.key === activeSection;
          const Icon = item.Icon;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => handleNavClick(item.path)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex min-h-[44px] w-full items-center gap-3 rounded-md px-3 text-left text-sm font-medium whitespace-nowrap transition-colors ${
                isActive
                  ? 'bg-forest-deep text-ochre shadow-xs ring-1 ring-ochre/40'
                  : 'text-cream/85 hover:bg-forest-deep/60 hover:text-cream'
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${isActive ? 'text-ochre' : 'text-sage'}`}
                aria-hidden="true"
              />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="border-t border-cream/15 p-4">
        <div className="rounded-md bg-forest-deep px-3 py-2.5 text-xs">
          <p className="truncate font-semibold text-cream">{principal.name}</p>
          <p className="truncate text-cream/75">{principal.email}</p>
          <p className="mt-1 font-mono text-[11px] font-medium text-ochre">{principal.role}</p>
        </div>

        <div className="mt-3 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => handleNavClick('/')}
            className="inline-flex min-h-[40px] w-full items-center gap-2 rounded-md border border-cream/20 px-3 text-xs font-medium text-cream/90 whitespace-nowrap hover:bg-forest-deep"
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Storefront
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex min-h-[40px] w-full items-center gap-2 rounded-md border border-cream/20 px-3 text-xs font-medium text-cream/90 whitespace-nowrap hover:bg-forest-deep"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-cream text-charcoal">
      <aside className="hidden w-64 shrink-0 border-r border-charcoal/15 lg:block">
        <div className="sticky top-0 h-screen">{renderSidebarContent()}</div>
      </aside>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-charcoal/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] shadow-2xl">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-charcoal/12 bg-paper/95 backdrop-blur-xs">
          <div className="flex min-h-[60px] items-center justify-between gap-4 px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open admin navigation"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-charcoal/15 bg-cream text-charcoal hover:bg-cream-surface lg:hidden"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>

              <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => onNavigate('/admin')}
                  className="font-medium text-charcoal-muted hover:text-forest"
                >
                  Admin
                </button>
                {activeNavItem && activeNavItem.key !== 'overview' && (
                  <>
                    <ChevronRight
                      className="h-3.5 w-3.5 shrink-0 text-charcoal-muted"
                      aria-hidden="true"
                    />
                    <span className="truncate font-semibold text-charcoal">
                      {activeNavItem.label}
                    </span>
                  </>
                )}
              </nav>
            </div>

            <div className="flex shrink-0 items-center gap-3">
              <div className="hidden text-right sm:block">
                <p className="text-xs font-semibold text-charcoal">{principal.email}</p>
                <p className="font-mono text-[11px] text-forest">{principal.role}</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/')}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-charcoal/15 bg-cream px-3 text-xs font-medium text-charcoal whitespace-nowrap hover:bg-cream-surface"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Storefront</span>
              </button>
            </div>
          </div>
        </header>

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="mb-6 border-b border-charcoal/12 pb-4">
              <h1 className="font-display text-2xl font-semibold tracking-tight text-charcoal sm:text-3xl">
                {pageTitle}
              </h1>
              <p className="mt-1 text-sm text-charcoal-muted">{pageSubtitle}</p>
            </div>
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
