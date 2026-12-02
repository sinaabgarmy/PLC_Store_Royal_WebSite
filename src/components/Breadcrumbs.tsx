import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';

export interface BreadcrumbCrumb {
  label: string;
  to?: string;
}

export function Breadcrumbs({ items }: { items: BreadcrumbCrumb[] }) {
  return (
    <nav aria-label="مسیر صفحه" className="text-[12px] text-[#5A6875] mb-5">
      <ol className="flex flex-wrap items-center gap-1.5">
        <li>
          <Link to="/" className="hover:text-[#0B2239] font-medium">
            صفحه اصلی
          </Link>
        </li>
        {items.map((item, idx) => (
          <React.Fragment key={idx}>
            <li aria-hidden="true">
              <ChevronLeft className="w-3.5 h-3.5 text-[#8B97A3]" />
            </li>
            <li>
              {item.to && idx < items.length - 1 ? (
                <Link to={item.to} className="hover:text-[#0B2239] font-medium">
                  {item.label}
                </Link>
              ) : (
                <span className="text-[#0F1D2B] font-bold">{item.label}</span>
              )}
            </li>
          </React.Fragment>
        ))}
      </ol>
    </nav>
  );
}
