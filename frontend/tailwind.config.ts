import type { Config } from 'tailwindcss';

/** Satu sumber token: nilai mentah ada di CSS variables (globals.css). */
const withAlpha = (variable: string) => `rgb(var(${variable}) / <alpha-value>)`;

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: withAlpha('--brand-50'),
          100: withAlpha('--brand-100'),
          200: withAlpha('--brand-200'),
          300: withAlpha('--brand-300'),
          400: withAlpha('--brand-400'),
          500: withAlpha('--brand-500'),
          600: withAlpha('--brand-600'),
          700: withAlpha('--brand-700'),
          800: withAlpha('--brand-800'),
          900: withAlpha('--brand-900'),
        },
        ink: {
          DEFAULT: withAlpha('--ink'),
          muted: withAlpha('--ink-muted'),
        },
        line: withAlpha('--line'),
        status: {
          healthy: withAlpha('--status-healthy'),
          'healthy-soft': withAlpha('--status-healthy-soft'),
          'healthy-ink': withAlpha('--status-healthy-ink'),
          'healthy-line': withAlpha('--status-healthy-line'),
          caution: withAlpha('--status-caution'),
          'caution-soft': withAlpha('--status-caution-soft'),
          'caution-ink': withAlpha('--status-caution-ink'),
          'caution-line': withAlpha('--status-caution-line'),
          danger: withAlpha('--status-danger'),
          'danger-soft': withAlpha('--status-danger-soft'),
          'danger-ink': withAlpha('--status-danger-ink'),
          'danger-line': withAlpha('--status-danger-line'),
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      // Lima ukuran saja: 12 / 14 / 16 / 20 / 28 / 32.
      fontSize: {
        xs: ['0.75rem', { lineHeight: '1rem' }],
        sm: ['0.875rem', { lineHeight: '1.25rem' }],
        base: ['1rem', { lineHeight: '1.5rem' }],
        nav: ['0.9375rem', { lineHeight: '1.25rem' }],
        title: ['1.125rem', { lineHeight: '1.5rem' }],
        lg: ['1.25rem', { lineHeight: '1.75rem' }],
        heading: ['1.5rem', { lineHeight: '2rem' }],
        xl: ['1.75rem', { lineHeight: '2.125rem' }],
        '2xl': ['2rem', { lineHeight: '2.375rem' }],
      },
      borderRadius: {
        item: '0.875rem',
        card: '1.25rem',
        pill: '9999px',
      },
      boxShadow: {
        1: '0 1px 2px rgb(var(--shadow-rgb) / 0.06), 0 2px 8px rgb(var(--shadow-rgb) / 0.05)',
        2: '0 4px 12px rgb(var(--shadow-rgb) / 0.08), 0 12px 32px rgb(var(--shadow-rgb) / 0.08)',
      },
      maxWidth: { shell: '1360px', heroText: '440px' },
      spacing: { sidebar: '248px', rail: '80px', mascot: '190px', control: '3.25rem', plot: '14rem' },
      // control: tinggi kontrol, sama dengan spacing.control, untuk tombol yang
      // boleh lebih tinggi saat labelnya membungkus.
      minHeight: {
        touch: '44px',
        control: '3.25rem',
        hero: '220px',
        panel: '28rem',
        row: '4.5rem',
        plot: '14rem',
      },
      minWidth: { touch: '44px' },
      transitionDuration: { DEFAULT: '150ms' },
      keyframes: {
        /** Kilau horizontal untuk blok Skeleton. */
        shimmer: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(100%)' },
        },
        /** Garis pindai yang bergerak atas-bawah di dalam kartu foto. */
        scan: {
          '0%': { top: '0%' },
          '100%': { top: '100%' },
        },
      },
      animation: {
        shimmer: 'shimmer 1.8s ease-in-out infinite',
        scan: 'scan 2.6s ease-in-out infinite alternate',
      },
    },
  },
  plugins: [],
};
export default config;
