import { useEffect, useMemo, useState } from 'react';
import { AiConsultantView } from './components/AiConsultantView.tsx';
import { CartDrawer, type CartItem } from './components/CartDrawer.tsx';
import { HomeView } from './components/HomeView.tsx';
import { BrandMark, Navbar, type ActiveTab } from './components/Navbar.tsx';
import { PanelConfiguratorView } from './components/PanelConfiguratorView.tsx';
import { ProjectsView } from './components/ProjectsView.tsx';
import { StoreCatalogView } from './components/StoreCatalogView.tsx';
import { TechnicianPortalView } from './components/TechnicianPortalView.tsx';
import type {
  CatalogPart,
  GeneratedBomReport,
  ProjectWorkflowStage,
  SavedProjectRecord,
} from './types/automation.ts';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);

  const [projects, setProjects] = useState<SavedProjectRecord[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(true);

  const [consultantBom, setConsultantBom] = useState<GeneratedBomReport | null>(null);
  const [consultantTitle, setConsultantTitle] = useState('');

  useEffect(() => {
    let mounted = true;
    fetch('/api/projects')
      .then((res) => res.json())
      .then((data) => {
        if (mounted && Array.isArray(data.projects)) {
          setProjects(data.projects);
        }
      })
      .catch((err) => console.error('Failed to load projects:', err))
      .finally(() => {
        if (mounted) setProjectsLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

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

  const handleProjectSaved = (project: SavedProjectRecord) => {
    setProjects((prev) => [project, ...prev]);
  };

  const handleStageChange = async (id: string, stage: ProjectWorkflowStage) => {
    const resp = await fetch(`/api/projects/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stage }),
    });
    if (resp.ok) {
      const data = await resp.json();
      setProjects((prev) => prev.map((p) => (p.id === id ? data.project : p)));
    }
  };

  const handleApplyAiBom = (report: GeneratedBomReport, title: string) => {
    setConsultantBom(report);
    setConsultantTitle(title);
    setActiveTab('configurator');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigate = (tab: ActiveTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
          <HomeView onNavigate={handleNavigate} onAddPart={handleAddPart} />
        )}

        {activeTab === 'store' && (
          <StoreCatalogView onAddPart={handleAddPart} cartQuantities={cartQuantities} />
        )}

        {activeTab === 'configurator' && (
          <PanelConfiguratorView
            externalReport={consultantBom}
            externalTitle={consultantTitle}
            onClearExternalReport={() => {
              setConsultantBom(null);
              setConsultantTitle('');
            }}
            onProjectSaved={handleProjectSaved}
          />
        )}

        {activeTab === 'consultant' && (
          <AiConsultantView onApplyBomToConfigurator={handleApplyAiBom} />
        )}

        {activeTab === 'technician' && (
          <TechnicianPortalView onProjectSaved={handleProjectSaved} />
        )}

        {activeTab === 'projects' && (
          <ProjectsView
            projects={projects}
            loading={projectsLoading}
            onStageChange={handleStageChange}
          />
        )}
      </main>

      <footer className="bg-white border-t border-slate-200 mt-16 no-print">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <BrandMark />
            <p className="text-xs text-slate-500 max-w-md">
              فروشگاه تخصصی تجهیزات PLC و اتوماسیون صنعتی، طراحی مهندسی با EPLAN P8 و ساخت تابلو برق کارخانجات.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-slate-600">
            <button type="button" onClick={() => handleNavigate('store')} className="hover:text-slate-900 cursor-pointer">
              فروشگاه قطعات
            </button>
            <button type="button" onClick={() => handleNavigate('configurator')} className="hover:text-slate-900 cursor-pointer">
              طراحی تابلو و BOM
            </button>
            <button type="button" onClick={() => handleNavigate('consultant')} className="hover:text-slate-900 cursor-pointer">
              مشاور هوشمند
            </button>
            <button type="button" onClick={() => handleNavigate('technician')} className="hover:text-slate-900 cursor-pointer">
              پنل کارشناس فنی
            </button>
            <button type="button" onClick={() => handleNavigate('projects')} className="hover:text-slate-900 cursor-pointer">
              پروژه‌ها و EPLAN
            </button>
          </div>
        </div>
      </footer>

      <CartDrawer
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cartItems}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={() => setCartItems([])}
        onProjectSaved={handleProjectSaved}
      />
    </div>
  );
}
