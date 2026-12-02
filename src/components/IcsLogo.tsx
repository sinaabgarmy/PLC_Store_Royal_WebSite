import React from 'react';

export type IcsLogoVariant = 'horizontal' | 'stacked' | 'icon';

interface IcsLogoProps {
  variant?: IcsLogoVariant;
  size?: number;
  showTagline?: boolean;
  darkSurface?: boolean;
  className?: string;
}

export function IcsMonogramSvg({ size = 36 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="40" height="40" rx="10" fill="#0B2239" />
      <rect x="8.5" y="10" width="4" height="20" rx="2" fill="#CBD5E1" />
      <path
        d="M23.5 11.5C19.2 11.5 16 14.9 16 20C16 25.1 19.2 28.5 23.5 28.5"
        stroke="#38BDF8"
        strokeWidth="3.8"
        strokeLinecap="round"
      />
      <path
        d="M27.5 14.5C29.4 14.5 31 15.8 31 17.5C31 19.4 29.4 20 27.6 20.5C25.9 21 24.5 21.7 24.5 23.5C24.5 25.3 26.2 26.5 28.4 26.5C30.2 26.5 31.3 25.7 32 24.8"
        stroke="#CBD5E1"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function IcsLogo({
  variant = 'horizontal',
  size = 36,
  showTagline = false,
  darkSurface = false,
  className = '',
}: IcsLogoProps) {
  if (variant === 'icon') {
    return <IcsMonogramSvg size={size} />;
  }

  const titleColor = darkSurface ? 'text-white' : 'text-[#0B2239]';
  const subtitleColor = darkSurface ? 'text-[#CBD5E1]' : 'text-[#5A6875]';

  if (variant === 'stacked') {
    return (
      <div className={`inline-flex flex-col items-center gap-2 text-center ${className}`}>
        <IcsMonogramSvg size={Math.max(36, size)} />
        <div>
          <div className={`text-[15px] font-extrabold leading-tight ${titleColor}`}>
            سیستم‌های کنترل هوشمند
          </div>
          {showTagline && (
            <div className={`text-[12px] font-medium mt-0.5 ${subtitleColor}`}>
              تابلو برق صنعتی، قطعات اتوماسیون و مشاوره مهندسی
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      <IcsMonogramSvg size={size} />
      <div className="flex flex-col">
        <span className={`text-[15px] font-extrabold leading-tight ${titleColor}`}>
          سیستم‌های کنترل هوشمند
        </span>
        {showTagline && (
          <span className={`text-[11px] font-medium leading-tight mt-0.5 ${subtitleColor}`}>
            تابلو برق صنعتی، قطعات اتوماسیون و مشاوره مهندسی
          </span>
        )}
      </div>
    </div>
  );
}
