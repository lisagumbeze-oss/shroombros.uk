import React, { useEffect, useRef, useState } from 'react';
import { AccountPlaceholderModal } from './components/drawers/AccountPlaceholderModal';
import { BagDrawer } from './components/drawers/BagDrawer';
import { SearchOverlay } from './components/drawers/SearchOverlay';
import { AnnouncementBar } from './components/layout/AnnouncementBar';
import { Footer } from './components/layout/Footer';
import { Header } from './components/layout/Header';
import { MobileBottomNav } from './components/layout/MobileBottomNav';
import { InternalLinkMesh } from './components/seo/InternalLinkMesh';
import { QuestionFaqSection } from './components/seo/QuestionFaqSection';
import { QuickAnswerBox } from './components/seo/QuickAnswerBox';
import { ContactDock } from './components/ui/ContactDock';
import { ContactIconRow } from './components/ui/ContactIcons';
import { SocialProofToast } from './components/ui/SocialProofToast';
import { BagProvider } from './context/BagContext';
import { ContactProvider } from './context/ContactContext';
import { RouterProvider, useRouter } from './context/RouterContext';
import { initRevealObserver, prefersReducedMotionOrSaveData } from './lib/motion';
import { applyDefaultSeoForPath, setDynamicJsonLd } from './lib/seo';
import { AboutPage } from './pages/AboutPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { BlogPage } from './pages/BlogPage';
import { BlogPostPage } from './pages/BlogPostPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { ContactPage } from './pages/ContactPage';
import { DealsPage } from './pages/DealsPage';
import { DeliveryReturnsPage } from './pages/DeliveryReturnsPage';
import { FaqPage } from './pages/FaqPage';
import { HomePage } from './pages/HomePage';
import { HowToPayCryptoPage } from './pages/HowToPayCryptoPage';
import { OfficialWebsitePage } from './pages/OfficialWebsitePage';
import { PaymentPolicyPage } from './pages/PaymentPolicyPage';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ReturnsRefundPage } from './pages/ReturnsRefundPage';
import { ShopPage } from './pages/ShopPage';
import { TermsPage } from './pages/TermsPage';
import { TrackOrderPage } from './pages/TrackOrderPage';
import { WholesalePage } from './pages/WholesalePage';

