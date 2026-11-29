import { useCallback, useEffect, useMemo, useState } from 'react';
import { CartDrawer, type CartItem } from './components/CartDrawer.tsx';
import { HomeView } from './components/HomeView.tsx';
import { BrandMark, Navbar, type ActiveTab } from './components/Navbar.tsx';
import { OwnerPortalView } from './components/OwnerPortalView.tsx';
import { PanelHubView } from './components/PanelHubView.tsx';
import { StoreCatalogView } from './components/StoreCatalogView.tsx';
import { TechnicianPortalView } from './components/TechnicianPortalView.tsx';
import { INITIAL_CATALOG_PARTS } from './data/catalog.ts';
import type { CatalogPart, FactoryIndustryType } from './types/automation.ts';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [catalog, setCatalog] = useState<CatalogPart[]>(INITIAL_CATALOG_PARTS);
  const [selectedIndustry, setSelectedIndustry] = useState<FactoryIndustryType>('food_pharma');
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);

  const loadCatalog = useCallback(() => {
    fetch('/api/catalog')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.parts) && data.parts.length > 0) {
          setCatalog(data.parts);
        }
      })
      .catch((err) => console.error('Failed to load catalog:', err));
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const cartQuantities = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of cartItems) {
      map[item.part.sku] = item.quantity;
    }
    return map;
  }, [cartItems]);

  const totalCartCount = useMemo(
    () => cartItems.reduce((sum, i) => sum + i.quantity, 0),
    [cartItems]
  );

  const handleAddPart = (part: CatalogPart) => {
    setCartItems((prev) => {
      const existing = prev.find((i) => i.part.sku === part.sku);
      if (existing) {
        return prev.map((i) =>
          i.part.sku === part.sku ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { part, quantity: 1 }];
    });
  };

  const handleUpdateCartQty = (sku: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((i) => (i.part.sku === sku ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  };

  const handleRemoveCartItem = (sku: string) => {
    setCartItems((prev) => prev.filter((i) => i.part.sku !== sku));
  };

  const handleNavigate = (tab: ActiveTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectIndustryAndGo = (industry: FactoryIndustryType) => {
    setSelectedIndustry(industry);
    handleNavigate('panel_hub');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <Navbar
        activeTab={activeTab}
        onNavigate={handleNavigate}
        cartCount={totalCartCount}
        onOpenCart={() => setCartOpen(true)}
      />

      <main className="flex-1">
        {activeTab === 'home' && (
          <HomeView
            catalog={catalog}
            onNavigate={handleNavigate}
            onSelectIndustryAndGo={handleSelectIndustryAndGo}
            onAddPart={handleAddPart}
          />
        )}

        {activeTab === 'store' && (
          <StoreCatalogView
            catalog={catalog}
            onAddPart={handleAddPart}
            cartQuantities={cartQuantities}
          />
        )}

        {activeTab === 'panel_hub' && (
          <PanelHubView
            catalog={catalog}
            initialIndustry={selectedIndustry}
            onProjectSaved={() => {}}
          />
        )}

        {activeTab === 'technician' && (
          <TechnicianPortalView onProjectSaved={() => {}} />
        )}

        {activeTab === 'owner' && (
          <OwnerPortalView catalog={catalog} onCatalogChanged={loadCatalog} />
        )}
      </main>

      <footer className="bg-[#060E1C] text-slate-300 border-t border-slate-800 mt-16 no-print">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <BrandMark />
            <p className="text-xs text-slate-400 max-w-md">
              سیستم‌های کنترل هوشمند ICS — تامین تجهیزات اتوماسیون صنعتی، مهندسی EPLAN P8 و ساخت تابلو برق تخصصی کارخانجات.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-slate-300">
            <button type="button" onClick={() => handleNavigate('store')} className="hover:text-white cursor-pointer">
              فروشگاه قطعات
            </button>
            <button type="button" onClick={() => handleNavigate('panel_hub')} className="hover:text-white cursor-pointer">
              طراحی تابلو و مشاوره
            </button>
            <button type="button" onClick={() => handleNavigate('technician')} className="hover:text-white cursor-pointer">
              ثبت بازدید کارشناس
            </button>
            <button type="button" onClick={() => handleNavigate('owner')} className="hover:text-white cursor-pointer">
              پنل مدیریت
            </button>
          </div>
        </div>
      </footer>

      <CartDrawer
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        catalog={catalog}
        items={cartItems}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={() => setCartItems([])}
        onProjectSaved={() => {}}
      />
    </div>
  );
}
