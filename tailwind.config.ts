import type { Config } from 'tailwindcss';

// Mirrors the DeployHQ app design system (deployhq/app/frontend/design_system/tokens.css).
// Values live as CSS variables in src/popup/index.css so light and dark themes
// share one set of class names; components never use raw palette colours.
const v = (name: string) => `var(--ds-${name})`;

const tone = (name: string) => ({
  fg: v(`color-${name}-fg`),
  soft: v(`color-${name}-soft`),
  'soft-strong': v(`color-${name}-soft-strong`),
  border: v(`color-${name}-border`),
  dot: v(`color-${name}-dot`),
});

const config: Config = {
  content: ['./src/**/*.{ts,tsx}', './popup.html'],
  darkMode: 'class',
  theme: {
    fontFamily: {
      sans: ['"DM Sans"', 'system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Helvetica', 'Arial', 'sans-serif'],
      mono: ['ui-monospace', '"SFMono-Regular"', 'Consolas', '"Liberation Mono"', 'Menlo', 'monospace'],
    },
    // DM Sans ships 400/500/700 only.
    fontWeight: {
      normal: '400',
      medium: '500',
      bold: '700',
    },
    borderRadius: {
      none: '0',
      sm: '3px', // app default: controls, panels, alerts, buttons
      DEFAULT: '3px',
      md: '8px', // dialogs, popovers, toasts
      lg: '12px',
      xl: '16px',
      '2xl': '24px',
      full: '9999px', // badges, chips, dots; never buttons
    },
    extend: {
      fontSize: {
        xs: ['12px', '16px'],
        sm: ['14px', '22px'],
        base: ['16px', '24px'],
        lg: ['20px', '28px'],
        xl: ['24px', '32px'],
        '2xl': ['28px', '36px'],
      },
      colors: {
        page: v('color-bg-page'),
        surface: v('color-bg-surface'),
        inverse: v('color-bg-inverse'),
        header: v('color-bg-header'),
        focus: v('color-focus'),
        fg: {
          DEFAULT: v('color-text'),
          muted: v('color-text-muted'),
          // Disabled controls and placeholders only: below 4.5:1, never for readable copy.
          faint: v('color-text-disabled'),
          inverse: v('color-text-inverse'),
          link: v('color-text-link'),
          'link-hover': v('color-text-link-hover'),
        },
        line: {
          DEFAULT: v('color-border'),
          strong: v('color-border-strong'),
          control: v('color-border-control'),
        },
        accent: {
          DEFAULT: v('color-accent'),
          hover: v('color-accent-hover'),
          active: v('color-accent-active'),
          text: v('color-accent-text'),
          on: v('color-on-accent'),
          ...tone('accent'),
        },
        neutral: {
          ...tone('neutral'),
          solid: v('color-neutral-solid'),
          on: v('color-neutral-on-solid'),
        },
        success: {
          ...tone('success'),
          solid: v('color-success-solid'),
          'solid-hover': v('color-success-solid-hover'),
          on: v('color-success-on-solid'),
        },
        info: {
          ...tone('info'),
          solid: v('color-info-solid'),
          on: v('color-info-on-solid'),
        },
        warning: {
          ...tone('warning'),
          solid: v('color-warning-solid'),
          on: v('color-warning-on-solid'),
        },
        danger: {
          ...tone('danger'),
          solid: v('color-danger-solid'),
          'solid-hover': v('color-danger-solid-hover'),
          on: v('color-danger-on-solid'),
        },
      },
      boxShadow: {
        sm: v('shadow-sm'),
        DEFAULT: v('shadow-sm'),
        md: v('shadow-md'),
        lg: v('shadow-lg'),
        focus: v('focus-glow'),
      },
    },
  },
  plugins: [],
};

export default config;
