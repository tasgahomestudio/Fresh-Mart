import { useState } from 'react';
import { Leaf, Sprout } from 'lucide-react';
import { Language, Product } from '../types';

interface ProductVisualProps {
  product: Product;
  lang: Language;
}

export function ProductVisual({ product, lang }: ProductVisualProps) {
  const [imgError, setImgError] = useState(false);
  const title = lang === 'ar' ? product.nameAr : product.nameFr;

  if (product.imageSrc && !imgError) {
    return (
      <div className="relative h-32 sm:h-36 w-full overflow-hidden bg-[#F3F3EF]">
        <img
          src={product.imageSrc}
          alt={title}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.04]"
        />
      </div>
    );
  }

  return (
    <div className="relative h-32 sm:h-36 w-full overflow-hidden bg-[#F3F3EF] flex flex-col items-center justify-center p-3 border-b border-stone-200/70">
      {product.svgKind === 'herbs' && <HerbsIllustration />}
      {product.svgKind === 'dates' && <DatesIllustration />}
      {product.svgKind === 'kefta' && <KeftaIllustration />}
      {product.svgKind === 'chicken' && <ChickenIllustration />}
      {!product.svgKind && (
        <div className="flex flex-col items-center gap-1.5 text-center text-[#5C635A]">
          {product.category === 'meat' ? (
            <Sprout className="h-6 w-6 text-[#1B4D3E]/70" />
          ) : (
            <Leaf className="h-6 w-6 text-[#1B4D3E]/70" />
          )}
          <span className="text-xs font-medium text-[#141814] max-w-[140px] truncate">{title}</span>
        </div>
      )}
    </div>
  );
}

interface ProductThumbProps {
  imageSrc?: string;
  svgKind?: Product['svgKind'];
  alt: string;
  className?: string;
}

