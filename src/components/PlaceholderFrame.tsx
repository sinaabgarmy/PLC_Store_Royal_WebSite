import React from 'react';
import { ImageOff } from 'lucide-react';

interface PlaceholderFrameProps {
  kind?: 'product' | 'panel';
  className?: string;
}

export function PlaceholderFrame({ kind = 'product', className = '' }: PlaceholderFrameProps) {
  const label =
    kind === 'panel'
      ? '«عکس واقعی این تابلو باید اینجا قرار گیرد»'
      : '«عکس واقعی این محصول باید اینجا قرار گیرد»';

  return (
    <div
      className={`flex flex-col items-center justify-center bg-[#EEF1F5] border border-[#E3E8ED] text-[#5A6875] px-4 py-6 text-center ${className}`}
    >
      <ImageOff className="w-6 h-6 text-[#8B97A3] mb-2" aria-hidden="true" />
      <span className="text-[12px] font-medium leading-relaxed">{label}</span>
    </div>
  );
}