function StorefrontRoutes() {
  const { currentPath, navigate } = useRouter();

  if (currentPath === '/') {
    return <HomePage />;
  }
  if (currentPath === '/shop' || currentPath.startsWith('/product-category/')) {
    return <ShopPage />;
  }
  if (currentPath === '/deals' || currentPath === '/winter-sale') {
    return <DealsPage />;
  }
  if (currentPath === '/wholesale' || currentPath === '/bulk-orders') {
    return <WholesalePage />;
  }
  if (currentPath === '/checkout') {
    return <CheckoutPage />;
  }
  if (currentPath.startsWith('/shop/')) {
    const slug = currentPath.slice('/shop/'.length).replace(/\/+$/, '');
    if (slug) {
      return <ProductDetailPage slug={slug} />;
    }
  }
  if (currentPath.startsWith('/product/')) {
    const slug = currentPath.slice('/product/'.length).replace(/\/+$/, '');
    if (slug) {
      return <ProductDetailPage slug={slug} />;
    }
  }
  if (currentPath === '/magic-mushroom-blog' || currentPath === '/blog' || currentPath === '/blog-news') {
    return <BlogPage />;
  }
  if (currentPath.startsWith('/blog/')) {
    const slug = currentPath.slice('/blog/'.length).replace(/\/+$/, '');
    if (slug) {
      return <BlogPostPage slug={slug} />;
    }
  }
  const cleanRootSlug = currentPath.replace(/^\/+|\/+$/g, '');
  if (
    cleanRootSlug === 'is-it-safe-to-mix-alcohol-with-psilocybin' ||
    cleanRootSlug === 'blue-meanie-magic-mushrooms-everything-you-need-to-know' ||
    cleanRootSlug === 'where-to-buy-dmt-vapes' ||
    cleanRootSlug === 'golden-teacher-magic-mushrooms-everything-you-need-to-know' ||
    cleanRootSlug === 'microdosing-magic-mushrooms'
  ) {
    return <BlogPostPage slug={cleanRootSlug} />;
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
    currentPath === '/how-to-pay-with-crypto' ||
    currentPath === '/how-to-pay-with-moonpay' ||
    currentPath === '/buy-crypto'
  ) {
    return <HowToPayCryptoPage />;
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
  if (currentPath === '/delivery-returns' || currentPath === '/shipping-policy') {
    return <DeliveryReturnsPage />;
  }
  if (currentPath === '/returns-and-refund' || currentPath === '/payment-refund-policy') {
    return <ReturnsRefundPage />;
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
      <div className="mt-6 flex flex-col items-center gap-2">
        <p className="text-xs text-charcoal-muted">Need help finding a product?</p>
        <ContactIconRow
          variant="compact-buttons"
          location="404"
          pageType="404"
          params={{ ctx: 'general', page: currentPath, title: 'Page Not Found' }}
          className="justify-center"
        />
      </div>
    </div>
  );
}

function AppShell() {
  const { currentPath } = useRouter();
  const [searchOpen, setSearchOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let rafId = 0;
    const reduced = prefersReducedMotionOrSaveData();
    const updateScroll = () => {
      rafId = 0;
      const y = window.scrollY;
      if (!reduced && progressBarRef.current) {
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        const ratio = docHeight > 0 ? Math.min(1, Math.max(0, y / docHeight)) : 0;
        progressBarRef.current.style.transform = `scaleX(${ratio})`;
      }
    };
    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateScroll);
      }
    };
    updateScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [currentPath]);

  const isAdminRoute = /^(\/[a-z]{2})?\/admin(\/|$)/i.test(currentPath);

  useEffect(() => {
    const smartsupp = (window as unknown as { smartsupp?: (...args: unknown[]) => void }).smartsupp;
    if (isAdminRoute) {
      document.documentElement.setAttribute('data-hide-smartsupp', 'true');
      try {
        smartsupp?.('chat:close');
        smartsupp?.('chat:hide');
      } catch {
        // ignore if Smartsupp is still initializing
      }
    } else {
      document.documentElement.removeAttribute('data-hide-smartsupp');
      try {
        smartsupp?.('chat:show');
      } catch {
        // ignore if Smartsupp is still initializing
      }
    }
  }, [isAdminRoute]);

  useEffect(() => {
    applyDefaultSeoForPath(currentPath);
    if (!currentPath.startsWith('/shop/')) setDynamicJsonLd('product', null);
    if (!currentPath.startsWith('/blog/')) setDynamicJsonLd('article', null);
    return initRevealObserver();
  }, [currentPath]);

  if (isAdminRoute) {
    return <AdminDashboardPage />;
  }

  return (
    <div id="top-of-page" tabIndex={-1} className="relative flex min-h-screen flex-col bg-cream pb-16 text-charcoal outline-none md:pb-0">
      <div ref={progressBarRef} aria-hidden="true" className="sb-scroll-progress" />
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
        <div key={currentPath} className="sb-page-enter">
          <StorefrontRoutes />
        </div>
        {currentPath !== '/' &&
          !currentPath.startsWith('/shop/') &&
          !currentPath.startsWith('/product/') &&
          !currentPath.startsWith('/blog/') && (
            <div className="pb-6">
              <QuickAnswerBox currentPath={currentPath} />
            </div>
          )}
        {!currentPath.startsWith('/shop/') &&
          !currentPath.startsWith('/product/') &&
          !currentPath.startsWith('/blog/') && (
            <QuestionFaqSection currentPath={currentPath} />
          )}
        <InternalLinkMesh currentPath={currentPath} />
      </main>

      <Footer />

      <SearchOverlay isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
      <BagDrawer />
      <AccountPlaceholderModal isOpen={accountOpen} onClose={() => setAccountOpen(false)} />

      <MobileBottomNav onOpenSearch={() => setSearchOpen(true)} />
      <SocialProofToast />
      <ContactDock hasOpenOverlay={searchOpen || accountOpen} />
    </div>
  );
}

export default function App() {
  return (
    <RouterProvider>
      <BagProvider>
        <ContactProvider>
          <AppShell />
        </ContactProvider>
      </BagProvider>
    </RouterProvider>
  );
}
