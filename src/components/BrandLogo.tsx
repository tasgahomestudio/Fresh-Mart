import { useId } from 'react';

export function stripDotMa(name: string): string {
  return name.replace(/\.ma(?=\s|$)/gi, '').trim();
}

interface BrandIconProps {
  className?: string;
  title?: string;
  variant?: 'rounded' | 'square';
}

export function BrandIcon({
  className = 'h-9 w-9',
  title,
  variant = 'rounded',
}: BrandIconProps) {
  const uid = useId().replace(/:/g, '');
  const orangeGradId = `go-orange-${uid}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 512 512"
      fill="none"
      className={className}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <defs>
        <linearGradient
          id={orangeGradId}
          x1="256"
          y1="120"
          x2="350"
          y2="260"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FB923C" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
      </defs>

      {/* Deep Green Badge Surface */}
      <rect
        width="512"
        height="512"
        rx={variant === 'rounded' ? 118 : 0}
        fill="var(--brand-accent, #1B4D3E)"
      />
      <rect
        width="512"
        height="512"
        rx={variant === 'rounded' ? 118 : 0}
        fill="#000000"
        fillOpacity="0.06"
      />

      {/* Moroccan Arch Framed in Vibrant Orange */}
      <path
        d="M106 392V234C106 154 172 98 256 64C340 98 406 154 406 234V392C406 418 386 436 360 436H152C126 436 106 418 106 392Z"
        fill="#FFFFFF"
        fillOpacity="0.09"
        stroke="#F97316"
        strokeOpacity="0.9"
        strokeWidth="6"
      />

      {/* 8-Point Moroccan Orange Star */}
      <g transform="translate(256 118)">
        <rect x="-15" y="-15" width="30" height="30" rx="2" fill="#FB923C" />
        <rect
          x="-15"
          y="-15"
          width="30"
          height="30"
          rx="2"
          transform="rotate(45)"
          fill="#F97316"
        />
        <circle cx="0" cy="0" r="5" fill="var(--brand-accent, #1B4D3E)" />
      </g>

      {/* Fresh Market Green & Go Orange Leaves */}
      <path
        d="M254 252C208 250 176 220 174 176C218 176 248 208 254 252Z"
        fill="#4ADE80"
      />
      <path
        d="M258 252C304 250 336 220 338 176C294 176 264 208 258 252Z"
        fill={`url(#${orangeGradId})`}
      />
      <path
        d="M256 162C274 188 276 222 256 252C236 222 238 188 256 162Z"
        fill="#FAFAF8"
      />

      {/* Woven Market Basket */}
      <rect x="142" y="246" width="228" height="34" rx="17" fill="#FAFAF8" />
      <path
        d="M162 280H350L330 364C325 382 310 394 292 394H220C202 394 187 382 182 364L162 280Z"
        fill="#FAFAF8"
      />
      <rect x="176" y="292" width="160" height="8" rx="4" fill="#EA580C" />

      {/* Green Basket Cutouts */}
      <rect
        x="206"
        y="314"
        width="16"
        height="56"
        rx="8"
        fill="var(--brand-accent, #1B4D3E)"
      />
      <rect
        x="248"
        y="314"
        width="16"
        height="56"
        rx="8"
        fill="var(--brand-accent, #1B4D3E)"
      />
      <rect
        x="290"
        y="314"
        width="16"
        height="56"
        rx="8"
        fill="var(--brand-accent, #1B4D3E)"
      />
    </svg>
  );
}

interface TwoToneBrandTextProps {
  brandName: string;
  surface?: 'light' | 'dark';
  className?: string;
}

export function TwoToneBrandText({
  brandName,
  surface = 'light',
  className = '',
}: TwoToneBrandTextProps) {
  const cleanName = stripDotMa(brandName) || 'GoMarket';
  const orangeClass = surface === 'dark' ? 'text-[#FB923C]' : 'text-[#EA580C]';
  const greenClass =
    surface === 'dark'
      ? 'text-[#4ADE80]'
      : 'text-[var(--brand-accent,#1B4D3E)]';

  // Match Latin "GoMarket" / "Go Market"
  const latinMatch = cleanName.match(/^(go)(\s*)(market)(.*)$/i);
  if (latinMatch) {
    const [, goPart, spacePart, marketPart, restPart] = latinMatch;
    return (
      <span className={className}>
        <span className={orangeClass}>{goPart}</span>
        {spacePart}
        <span className={greenClass}>
          {marketPart}
          {restPart}
        </span>
      </span>
    );
  }

  // Match Arabic "جو ماركت" / "جوماركت"
  const arabicMatch = cleanName.match(/^(جو|غو)(\s*)(ماركت)(.*)$/);
  if (arabicMatch) {
    const [, goPart, spacePart, marketPart, restPart] = arabicMatch;
    return (
      <span className={className}>
        <span className={orangeClass}>{goPart}</span>
        {spacePart}
        <span className={greenClass}>
          {marketPart}
          {restPart}
        </span>
      </span>
    );
  }

  // Fallback for any multi-word brand name: first word orange, rest green
  const words = cleanName.split(/\s+/);
  if (words.length >= 2) {
    const [first, ...rest] = words;
    return (
      <span className={className}>
        <span className={orangeClass}>{first}</span>{' '}
        <span className={greenClass}>{rest.join(' ')}</span>
      </span>
    );
  }

  return <span className={`${greenClass} ${className}`}>{cleanName}</span>;
}

interface BrandLogoProps {
  brandName: string;
  size?: 'sm' | 'md';
}

export function BrandLogo({ brandName, size = 'md' }: BrandLogoProps) {
  const iconDim = size === 'sm' ? 'h-8 w-8' : 'h-8 w-8 sm:h-9 sm:w-9';
  const textClasses =
    size === 'sm'
      ? 'text-lg font-bold tracking-tight'
      : 'text-lg sm:text-xl font-bold tracking-tight';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <BrandIcon className={`${iconDim} shrink-0 drop-shadow-xs`} />
      <TwoToneBrandText
        brandName={brandName}
        surface="light"
        className={`font-display ${textClasses}`}
      />
    </span>
  );
}
