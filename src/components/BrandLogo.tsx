import { useId } from 'react';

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
  const saffronGradId = `souk-saffron-${uid}`;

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
          id={saffronGradId}
          x1="256"
          y1="90"
          x2="360"
          y2="290"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>

      {/* Primary Badge Surface synced dynamically with website --brand-accent */}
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

      {/* Moroccan Arch Halo */}
      <path
        d="M106 392V234C106 154 172 98 256 64C340 98 406 154 406 234V392C406 418 386 436 360 436H152C126 436 106 418 106 392Z"
        fill="#FFFFFF"
        fillOpacity="0.09"
        stroke="#F59E0B"
        strokeOpacity="0.78"
        strokeWidth="6"
      />

      {/* 8-Point Moroccan Saffron Star */}
      <g transform="translate(256 118)">
        <rect x="-15" y="-15" width="30" height="30" rx="2" fill="#FBBF24" />
        <rect
          x="-15"
          y="-15"
          width="30"
          height="30"
          rx="2"
          transform="rotate(45)"
          fill="#FBBF24"
        />
        <circle cx="0" cy="0" r="5" fill="var(--brand-accent, #1B4D3E)" />
      </g>

      {/* Twin Fresh Leaves & Center Sprout */}
      <path
        d="M254 252C208 250 176 220 174 176C218 176 248 208 254 252Z"
        fill="#86EFAC"
      />
      <path
        d="M258 252C304 250 336 220 338 176C294 176 264 208 258 252Z"
        fill={`url(#${saffronGradId})`}
      />
      <path
        d="M256 162C274 188 276 222 256 252C236 222 238 188 256 162Z"
        fill="#FAFAF8"
      />

      {/* Woven Souk Basket */}
      <rect x="142" y="246" width="228" height="34" rx="17" fill="#FAFAF8" />
      <path
        d="M162 280H350L330 364C325 382 310 394 292 394H220C202 394 187 382 182 364L162 280Z"
        fill="#FAFAF8"
      />
      <rect x="176" y="292" width="160" height="8" rx="4" fill="#D97706" />

      {/* Geometric Cutouts */}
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

interface BrandLogoProps {
  brandName: string;
  size?: 'sm' | 'md';
  tone?: 'dark' | 'light';
}

export function BrandLogo({
  brandName,
  size = 'md',
  tone = 'dark',
}: BrandLogoProps) {
  const iconDim = size === 'sm' ? 'h-8 w-8' : 'h-8 w-8 sm:h-9 sm:w-9';
  const textClasses =
    size === 'sm'
      ? 'text-lg font-bold tracking-tight'
      : 'text-lg sm:text-xl font-bold tracking-tight';
  const inkClass = tone === 'light' ? 'text-[#FAFAF8]' : 'text-[#141814]';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <BrandIcon className={`${iconDim} shrink-0 drop-shadow-xs`} />
      <span className={`font-display ${textClasses} ${inkClass} flex items-center gap-1`}>
        <span>{brandName}</span>
        <span
          aria-hidden="true"
          className="inline-block h-1.5 w-1.5 rotate-45 rounded-[1px] bg-[#D97706] shrink-0"
        />
      </span>
    </span>
  );
}
