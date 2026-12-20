import React, { useState } from 'react';
import { AccountPlaceholderModal } from './components/drawers/AccountPlaceholderModal';
import { BagDrawer } from './components/drawers/BagDrawer';
import { SearchOverlay } from './components/drawers/SearchOverlay';
import { AnnouncementBar } from './components/layout/AnnouncementBar';
import { Footer } from './components/layout/Footer';
import { Header } from './components/layout/Header';
import { WhatsAppIcon } from './components/ui/WhatsAppIcon';
import { BagProvider } from './context/BagContext';
import { RouterProvider, useRouter } from './context/RouterContext';
import { SITE_CONFIG } from './services/config';
import { AboutPage } from './pages/AboutPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { BlogPage } from './pages/BlogPage';
import { BlogPostPage } from './pages/BlogPostPage';
import { ContactPage } from './pages/ContactPage';
import { DeliveryReturnsPage } from './pages/DeliveryReturnsPage';
import { FaqPage } from './pages/FaqPage';
import { GovernancePage } from './pages/GovernancePage';
import { HomePage } from './pages/HomePage';
import { OfficialWebsitePage } from './pages/OfficialWebsitePage';
import { PaymentPolicyPage } from './pages/PaymentPolicyPage';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ShopPage } from './pages/ShopPage';
import { ShroomdexPage } from './pages/ShroomdexPage';
import { TermsPage } from './pages/TermsPage';
import { TrackOrderPage } from './pages/TrackOrderPage';

function StorefrontRoutes() {
  const { currentPath, navigate } = useRouter();

  if (currentPath === '/') {
    return <HomePage />;
  }
  if (currentPath === '/shop' || currentPath.startsWith('/product-category/')) {
    return <ShopPage />;
  }
  if (currentPath.startsWith('/shop/')) {
    const slug = currentPath.slice('/shop/'.length);
    if (slug) {
      return <ProductDetailPage slug={slug} />;
    }
  }
  if (currentPath === '/shroomdex' || currentPath.startsWith('/shroomdex/')) {
    return <ShroomdexPage />;
  }
  if (currentPath === '/magic-mushroom-blog' || currentPath === '/blog' || currentPath === '/blog-news') {
    return <BlogPage />;
  }
  if (currentPath.startsWith('/blog/')) {
    const slug = currentPath.slice('/blog/'.length);
    if (slug) {
      return <BlogPostPage slug={slug} />;
    }
  }
  if (currentPath === '/about' || currentPath === '/about-us') {
    return <AboutPage />;
  }
  if (currentPath === '/contact' || currentPath === '/contact-us') {
    return <ContactPage />;
  }
  if (currentPath === '/official-website') {
    return <OfficialWebsitePage />;
  }
  if (currentPath === '/payment-policy') {
    return <PaymentPolicyPage />;
  }
  if (
    currentPath === '/track-your-order' ||
    currentPath === '/tracking-order' ||
    currentPath === '/parcel-panel'
  ) {
    return <TrackOrderPage />;
  }
  if (currentPath === '/faq') {
    return <FaqPage />;
  }
  if (currentPath === '/privacy' || currentPath === '/privacy-policy') {
    return <PrivacyPolicyPage />;
  }
  if (currentPath === '/terms' || currentPath === '/terms-and-conditions') {
    return <TermsPage />;
  }
  if (
    currentPath === '/delivery-returns' ||
    currentPath === '/payment-refund-policy' ||
    currentPath === '/shipping-policy' ||
    currentPath === '/returns-and-refund'
  ) {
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

      <a
        href={SITE_CONFIG.whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
        title="Chat on WhatsApp"
        className="fixed bottom-5 left-5 z-40 inline-flex h-12 w-12 items-center justify-center rounded-full border border-[#25D366]/50 bg-white/95 text-[#25D366] shadow-[0_6px_22px_rgba(37,211,102,0.22)] backdrop-blur-sm transition-transform hover:scale-105 hover:border-[#25D366]"
      >
        <WhatsAppIcon className="h-6 w-6" />
      </a>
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
