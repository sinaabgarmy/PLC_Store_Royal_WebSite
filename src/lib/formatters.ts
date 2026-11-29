import type { GeneratedBomReport } from '../types/automation.ts';

export function formatNumberFa(num: number): string {
  return new Intl.NumberFormat('fa-IR').format(num);
}

export function formatDateFa(isoDate: string): string {
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(new Date(isoDate));
  } catch {
    return isoDate;
  }
}

export function exportBomToCsv(
  projectTitle: string,
  companyName: string,
  report: GeneratedBomReport
): void {
  const headers = [
    'ردیف',
    'کد فنی (SKU)',
    'نام تجهیز',
    'برند',
    'دسته‌بندی',
    'تعداد',
    'واحد',
    'توضیح مهندسی / کاربرد در تابلو',
  ];

  const rows = report.items.map((item, idx) => [
    String(idx + 1),
    item.sku,
    item.nameFa,
    item.brand,
    item.categoryFa,
    String(item.quantity),
    item.unit,
    item.engineeringReasonFa,
  ]);

  rows.push([
    '',
    'EPLAN-SPEC',
    `خلاصه مشخصات فنی: ${projectTitle} (${companyName || 'کارفرما'})`,
    'ICS',
    'مشخصات کل تابلو',
    '1',
    'پروژه',
    `توان: ${report.calculations.totalPowerKw}kW | جریان: ${report.calculations.estimatedCurrentA}A | کلید اصلی: ${report.calculations.recommendedMainBreakerA}A | ابعاد: ${report.calculations.recommendedEnclosureSizeCm}cm (${report.calculations.ipRating})`,
  ]);

  const escapeCsv = (cell: string) => `"${cell.replace(/"/g, '""')}"`;
  const csvContent =
    '\uFEFF' +
    [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeName = (projectTitle || 'BOM').replace(/[^\u0600-\u06FFa-zA-Z0-9_-]+/g, '_');
  link.href = url;
  link.download = `ICS-BOM-${safeName}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
