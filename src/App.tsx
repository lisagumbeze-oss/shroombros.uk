import React, { useState } from 'react';
import { AccountPlaceholderModal } from './components/drawers/AccountPlaceholderModal';
import { BagDrawer } from './components/drawers/BagDrawer';
import { SearchOverlay } from './components/drawers/SearchOverlay';
import { AnnouncementBar } from './components/layout/AnnouncementBar';
import { Footer } from './components/layout/Footer';
import { Header } from './components/layout/Header';
import { BagProvider } from './context/BagContext';
import { RouterProvider, useRouter } from './context/RouterContext';
import { AboutPage } from './pages/AboutPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { ContactPage } from './pages/ContactPage';
import { DeliveryReturnsPage } from './pages/DeliveryReturnsPage';
import { FaqPage } from './pages/FaqPage';
import { GovernancePage } from './pages/GovernancePage';
import { HomePage } from './pages/HomePage';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ShopPage } from './pages/ShopPage';
import { TermsPage } from './pages/TermsPage';

function StorefrontRoutes() {
  const { currentPath, navigate } = useRouter();

  if (currentPath === '/') {
    return <HomePage />;
  }
  if (currentPath === '/shop') {
    return <ShopPage />;
  }
  if (currentPath.startsWith('/shop/')) {
    const slug = currentPath.slice('/shop/'.length);
    if (slug) {
      return <ProductDetailPage slug={slug} />;
    }
  }
  if (currentPath === '/about') {
    return <AboutPage />;
  }
  if (currentPath === '/contact') {
    return <ContactPage />;
  }
  if (currentPath === '/faq') {
    return <FaqPage />;
  }
  if (currentPath === '/privacy') {
    return <PrivacyPolicyPage />;
  }
  if (currentPath === '/terms') {
    return <TermsPage />;
  }
  if (currentPath === '/delivery-returns') {
    return <DeliveryReturnsPage />;
  }
  if (currentPath === '/governance') {
    return <GovernancePage />;
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-24 text-center sm:px-6">
      <p className="text-xs font-medium tracking-wider text-forest uppercase">404</p>
      <h1 className="mt-2 font-display text-3xl font-medium text-charcoal">Page Not Found</h1>
      <p className="mt-3 text-sm text-charcoal-muted">
        The requested route does not exist on the Shroom Bros UK storefront.
      </p>
      <button
        type="button"
        onClick={() => navigate('/')}
        className="mt-6 min-h-[44px] rounded-md bg-forest px-6 text-sm font-medium text-cream hover:bg-forest-deep"
      >
        Return to Homepage
      </button>
    </div>
  );
}

function AppShell() {
  const { currentPath } = useRouter();
  const [searchOpen, setSearchOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  if (currentPath === '/admin' || currentPath.startsWith('/admin/')) {
    return <AdminDashboardPage />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-cream text-charcoal">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-forest focus:px-4 focus:py-2 focus:text-sm focus:text-cream"
      >
        Skip to main content
      </a>

      <AnnouncementBar />
      <Header
        onOpenSearch={() => setSearchOpen(true)}
        onOpenAccount={() => setAccountOpen(true)}
      />

      <main id="main-content" className="flex-1">
        <StorefrontRoutes />
      </main>

      <Footer />

      <SearchOverlay isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
      <BagDrawer />
      <AccountPlaceholderModal isOpen={accountOpen} onClose={() => setAccountOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <RouterProvider>
      <BagProvider>
        <AppShell />
      </BagProvider>
    </RouterProvider>
  );
}
