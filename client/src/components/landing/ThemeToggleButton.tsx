import React from 'react';

interface ThemeToggleButtonProps {
  theme: 'light' | 'dark';
  onToggle: () => void;
  className?: string;
}

export const ThemeToggleButton: React.FC<ThemeToggleButtonProps> = ({
  theme,
  onToggle,
  className = '',
}) => {
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-pressed={isDark}
      className={`group inline-flex items-center gap-2.5 rounded-full border px-3.5 py-2 text-xs tracking-[0.18em] uppercase backdrop-blur-sm transition-all duration-700 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C96A4B]/60 ${
        isDark
          ? 'border-[#DE7E5D]/30 bg-[#1F1A18]/75 text-[#E8DDD5] hover:border-[#F3B39B]/55'
          : 'border-[#C96A4B]/30 bg-[#FAF7F2]/75 text-[#3A302B] hover:border-[#C96A4B]/65'
      } ${className}`}
    >
      <span className="relative flex h-4 w-4 items-center justify-center">
        {/* Outlined Sun Icon (visible in light mode) */}
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className={`absolute h-4 w-4 text-[#C96A4B] transition-all duration-700 ease-in-out ${
            isDark
              ? 'scale-50 rotate-90 opacity-0'
              : 'scale-100 rotate-0 opacity-100'
          }`}
        >
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6" />
        </svg>

        {/* Outlined Crescent Icon (visible in dark mode) */}
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className={`absolute h-4 w-4 text-[#F3B39B] transition-all duration-700 ease-in-out ${
            isDark
              ? 'scale-100 rotate-0 opacity-100'
              : 'scale-50 -rotate-90 opacity-0'
          }`}
        >
          <path d="M20.2 14.6A8.5 8.5 0 1 1 9.4 3.8a6.8 6.8 0 0 0 10.8 10.8Z" />
        </svg>
      </span>

      <span className="min-w-[3.4rem] text-left font-medium">
        {isDark ? 'Dusk' : 'Dawn'}
      </span>
    </button>
  );
};
