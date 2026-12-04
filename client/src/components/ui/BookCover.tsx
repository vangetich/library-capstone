import React, { useState } from 'react';
import { BookOpen } from 'lucide-react';

interface BookCoverProps {
  src?: string | null;
  alt: string;
  category?: string;
  className?: string;
  imgClassName?: string;
  iconSize?: 'sm' | 'md' | 'lg';
}

export const BookCover: React.FC<BookCoverProps> = ({
  src,
  alt,
  category,
  className = '',
  imgClassName = 'h-full w-full object-cover',
  iconSize = 'md',
}) => {
  const [failed, setFailed] = useState(false);

  const iconDims =
    iconSize === 'sm' ? 'h-4 w-4' : iconSize === 'lg' ? 'h-9 w-9' : 'h-6 w-6';

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={`${alt} cover placeholder`}
        className={`flex h-full w-full flex-col items-center justify-center gap-1.5 bg-[var(--canvas-secondary)]/70 p-3 text-center text-[var(--ink-secondary)] ${className}`}
      >
        <BookOpen aria-hidden="true" strokeWidth={1.25} className={`${iconDims} opacity-60`} />
        {category && iconSize !== 'sm' && (
          <span className="line-clamp-2 font-mono text-[10px] uppercase tracking-[0.1em] opacity-75">
            {category}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={`${imgClassName} ${className}`}
    />
  );
};
