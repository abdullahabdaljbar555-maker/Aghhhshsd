import React, { useEffect, useState } from 'react';
import { Compass } from 'lucide-react';
import { fetchMediaAssetDataUrl } from '../services/firestoreService';
import { sanitizeImageSrc } from '../utils/urlSafety';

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
  const safeSrc = sanitizeImageSrc(src);
  const isMediaRef = Boolean(safeSrc && safeSrc.startsWith('media://'));
  const [resolvedSrc, setResolvedSrc] = useState<string | undefined>(isMediaRef ? undefined : safeSrc);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setFailed(false);

    if (!safeSrc) {
      setResolvedSrc(undefined);
      return;
    }

    if (safeSrc.startsWith('media://')) {
      const assetId = safeSrc.slice('media://'.length);
      setResolvedSrc(undefined);
      void fetchMediaAssetDataUrl(assetId).then((dataUrl) => {
        if (cancelled) return;
        const validatedDataUrl = sanitizeImageSrc(dataUrl);
        if (validatedDataUrl) {
          setResolvedSrc(validatedDataUrl);
        } else {
          setFailed(true);
        }
      });
    } else {
      setResolvedSrc(safeSrc);
    }

    return () => {
      cancelled = true;
    };
  }, [safeSrc]);

  if (!safeSrc || failed || (isMediaRef && !resolvedSrc)) {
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
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