export function ProductThumb({
  imageSrc,
  svgKind,
  alt,
  className = 'h-14 w-14',
}: ProductThumbProps) {
  const [imgError, setImgError] = useState(false);

  if (imageSrc && !imgError) {
    return (
      <div
        className={`relative shrink-0 overflow-hidden rounded-xl border border-stone-200/80 bg-[#F3F3EF] ${className}`}
      >
        <img
          src={imageSrc}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-xl border border-stone-200/80 bg-[#F3F3EF] flex items-center justify-center p-1 ${className}`}
    >
      {svgKind === 'herbs' && <HerbsIllustration compact />}
      {svgKind === 'dates' && <DatesIllustration compact />}
      {svgKind === 'kefta' && <KeftaIllustration compact />}
      {svgKind === 'chicken' && <ChickenIllustration compact />}
      {!svgKind && <Leaf className="h-5 w-5 text-[#1B4D3E]/75" />}
    </div>
  );
}

function HerbsIllustration({ compact = false }: { compact?: boolean }) {
  return (
    <svg viewBox="0 0 240 160" className={compact ? 'h-full w-full' : 'h-32 w-48'} aria-hidden="true">
      <ellipse cx="120" cy="134" rx="76" ry="12" fill="#E4E4DC" />
      <path d="M90 124 C95 92, 108 66, 118 32" stroke="#1B4D3E" strokeWidth="3.2" fill="none" strokeLinecap="round" />
      <path d="M120 124 C122 86, 126 60, 128 24" stroke="#24624F" strokeWidth="3.2" fill="none" strokeLinecap="round" />
      <path d="M148 124 C142 94, 134 68, 138 36" stroke="#1B4D3E" strokeWidth="3.2" fill="none" strokeLinecap="round" />
      <ellipse cx="96" cy="72" rx="16" ry="9" transform="rotate(-32 96 72)" fill="#2F7A5D" />
      <ellipse cx="114" cy="52" rx="14" ry="8" transform="rotate(24 114 52)" fill="#3C8D6D" />
      <ellipse cx="138" cy="64" rx="15" ry="9" transform="rotate(28 138 64)" fill="#2F7A5D" />
      <ellipse cx="102" cy="96" rx="17" ry="9" transform="rotate(-24 102 96)" fill="#225E48" />
      <ellipse cx="144" cy="92" rx="16" ry="9" transform="rotate(22 144 92)" fill="#3C8D6D" />
      <rect x="100" y="114" width="42" height="10" rx="3" fill="#C88A1E" />
      <path d="M106 114 L106 124 M136 114 L136 124" stroke="#8E5F11" strokeWidth="1.5" />
    </svg>
  );
}

function DatesIllustration({ compact = false }: { compact?: boolean }) {
  return (
    <svg viewBox="0 0 240 160" className={compact ? 'h-full w-full' : 'h-32 w-48'} aria-hidden="true">
      <ellipse cx="120" cy="134" rx="78" ry="12" fill="#E4E4DC" />
      <path d="M56 108 Q120 132 184 108 L174 126 Q120 142 66 126 Z" fill="#D9D7CE" stroke="#BFBDB2" strokeWidth="1.5" />
      <ellipse cx="96" cy="94" rx="22" ry="13" transform="rotate(-18 96 94)" fill="#5E331B" />
      <ellipse cx="126" cy="90" rx="23" ry="13" transform="rotate(14 126 90)" fill="#733F21" />
      <ellipse cx="148" cy="100" rx="21" ry="12" transform="rotate(-10 148 100)" fill="#4D2915" />
      <ellipse cx="112" cy="106" rx="22" ry="12" transform="rotate(6 112 106)" fill="#68381D" />
      <path d="M88 90 Q98 87 106 91" stroke="#9C5D36" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <path d="M118 85 Q128 83 136 88" stroke="#9C5D36" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <path d="M104 102 Q114 100 122 104" stroke="#9C5D36" strokeWidth="1.8" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function KeftaIllustration({ compact = false }: { compact?: boolean }) {
  return (
    <svg viewBox="0 0 240 160" className={compact ? 'h-full w-full' : 'h-32 w-48'} aria-hidden="true">
      <ellipse cx="120" cy="134" rx="80" ry="12" fill="#E4E4DC" />
      <path d="M46 76 L194 64 L184 124 L56 128 Z" fill="#EFECE4" stroke="#D5CFC1" strokeWidth="1.5" />
      <circle cx="92" cy="96" r="18" fill="#8E2B25" />
      <circle cx="122" cy="92" r="19" fill="#9E332C" />
      <circle cx="150" cy="98" r="17" fill="#822520" />
      <circle cx="108" cy="108" r="16" fill="#9E332C" />
      <circle cx="136" cy="108" r="16" fill="#8E2B25" />
      <path d="M86 92 L90 94 M118 86 L124 89 M146 95 L152 93 M105 106 L112 104" stroke="#2F7A5D" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="168" cy="78" r="6" fill="#C88A1E" opacity="0.85" />
    </svg>
  );
}

function ChickenIllustration({ compact = false }: { compact?: boolean }) {
  return (
    <svg viewBox="0 0 240 160" className={compact ? 'h-full w-full' : 'h-32 w-48'} aria-hidden="true">
      <ellipse cx="120" cy="134" rx="80" ry="12" fill="#E4E4DC" />
      <path d="M48 78 L192 68 L182 124 L58 128 Z" fill="#EFECE4" stroke="#D5CFC1" strokeWidth="1.5" />
      <path d="M76 98 C76 82, 108 76, 126 90 C138 100, 122 114, 96 114 C82 114, 76 108, 76 98 Z" fill="#F2CFC2" stroke="#DCAEA0" strokeWidth="1.5" />
      <path d="M114 96 C116 80, 148 76, 164 90 C174 100, 158 114, 134 114 C120 114, 112 106, 114 96 Z" fill="#F5D7CC" stroke="#DCAEA0" strokeWidth="1.5" />
      <path d="M168 74 C174 62, 182 54, 190 48" stroke="#1B4D3E" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <ellipse cx="179" cy="61" rx="7" ry="3.5" transform="rotate(-35 179 61)" fill="#2F7A5D" />
      <ellipse cx="186" cy="54" rx="6" ry="3" transform="rotate(20 186 54)" fill="#3C8D6D" />
    </svg>
  );
}
