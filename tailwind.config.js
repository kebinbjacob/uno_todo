/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    container: {
      center: true,
      padding: '1rem',
      screens: {
        '2xl': '1320px',
      },
    },
    extend: {
      colors: {
        // UNO TODO Brand Palette
        flamingo: {
          50: '#FFF5F8',
          100: '#FCE5EC', // Secondary Color
          200: '#FCD1DE',
          300: '#FCAEBF',
          400: '#FC8EAD', // Primary Color
          500: '#F07094',
          600: '#E04F78',
          700: '#BD2454', // Accent Color
          800: '#9E1942',
          900: '#751332',
          950: '#4A081D',
        },
        rose: {
          accent: '#BD2454',
          hover: '#A31944',
          muted: '#8C153B',
        },
        boutique: {
          bg: '#FFFFFF',
          surface: '#FFF9FA',
          soft: '#FCE5EC',
          border: '#F8D7E1',
          text: '#221519',
          muted: '#735F66',
          light: '#9E8890',
        },
        // shadcn/ui semantic tokens
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: '#FC8EAD',
          foreground: '#FFFFFF',
          hover: '#E57393',
        },
        secondary: {
          DEFAULT: '#FCE5EC',
          foreground: '#BD2454',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: '#FFF5F8',
          foreground: '#735F66',
        },
        accent: {
          DEFAULT: '#BD2454',
          foreground: '#FFFFFF',
        },
        card: {
          DEFAULT: '#FFFFFF',
          foreground: '#221519',
        },
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
        '4xl': '2rem',
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        boutique: '0 10px 25px -5px rgba(252, 142, 173, 0.22), 0 8px 10px -6px rgba(189, 36, 84, 0.08)',
        'boutique-hover': '0 20px 35px -10px rgba(252, 142, 173, 0.35), 0 10px 15px -5px rgba(189, 36, 84, 0.15)',
        soft: '0 4px 20px 0 rgba(252, 142, 173, 0.12)',
        glow: '0 0 25px rgba(252, 142, 173, 0.45)',
      },
      keyframes: {
        'fade-in': {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'pulse-subtle': {
          '0%, 100%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(1.03)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.3s ease-out forwards',
        'pulse-subtle': 'pulse-subtle 3s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
