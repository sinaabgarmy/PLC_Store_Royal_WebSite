import React, { useState } from 'react';

interface GlossaryTermProps {
  termFa: string;
  glossFa: string;
  detailFa: string;
}

export function GlossaryTerm({ termFa, glossFa, detailFa }: GlossaryTermProps) {
  const [open, setOpen] = useState(false);

  return (
    <span className="inline-flex flex-wrap items-center gap-1.5 align-middle">
      <span className="font-bold text-[#0F1D2B]">{termFa}</span>
      <span className="text-[#5A6875] text-[13px]">({glossFa})</span>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={`توضیح بیشتر درباره ${termFa}`}
        className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#EEF1F5] border border-[#E3E8ED] text-[12px] font-bold text-[#0B2239] hover:bg-[#E3E8ED] transition-colors cursor-pointer"
      >
        ؟
      </button>
      {open && (
        <span className="w-full mt-1.5 block rounded-[12px] bg-[#EEF1F5] border border-[#E3E8ED] px-3 py-2 text-[13px] text-[#0F1D2B] leading-relaxed">
          {detailFa}
        </span>
      )}
    </span>
  );
}
