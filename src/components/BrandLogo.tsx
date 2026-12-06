import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { LUXURY_EASE } from './MotionPrimitives';

export const TRANSPARENT_LOGO_LIGHT = '/assets/logo_almasar_light.png';
export const TRANSPARENT_LOGO_DARK = '/assets/logo_almasar_dark.png';

interface BrandLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  surface?: 'dark' | 'light';
  shimmer?: boolean;
  reveal?: boolean;
  glow?: boolean;
  className?: string;
  alt?: string;
}

const SIZE_CLASSES: Record<NonNullable<BrandLogoProps['size']>, string> = {
  xs: 'h-9 sm:h-10',
  sm: 'h-10 sm:h-12',
  md: 'h-12 sm:h-14',
  lg: 'h-16 sm:h-20',
  xl: 'h-20 sm:h-24',
  '2xl': 'h-24 sm:h-28 lg:h-32',
};

/**
 * Official Al Masar Travel & Hajj Services transparent brand mark.
 * Uses full alpha transparency PNG (no white background box) and subtle
 * optional ambient gold glow that blends seamlessly into dark or light surfaces.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'sm',
  surface = 'dark',
  shimmer = false,
  reveal = false,
  glow = false,
  className = '',
  alt = 'المسار للسفريات وخدمات الحج والعمرة — AL MASAR TRAVEL',
}) => {
  const prefersReduced = useReducedMotion();
  const src = surface === 'dark' ? TRANSPARENT_LOGO_DARK : TRANSPARENT_LOGO_LIGHT;

  const content = (
    <div
      className={`relative inline-flex items-center justify-center select-none shrink-0 ${SIZE_CLASSES[size]} aspect-[707/261] ${className}`}
    >
      {glow && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-6 -inset-y-4 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(201,152,45,0.28)_0%,rgba(201,152,45,0.08)_48%,transparent_75%)] blur-xl"
        />
      )}

      <div className="relative w-full h-full overflow-hidden flex items-center justify-center">
        <img
          src={src}
          alt={alt}
          draggable={false}
          className={`w-full h-full object-contain pointer-events-none ${
            glow ? 'drop-shadow-[0_0_18px_rgba(201,152,45,0.28)]' : ''
          }`}
        />

        {shimmer && !prefersReduced && (
          <motion.div
            aria-hidden="true"
            initial={{ x: '-140%' }}
            animate={{ x: '160%' }}
            transition={{ duration: 1.5, delay: 0.35, ease: LUXURY_EASE }}
            className="pointer-events-none absolute inset-y-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-[#EDD5A4]/35 to-transparent"
          />
        )}
      </div>
    </div>
  );

  if (reveal && !prefersReduced) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.75, ease: LUXURY_EASE }}
        className="inline-flex items-center justify-center"
      >
        {content}
      </motion.div>
    );
  }

  return content;
};
