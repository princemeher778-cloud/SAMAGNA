import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    screens: {
      xs: '375px',
      sm: '640px',
      md: '768px',
      lg: '1024px',
      xl: '1280px',
      '2xl': '1536px',
      '3xl': '1920px',
    },
    extend: {
      colors: {
        bg: {
          DEFAULT: 'rgb(var(--bg-rgb) / <alpha-value>)',
          sunken: 'rgb(var(--bg-sunken-rgb) / <alpha-value>)',
          cream: 'rgb(var(--bg-cream-rgb) / <alpha-value>)',
        },
        surface: 'rgb(var(--surface-rgb) / <alpha-value>)',
        ink: {
          DEFAULT: 'rgb(var(--ink-rgb) / <alpha-value>)',
          muted: 'rgb(var(--ink-muted-rgb) / <alpha-value>)',
          subtle: 'rgb(var(--ink-subtle-rgb) / <alpha-value>)',
        },
        rule: 'rgb(var(--rule-rgb) / <alpha-value>)',
        primary: 'rgb(var(--forest-primary-rgb) / <alpha-value>)',
        accent: {
          DEFAULT: 'rgb(var(--accent-rgb) / <alpha-value>)',
          hover: 'rgb(var(--accent-hover-rgb) / <alpha-value>)',
          tint: 'rgb(var(--accent-tint-rgb) / <alpha-value>)',
          ink: 'rgb(var(--accent-ink-rgb) / <alpha-value>)',
        },
        success: 'rgb(var(--success-rgb) / <alpha-value>)',
        warning: 'rgb(var(--warning-rgb) / <alpha-value>)',
        danger: 'rgb(var(--danger-rgb) / <alpha-value>)',
        info: 'rgb(var(--info-rgb) / <alpha-value>)',
        sidebar: {
          bg: 'rgb(var(--sidebar-bg-rgb) / <alpha-value>)',
          ink: 'rgb(var(--sidebar-ink-rgb) / <alpha-value>)',
          rule: 'var(--sidebar-rule)',
        },
        // --- Samagna Premium Foundation Palette ---
        canopy: {
          DEFAULT: 'rgb(var(--canopy-deep-rgb) / <alpha-value>)',
          deep: 'rgb(var(--canopy-deepest-rgb) / <alpha-value>)',
          light: 'rgb(var(--canopy-light-rgb) / <alpha-value>)',
        },
        forest: {
          DEFAULT: 'rgb(var(--forest-primary-rgb) / <alpha-value>)',
          hover: 'rgb(var(--forest-hover-rgb) / <alpha-value>)',
          ink: '#FFFFFF',
          deep: 'rgb(var(--canopy-deep-rgb) / <alpha-value>)',
          surface: 'rgb(var(--forest-surface-rgb) / <alpha-value>)',
        },
        cream: {
          DEFAULT: 'rgb(var(--parchment-rgb) / <alpha-value>)',
          canvas: 'rgb(var(--canvas-warm-rgb) / <alpha-value>)',
          sunken: 'rgb(var(--sand-sunken-rgb) / <alpha-value>)',
          light: '#FFFDF9',
        },
        terracotta: {
          DEFAULT: 'rgb(var(--terracotta-primary-rgb) / <alpha-value>)',
          hover: 'rgb(var(--terracotta-hover-rgb) / <alpha-value>)',
          deep: 'rgb(var(--terracotta-deep-rgb) / <alpha-value>)',
          tint: 'rgb(var(--terracotta-tint-rgb) / <alpha-value>)',
        },
        charcoal: {
          DEFAULT: 'rgb(var(--ink-muted-rgb) / <alpha-value>)',
          deep: 'rgb(var(--ink-primary-rgb) / <alpha-value>)',
          soft: 'rgb(var(--ink-subtle-rgb) / <alpha-value>)',
        },
        // --- Supporting Palette ---
        sand: 'rgb(var(--sand-sunken-rgb) / <alpha-value>)',
        'warm-white': 'rgb(var(--canvas-warm-rgb) / <alpha-value>)',
        'soft-border': 'rgb(var(--border-soft-rgb) / <alpha-value>)',
        leaf: {
          DEFAULT: 'rgb(var(--leaf-rgb) / <alpha-value>)',
          hover: 'rgb(var(--leaf-hover-rgb) / <alpha-value>)',
          tint: '#F4F8F0',
          ink: 'rgb(var(--leaf-ink-rgb) / <alpha-value>)',
        },
        paper: '#FFFFFF',
      },
      fontFamily: {
        serif: ['var(--font-serif)', 'Fraunces', 'Georgia', 'serif'],
        display: ['var(--font-serif)', 'Fraunces', 'serif'],
        sans: ['var(--font-sans)', 'Manrope', 'sans-serif'],
        heading: ['var(--font-serif)', 'var(--font-sans)', 'serif'],
        body: ['var(--font-sans)', 'Manrope', 'sans-serif'],
        odia: ['var(--font-odia)', 'Noto Sans Oriya', 'Nirmala UI', 'Kalinga', 'sans-serif'],
        mono: ['var(--font-mono)', 'IBM Plex Mono', 'monospace'],
        fraunces: ['Fraunces', 'serif'],
        manrope: ['Manrope', 'sans-serif'],
        oswald: ['Fraunces', 'serif'],
        inter: ['Manrope', 'sans-serif'],
      },
      fontSize: {
        'scale-12': ['12px', { lineHeight: '1.45' }],
        'scale-13': ['13px', { lineHeight: '1.45' }],
        'scale-14': ['14px', { lineHeight: '1.45' }],
        'scale-16': ['16px', { lineHeight: '1.45' }],
        'scale-18': ['18px', { lineHeight: '1.45' }],
        'scale-22': ['22px', { lineHeight: '1.2' }],
        'scale-28': ['28px', { lineHeight: '1.2' }],
        'scale-36': ['36px', { lineHeight: '1.2' }],
        'section-label': ['12px', { lineHeight: '1.4', letterSpacing: '0.06em' }],
        'badge': ['12px', { lineHeight: '1.3', letterSpacing: '0.04em' }],
        'display-hero': ['clamp(2.125rem, 1.45rem + 3.1vw, 4.25rem)', { lineHeight: '1.08', letterSpacing: '-0.02em' }],
        'h1': ['clamp(1.75rem, 1.35rem + 1.8vw, 2.75rem)', { lineHeight: '1.15', letterSpacing: '-0.02em' }],
        'h2': ['clamp(1.35rem, 1.15rem + 1.1vw, 2.0rem)', { lineHeight: '1.25', letterSpacing: '-0.01em' }],
        'h3': ['clamp(1.125rem, 1.05rem + 0.4vw, 1.375rem)', { lineHeight: '1.35' }],
        'body-lead': ['clamp(1.0rem, 0.95rem + 0.3vw, 1.1875rem)', { lineHeight: '1.6' }],
        'body-base': ['clamp(0.875rem, 0.85rem + 0.15vw, 1.0rem)', { lineHeight: '1.6' }],
      },
      minHeight: {
        touch: '44px',
        dvh: '100dvh',
        svh: '100svh',
      },
      minWidth: {
        touch: '44px',
      },
      borderRadius: {
        none: '0px',
        sm: '4px',
        DEFAULT: '6px',
        md: '8px',
        lg: '10px',
        xl: '12px',
        '2xl': '16px',
        '3xl': '24px',
        full: '9999px',
      },
      boxShadow: {
        none: 'none',
        subtle: '0 1px 3px 0 rgba(45, 79, 30, 0.06)',
        card: '0 2px 6px -1px rgba(45, 79, 30, 0.07), 0 1px 4px -1px rgba(45, 79, 30, 0.04)',
        soft: '0 1px 2px 0 rgba(21, 36, 16, 0.04), 0 10px 28px -18px rgba(21, 36, 16, 0.28)',
        lift: '0 2px 4px -2px rgba(21, 36, 16, 0.08), 0 18px 40px -22px rgba(21, 36, 16, 0.34)',
        glow: '0 0 0 1px rgba(226, 125, 96, 0.18), 0 12px 32px -16px rgba(226, 125, 96, 0.45)',
        modal: '0 20px 48px -12px rgba(13, 23, 10, 0.35)',
      },
      backgroundImage: {
        'forest-gradient': 'linear-gradient(135deg, var(--forest-primary) 0%, var(--canopy-deep) 100%)',
        'canopy-gradient': 'linear-gradient(160deg, var(--canopy-light) 0%, var(--canopy-deepest) 100%)',
        'terracotta-gradient': 'linear-gradient(135deg, #E98B70 0%, var(--terracotta-deep) 100%)',
        'warm-radial': 'radial-gradient(1200px 600px at 8% -10%, #FFF8EC 0%, transparent 62%), linear-gradient(180deg, #FFFAF2 0%, #FFFAF2 100%)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'soft-pulse': {
          '0%, 100%': { opacity: '0.35' },
          '50%': { opacity: '0.6' },
        },
      },
      animation: {
        'fade-up': 'fade-up 420ms cubic-bezier(0.16, 1, 0.3, 1) both',
        'soft-pulse': 'soft-pulse 8s ease-in-out infinite',
      },
      width: {
        sidebar: '240px',
        drawer: '480px',
      },
      maxWidth: {
        ledger: '1200px',
      },
    },
  },
  plugins: [],
};

export default config;
