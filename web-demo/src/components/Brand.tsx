import { useId } from 'react';
import { cx } from '../core/format';

interface BrandMarkProps {
  size?: number;
  className?: string;
  title?: string;
}

/**
 * Original Astra OS mark: a four-point compass star with a quiet core.
 * Uses a unique gradient id per instance so multiple marks can coexist.
 */
export function BrandMark({ size = 28, className, title }: BrandMarkProps) {
  const gradientId = useId().replace(/:/g, '');
  return (
    <span className={cx('brand-mark', className)} aria-hidden={title ? undefined : true}>
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" role={title ? 'img' : undefined} aria-label={title}>
        <defs>
          <linearGradient id={gradientId} x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
            <stop stopColor="#f4f0ff" />
            <stop offset="0.5" stopColor="#c8b6ff" />
            <stop offset="1" stopColor="#fa9c9c" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="18" fill="#141526" />
        <rect x="0.75" y="0.75" width="62.5" height="62.5" rx="17.25" stroke="rgba(244,240,255,0.16)" strokeWidth="1.5" />
        <path
          d="M32 7c2.6 12.6 8.4 19.2 25 25-16.6 5.8-22.4 12.4-25 25-2.6-12.6-8.4-19.2-25-25C23.6 26.2 29.4 19.6 32 7Z"
          fill={`url(#${gradientId})`}
        />
        <circle cx="32" cy="32" r="5.4" fill="#141526" />
        <circle cx="32" cy="32" r="2.2" fill="#f4f0ff" />
      </svg>
    </span>
  );
}

export function BrandWordmark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="brand-word">
      <BrandMark size={compact ? 24 : 28} />
      <span className="brand-word-text">
        Astra{!compact && <span className="brand-word-os">OS</span>}
      </span>
    </span>
  );
}
