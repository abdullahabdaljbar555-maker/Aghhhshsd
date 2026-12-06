import React, { useState } from 'react';
import { Compass } from 'lucide-react';

interface SmartImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export const SmartImage: React.FC<SmartImageProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackTitle,
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#050505] via-[#111111] to-[#1A1A1A] text-[#C9982D] p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Compass className="w-10 h-10 mb-2 opacity-80" />
        {fallbackTitle && (
          <span className="text-xs font-medium text-white/80 line-clamp-2 max-w-[200px]">
            {fallbackTitle}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
