const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export function toPersianDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)] ?? d);
}

export function formatPriceFa(amountToman: number): string {
  if (!amountToman || amountToman <= 0) return 'استعلام قیمت';
  return new Intl.NumberFormat('fa-IR').format(Math.round(amountToman));
}

export function formatNumberFa(num: number): string {
  return new Intl.NumberFormat('fa-IR').format(num);
}

export function formatPercentFa(pct: number): string {
  const abs = Math.abs(pct).toFixed(1).replace(/\.0$/, '');
  return `${toPersianDigits(abs)}٪`;
}

export function formatShortDateFa(iso: string | null | undefined): string {
  if (!iso) return 'نامشخص';
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      month: 'long',
      day: 'numeric',
    }).format(new Date(iso));
  } catch {
    return 'نامشخص';
  }
}

export function formatFullDateTimeFa(iso: string | null | undefined): string {
  if (!iso) return 'نامشخص';
  try {
    const d = new Date(iso);
    const now = new Date();
    const sameDay =
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate();
    const timeStr = new Intl.DateTimeFormat('fa-IR', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
    if (sameDay) {
      return `امروز ${timeStr}`;
    }
    const dateStr = new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(d);
    return `${dateStr} - ${timeStr}`;
  } catch {
    return 'نامشخص';
  }
}

export function updatePageMeta(title: string, description: string): void {
  document.title = title;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) metaDesc.setAttribute('content', description);
  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) ogTitle.setAttribute('content', title);
  const ogDesc = document.querySelector('meta[property="og:description"]');
  if (ogDesc) ogDesc.setAttribute('content', description);
}
