import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Breadcrumbs } from '../components/Breadcrumbs.tsx';
import { PlaceholderFrame } from '../components/PlaceholderFrame.tsx';
import { updatePageMeta } from '../lib/format.ts';

interface ProjectGalleryItem {
  slug: string;
  titleFa: string;
  scopeFa: string;
  resultFa: string;
  yearFa: string;
  imageUrl: string;
  clientPermissionFa: string;
  industrySlug: string;
  industryNameFa: string;
}

export function ProjectsPage() {
  const { slug } = useParams<{ slug?: string }>();
  const [projects, setProjects] = useState<ProjectGalleryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    updatePageMeta(
      'گالری پروژه‌ها و تابلوهای ساخته‌شده | ICS',
      'نمونه تابلوهای توزیع و فرمان صنعتی به تفکیک صنعت همراه با وضعیت مجوز انتشار کارفرما.'
    );
    fetch('/api/projects')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.projects) setProjects(d.projects);
      })
      .finally(() => setLoading(false));
  }, []);

  if (slug) {
    const item = projects.find((p) => p.slug === slug);
    return (
      <div className="max-w-[960px] mx-auto px-4 py-8 space-y-6">
        <Breadcrumbs
          items={[
            { label: 'نمونه پروژه‌ها', to: '/projects' },
            { label: item?.titleFa || 'جزئیات پروژه' },
          ]}
        />
        {loading ? (
          <div className="h-[320px] rounded-[16px] ics-skeleton" />
        ) : item ? (
          <div className="ics-card overflow-hidden">
            <div className="h-[280px] sm:h-[360px] bg-[#EEF1F5]">
              {item.imageUrl ? (
                <img src={item.imageUrl} alt={item.titleFa} className="w-full h-full object-cover" />
              ) : (
                <PlaceholderFrame kind="panel" className="w-full h-full border-0" />
              )}
            </div>
            <div className="p-6 sm:p-8 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to={`/panels/${item.industrySlug}`}
                  className="px-3 py-1 rounded-full bg-[#EEF1F5] text-[#0B2239] text-[12px] font-bold"
                >
                  {item.industryNameFa}
                </Link>
                <span className="px-3 py-1 rounded-full bg-[#F6F7F9] border border-[#E3E8ED] text-[#5A6875] text-[12px]">
                  {item.clientPermissionFa}
                </span>
              </div>
              <h1 className="text-[24px] font-extrabold text-[#0F1D2B]">{item.titleFa}</h1>
              <p className="text-[14px] text-[#5A6875] leading-relaxed">{item.scopeFa}</p>
              <div className="p-4 rounded-[12px] bg-[#F6F7F9] border border-[#E3E8ED] text-[13px]">
                <strong>نتیجه ثبت‌شده: </strong>
                <span>{item.resultFa}</span>
              </div>
              <div className="pt-2">
                <Link
                  to={`/panels/request?industry=${encodeURIComponent(item.industrySlug)}`}
                  className="min-h-[44px] px-5 rounded-[12px] bg-[#E8730C] text-white text-[13px] font-bold inline-flex items-center gap-2"
                >
                  <span>درخواست تابلو مشابه</span>
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <div className="ics-card p-8 text-center">پروژه یافت نشد.</div>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 py-8 space-y-8">
      <Breadcrumbs items={[{ label: 'گالری پروژه‌ها' }]} />
      <div>
        <h1 className="text-[26px] sm:text-[34px] font-extrabold text-[#0B2239]">
          گالری پروژه‌ها و سوابق طراحی
        </h1>
        <p className="text-[14px] text-[#5A6875] mt-1">
          عکس‌ها و نتایج میدانی تنها با مجوز رسمی کارفرما منتشر می‌شوند و هیچ مورد ساختگی در سایت قرار نمی‌گیرد.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-[280px] rounded-[16px] ics-skeleton" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {projects.map((p) => (
            <Link key={p.slug} to={`/projects/${p.slug}`} className="ics-card ics-card-interactive overflow-hidden flex flex-col">
              <div className="aspect-[4/3] w-full bg-[#EEF1F5]">
                {p.imageUrl ? (
                  <img src={p.imageUrl} alt={p.titleFa} className="w-full h-full object-cover" />
                ) : (
                  <PlaceholderFrame kind="panel" className="w-full h-full border-0" />
                )}
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold text-[#0B2239] bg-[#EEF1F5] px-2.5 py-0.5 rounded-full">
                    {p.industryNameFa}
                  </span>
                  <h2 className="text-[15px] font-extrabold text-[#0F1D2B] mt-2.5">{p.titleFa}</h2>
                  <p className="text-[12px] text-[#5A6875] mt-1 line-clamp-2">{p.scopeFa}</p>
                </div>
                <div className="text-[11px] text-[#8B97A3] pt-2 border-t border-[#E3E8ED]">
                  نتیجه: {p.resultFa}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
