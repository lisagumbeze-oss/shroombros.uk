import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp } from 'lucide-react';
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
import { SocialProofToast } from './components/ui/SocialProofToast';
import { WhatsAppIcon } from './components/ui/WhatsAppIcon';
import { BagProvider } from './context/BagContext';
import { RouterProvider, useRouter } from './context/RouterContext';
import { initRevealObserver, prefersReducedMotionOrSaveData } from './lib/motion';
import { applyDefaultSeoForPath, setDynamicJsonLd } from './lib/seo';
import { SITE_CONFIG } from './services/config';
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
    </div>
  );
}

function AppShell() {
  const { currentPath } = useRouter();
  const [searchOpen, setSearchOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let rafId = 0;
    const reduced = prefersReducedMotionOrSaveData();
    const updateScroll = () => {
      rafId = 0;
      const y = window.scrollY;
      setShowBackToTop(y > 240);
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

  useEffect(() => {
    applyDefaultSeoForPath(currentPath);
    if (!currentPath.startsWith('/shop/')) setDynamicJsonLd('product', null);
    if (!currentPath.startsWith('/blog/')) setDynamicJsonLd('article', null);
    return initRevealObserver();
  }, [currentPath]);

  if (currentPath === '/admin' || currentPath.startsWith('/admin/')) {
    return <AdminDashboardPage />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-cream pb-16 text-charcoal md:pb-0">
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

      <div className="fixed bottom-20 left-4 z-40 flex items-center gap-2.5 md:bottom-5 md:left-5">
        <a
          href={`${SITE_CONFIG.whatsappUrl}?text=${encodeURIComponent(
            `Hi Shroom Bros UK, I'm currently browsing ${SITE_CONFIG.domain}${currentPath} and have a question.`
          )}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat on WhatsApp"
          title="Chat on WhatsApp"
          className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-[#25D366]/50 bg-white/95 text-[#25D366] shadow-[0_6px_22px_rgba(37,211,102,0.22)] backdrop-blur-sm transition-transform hover:scale-105 hover:border-[#25D366]"
        >
          <WhatsAppIcon className="h-6 w-6" />
        </a>

        {showBackToTop && (
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="Back to top"
            title="Back to top"
            className="sb-modal-in sb-btn-press inline-flex h-12 w-12 items-center justify-center rounded-full border border-[#eaeaec] bg-white/95 text-charcoal shadow-[0_6px_22px_rgba(36,39,45,0.12)] backdrop-blur-sm hover:border-forest hover:text-forest"
          >
            <ArrowUp className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
      </div>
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
