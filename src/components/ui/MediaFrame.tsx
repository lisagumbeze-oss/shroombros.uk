import React, { useState } from 'react';
import { Leaf } from 'lucide-react';

interface MediaFrameProps {
  src: string;
  alt: string;
  aspect?: '4:3' | '16:9' | '1:1';
  className?: string;
  imgClassName?: string;
  priority?: boolean;
}

const ASPECT_CLASSES: Record<NonNullable<MediaFrameProps['aspect']>, string> = {
  '4:3': 'aspect-[4/3]',
  '16:9': 'aspect-video',
  '1:1': 'aspect-square',
};

export function MediaFrame({
  src,
  alt,
  aspect = '4:3',
  className = '',
  imgClassName = '',
  priority = false,
}: MediaFrameProps) {
  const [hasError, setHasError] = useState(false);

  return (
    <div
      className={`relative overflow-hidden bg-cream-surface ${ASPECT_CLASSES[aspect]} ${className}`}
    >
      {!hasError && src ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          loading={priority ? 'eager' : 'lazy'}
          decoding={priority ? 'sync' : 'async'}
          onError={() => setHasError(true)}
          className={`h-full w-full object-cover ${imgClassName}`}
        />
      ) : (
        <div
          className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-cream-surface via-cream to-sage/20 p-6 text-center"
          role="img"
          aria-label={alt}
        >
          <Leaf className="h-7 w-7 text-forest/60" strokeWidth={1.5} aria-hidden="true" />
          <span className="max-w-[20ch] text-xs font-medium text-charcoal-muted">
            {alt}
          </span>
        </div>
      )}
    </div>
  );
}
