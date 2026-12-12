import type { Config } from 'tailwindcss';

/**
 * Identité OPALIS — trois couleurs uniquement : violet, blanc, noir.
 * Les nuances de violet servent aux dégradés et à la profondeur ;
 * les gris neutres sont réservés aux séparateurs et textes secondaires.
 */
const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    container: { center: true, padding: { DEFAULT: '1.25rem', md: '2rem' }, screens: { '2xl': '1240px' } },
    extend: {
      colors: {
        violet: {
          DEFAULT: '#6428C8',
          50: '#F4F0FC',
          100: '#EBE3FA',
          200: '#D6C6F4',
          300: '#B79CEA',
          400: '#8F62DB',
          500: '#6428C8',
          600: '#5420AC',
          700: '#45198F',
          800: '#351269',
          900: '#230B47',
          light: '#F4F0FC',
          deep: '#351269',
        },
        ink: { DEFAULT: '#111111', soft: '#2A2A2A' },
        neutral: {
          50: '#FAFAFA', 100: '#F4F4F5', 200: '#E6E6E8', 300: '#D2D2D6', 400: '#A1A1A8', 500: '#71717A', 600: '#52525B', 700: '#3F3F46',
        },
      },
      fontFamily: {
        sans: ['var(--font-geist-sans)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['var(--font-geist-mono)', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        'display-xl': ['clamp(2.6rem, 6vw, 5.2rem)', { lineHeight: '0.98', letterSpacing: '-0.045em', fontWeight: '600' }],
        'display-lg': ['clamp(2.1rem, 4.4vw, 3.6rem)', { lineHeight: '1.02', letterSpacing: '-0.04em', fontWeight: '600' }],
        'display-md': ['clamp(1.6rem, 3vw, 2.4rem)', { lineHeight: '1.08', letterSpacing: '-0.03em', fontWeight: '600' }],
      },
      borderRadius: { xs: '4px', sm: '6px', DEFAULT: '8px', md: '10px', lg: '14px', xl: '18px' },
      boxShadow: {
        soft: '0 1px 2px rgba(17,17,17,0.04), 0 4px 16px rgba(17,17,17,0.04)',
        lift: '0 2px 4px rgba(17,17,17,0.04), 0 12px 32px rgba(53,18,105,0.10)',
        glow: '0 20px 60px -20px rgba(100,40,200,0.45)',
      },
      backgroundImage: {
        'violet-radial': 'radial-gradient(120% 120% at 100% 0%, #6428C8 0%, #351269 55%, #111111 100%)',
        'violet-soft': 'linear-gradient(180deg, #F4F0FC 0%, #FFFFFF 100%)',
      },
      keyframes: {
        'fade-up': { from: { opacity: '0', transform: 'translateY(8px)' }, to: { opacity: '1', transform: 'none' } },
        shimmer: { from: { backgroundPosition: '-400px 0' }, to: { backgroundPosition: '400px 0' } },
        marquee: { from: { transform: 'translateX(0)' }, to: { transform: 'translateX(-50%)' } },
        'rise': { from: { transform: 'translateY(0)' }, to: { transform: 'translateY(-50%)' } },
        kenburns: { '0%': { transform: 'scale(1.08) translate3d(0,0,0)' }, '100%': { transform: 'scale(1.18) translate3d(-2%,-1.5%,0)' } },
        float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-10px)' } },
        'pop-in': { '0%': { opacity: '0', transform: 'scale(.6)' }, '70%': { opacity: '1', transform: 'scale(1.08)' }, '100%': { transform: 'scale(1)' } },
        'progress-indeterminate': { '0%': { transform: 'translateX(-100%) scaleX(.3)' }, '50%': { transform: 'translateX(30%) scaleX(.6)' }, '100%': { transform: 'translateX(110%) scaleX(.3)' } },
      },
      animation: {
        'fade-up': 'fade-up .5s cubic-bezier(.2,.7,.2,1) both',
        shimmer: 'shimmer 1.4s linear infinite',
        marquee: 'marquee 40s linear infinite',
        'rise-slow': 'rise 70s linear infinite',
        'rise-fast': 'rise 52s linear infinite',
        kenburns: 'kenburns 26s ease-in-out infinite alternate',
        float: 'float 6s ease-in-out infinite',
        'pop-in': 'pop-in .6s cubic-bezier(.2,.7,.2,1) both',
      },
    },
  },
  plugins: [],
};

export default config;
