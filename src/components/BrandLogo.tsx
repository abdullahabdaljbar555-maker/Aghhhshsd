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
 * Uses full alpha transparency PNG (no white background box) for crisp dark/light surface integration.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'sm',
  surface = 'dark',
  shimmer = false,
  reveal = false,
  className = '',
  alt = 'المسار للسفريات وخدمات الحج والعمرة — AL MASAR TRAVEL',
}) => {
  const prefersReduced = useReducedMotion();
  const src = surface === 'dark' ? TRANSPARENT_LOGO_DARK : TRANSPARENT_LOGO_LIGHT;

  const content = (
    <div
      className={`relative inline-flex items-center justify-center select-none shrink-0 ${SIZE_CLASSES[size]} aspect-[707/261] ${className}`}
    >
      <img
        src={src}
        alt={alt}
        draggable={false}
        className="w-full h-full object-contain pointer-events-none"
      />

      {shimmer && !prefersReduced && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <motion.div
            initial={{ x: '-140%' }}
            animate={{ x: '160%' }}
            transition={{ duration: 1.5, delay: 0.35, ease: LUXURY_EASE }}
            className="pointer-events-none absolute inset-y-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-[#EDD5A4]/25 to-transparent"
          />
        </div>
      )}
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
