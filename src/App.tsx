import React, { useEffect } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { Layout } from './components/Layout.tsx';
import { QuoteCompareProvider } from './context/QuoteCompareContext.tsx';
import { BrandsPage } from './pages/BrandsPage.tsx';
import { ComparePage } from './pages/ComparePage.tsx';
import { ConsultPage } from './pages/ConsultPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { IndustryDetailPage } from './pages/IndustryDetailPage.tsx';
import { PanelRequestPage } from './pages/PanelRequestPage.tsx';
import { PanelsIndexPage } from './pages/PanelsIndexPage.tsx';
import { PriceListPage } from './pages/PriceListPage.tsx';
import { ProductDetailPage } from './pages/ProductDetailPage.tsx';
import { ProjectsPage } from './pages/ProjectsPage.tsx';
import { QuotePage } from './pages/QuotePage.tsx';
import { ShopPage } from './pages/ShopPage.tsx';
import { TrackPage } from './pages/TrackPage.tsx';
import { AboutPage, BlogArticlePage, ContactPage, FaqPage } from './pages/TrustPages.tsx';
import { AdminAuthProvider } from './pages/admin/AdminAuthContext.tsx';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage.tsx';
import { AdminLayout } from './pages/admin/AdminLayout.tsx';
import { AdminPricesPage } from './pages/admin/AdminPricesPage.tsx';
import { AdminProductsPage } from './pages/admin/AdminProductsPage.tsx';
import {
  AdminConsultationsPage,
  AdminIndustriesPage,
  AdminMediaPage,
  AdminQuotesPage,
} from './pages/admin/AdminQueuesPage.tsx';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function NotFoundPage() {
  return (
    <div className="max-w-[720px] mx-auto px-4 py-16 text-center">
      <div className="ics-card p-8 space-y-4">
        <h1 className="text-[26px] font-extrabold text-[#0B2239]">صفحه مورد نظر یافت نشد</h1>
        <p className="text-[14px] text-[#5A6875]">
          نشانی واردشده تغییر کرده یا موجود نیست. می‌توانید از صفحه اصلی یا فروشگاه قطعات ادامه دهید.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            to="/"
            className="min-h-[44px] px-5 rounded-[12px] bg-[#0B2239] text-white text-[14px] font-bold inline-flex items-center"
          >
            صفحه اصلی
          </Link>
          <Link
            to="/shop"
            className="min-h-[44px] px-5 rounded-[12px] border border-[#E3E8ED] bg-white text-[#0B2239] text-[14px] font-bold inline-flex items-center"
          >
            فروشگاه قطعات
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <QuoteCompareProvider>
        <Routes>
          {/* Protected Admin Routes (never linked from public nav) */}
          <Route
            path="/admin"
            element={
              <AdminAuthProvider>
                <AdminLayout />
              </AdminAuthProvider>
            }
          >
            <Route index element={<AdminDashboardPage />} />
            <Route path="products" element={<AdminProductsPage />} />
            <Route path="prices" element={<AdminPricesPage />} />
            <Route path="quotes" element={<AdminQuotesPage />} />
            <Route path="consultations" element={<AdminConsultationsPage />} />
            <Route path="industries" element={<AdminIndustriesPage />} />
            <Route path="media" element={<AdminMediaPage />} />
          </Route>

          {/* Public Routes wrapped in Main Layout */}
          <Route
            path="*"
            element={
              <Layout>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/panels" element={<PanelsIndexPage />} />
                  <Route path="/panels/request" element={<PanelRequestPage />} />
                  <Route path="/panels/request/:code" element={<PanelRequestPage />} />
                  <Route path="/panels/:industry" element={<IndustryDetailPage />} />

                  <Route path="/shop" element={<ShopPage />} />
                  <Route path="/shop/:category" element={<ShopPage />} />
                  <Route path="/shop/:category/:sub" element={<ShopPage />} />
                  <Route path="/product/:slug" element={<ProductDetailPage />} />

                  <Route path="/brands" element={<BrandsPage />} />
                  <Route path="/brands/:brand" element={<BrandsPage />} />

                  <Route path="/price-list" element={<PriceListPage />} />
                  <Route path="/price-list/:category" element={<PriceListPage />} />

                  <Route path="/compare" element={<ComparePage />} />
                  <Route path="/quote" element={<QuotePage />} />
                  <Route path="/consult" element={<ConsultPage />} />
                  <Route path="/track" element={<TrackPage />} />
                  <Route path="/track/:code" element={<TrackPage />} />

                  <Route path="/projects" element={<ProjectsPage />} />
                  <Route path="/projects/:slug" element={<ProjectsPage />} />

                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/faq" element={<FaqPage />} />
                  <Route path="/blog/:slug" element={<BlogArticlePage />} />

                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </Layout>
            }
          />
        </Routes>
      </QuoteCompareProvider>
    </BrowserRouter>
  );
}
