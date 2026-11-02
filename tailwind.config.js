export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    container: { center: true, padding: '2rem', screens: { '2xl': '1400px' } },
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'ui-sans-serif', 'system-ui', 'Segoe UI', 'Arial', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(17, 25, 23, 0.04), 0 1px 3px rgba(17, 25, 23, 0.04)',
        lift: '0 4px 12px -2px rgba(17, 25, 23, 0.08), 0 2px 4px -2px rgba(17, 25, 23, 0.04)',
      },
      colors: {
        aiko: {
          // Brand greens, anchored on #0D8A41 (600) from the app and store artwork.
          green: {
            50: '#ECF8F0',
            100: '#D3F0DD',
            200: '#A8E1BC',
            300: '#6FCB92',
            400: '#34D46A',
            500: '#0E9A47',
            600: '#0D8A41',
            700: '#0A6727',
            800: '#05582A',
            900: '#054A22',
            950: '#01311D',
          },
          lime: {
            300: '#E4FF85',
            400: '#D4FF3A',
            500: '#BDE81F',
          },
          // Neutrals with a slight green cast so grey surfaces sit with the brand.
          dark: {
            50: '#F6F8F7',
            100: '#EFF2F1',
            200: '#E2E7E5',
            300: '#CBD3D0',
            400: '#97A39F',
            500: '#6E7B77',
            600: '#4F5B57',
            700: '#36413D',
            800: '#1E2825',
            900: '#111917',
            950: '#0A0F0D',
          },
        },
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};
