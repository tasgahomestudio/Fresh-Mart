import { useEffect } from 'react';
import { motion } from 'motion/react';
import { BrandIcon, stripDotMa, TwoToneBrandText } from './BrandLogo';

interface SplashScreenProps {
  brandNameFr: string;
  brandNameAr: string;
  onFinish: () => void;
}

const SPLASH_DURATION_MS = 2500;

export function SplashScreen({
  brandNameFr,
  brandNameAr,
  onFinish,
}: SplashScreenProps) {
  const cleanFr = stripDotMa(brandNameFr) || 'GoMarket';
  const cleanAr = stripDotMa(brandNameAr) || 'جو ماركت';

  useEffect(() => {
    const timer = window.setTimeout(() => {
      onFinish();
    }, SPLASH_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [onFinish]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.02 }}
      transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
      style={{
        background:
          'radial-gradient(circle at 50% 34%, color-mix(in srgb, var(--brand-accent, #1B4D3E) 88%, #2E7D65 12%) 0%, var(--brand-accent, #1B4D3E) 58%, #102F25 100%)',
      }}
      className="fixed inset-0 z-[70] flex flex-col items-center justify-between px-6 py-8 sm:py-12 text-[#FAFAF8] overflow-hidden select-none print:hidden"
      role="dialog"
      aria-modal="true"
      aria-label={`${cleanFr} — ${cleanAr}`}
    >
      {/* Subtle Animated Moroccan Arch Ambient Backdrop */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: [0.14, 0.24, 0.16], scale: [0.96, 1.02, 1] }}
        transition={{ duration: 2.4, ease: 'easeOut' }}
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
      >
        <div className="h-[440px] w-[320px] sm:h-[520px] sm:w-[380px] rounded-t-full rounded-b-3xl border border-[#FB923C]/35" />
      </motion.div>

      {/* Top Spacer */}
      <div className="h-4 shrink-0" />

      {/* Center Emblem & Bilingual Welcome */}
      <div className="relative z-10 flex max-w-md flex-col items-center text-center">
        {/* Pulsing Soft Halo + Exact PWA App Icon */}
        <div className="relative flex items-center justify-center">
          <motion.span
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: [0.25, 0.5, 0.25], scale: [0.95, 1.14, 0.95] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute h-32 w-32 sm:h-36 sm:w-36 rounded-[34px] border border-[#FB923C]/55 bg-[#F97316]/12"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.65, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{
              type: 'spring',
              stiffness: 260,
              damping: 20,
              mass: 0.9,
            }}
            className="relative rounded-[28px] p-1.5 ring-2 ring-[#FB923C]/65 bg-[#FAFAF8]/10 shadow-2xl"
          >
            <motion.div
              animate={{ y: [0, -3, 0] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
            >
              <BrandIcon
                className="h-24 w-24 sm:h-28 sm:w-28"
                title={cleanFr}
              />
            </motion.div>
          </motion.div>
        </div>

        {/* Arabic Welcome Message */}
        <motion.div
          dir="rtl"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="mt-7 space-y-1.5"
        >
          <h1 className="text-2xl sm:text-3xl font-bold">
            <TwoToneBrandText brandName={cleanAr} surface="dark" />
          </h1>
          <p className="text-base sm:text-lg font-semibold text-[#FB923C]">
            مرحباً بكم في {cleanAr}
          </p>
          <p className="text-xs sm:text-sm text-[#FAFAF8]/85">
            خضر، فواكه ولحوم طازجة تصلكم لباب منزلكم
          </p>
        </motion.div>

        {/* Orange & Green Moroccan Divider */}
        <motion.div
          initial={{ opacity: 0, scaleX: 0 }}
          animate={{ opacity: 1, scaleX: 1 }}
          transition={{ duration: 0.45, delay: 0.38, ease: [0.16, 1, 0.3, 1] }}
          className="my-4 flex w-44 items-center gap-2.5"
          aria-hidden="true"
        >
          <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[#FB923C]/80" />
          <span className="h-2 w-2 rotate-45 bg-[#FB923C]" />
          <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[#4ADE80]/80" />
        </motion.div>

        {/* French Welcome Message */}
        <motion.div
          dir="ltr"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.46, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-1"
        >
          <p className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            <TwoToneBrandText brandName={cleanFr} surface="dark" />
          </p>
          <p className="text-sm sm:text-base font-semibold text-[#FB923C]">
            Bienvenue chez {cleanFr}
          </p>
          <p className="text-xs sm:text-sm text-[#FAFAF8]/85">
            La fraîcheur du marché livrée chez vous
          </p>
        </motion.div>
      </div>

      {/* Progress Track & Tap-to-Enter */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.35, delay: 0.4 }}
        className="relative z-10 flex w-full max-w-xs flex-col items-center gap-3.5"
      >
        <div className="h-1 w-40 overflow-hidden rounded-full bg-white/20">
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{
              duration: SPLASH_DURATION_MS / 1000,
              ease: 'linear',
            }}
            style={{ transformOrigin: 'left' }}
            className="h-full w-full bg-gradient-to-r from-[#FB923C] to-[#4ADE80]"
          />
        </div>

        <button
          type="button"
          onClick={onFinish}
          className="rounded-lg px-4 py-1.5 text-xs font-medium text-[#FAFAF8]/80 hover:bg-white/10 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Continuer · متابعة
        </button>
      </motion.div>
    </motion.div>
  );
}
