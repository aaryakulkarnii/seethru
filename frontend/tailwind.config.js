/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        cyber: {
          black:   '#050510',
          dark:    '#0a0a1f',
          purple:  '#7c3aed',
          violet:  '#a855f7',
          cyan:    '#06b6d4',
          pink:    '#ec4899',
          neon:    '#00fff7',
          green:   '#00ff88',
          red:     '#ff3366',
          yellow:  '#ffd700',
        },
      },
      fontFamily: {
        mono:    ['"Share Tech Mono"', 'monospace'],
        display: ['"Orbitron"', 'sans-serif'],
        body:    ['"Rajdhani"', 'sans-serif'],
      },
      backgroundImage: {
        'cyber-grid':   "url(\"data:image/svg+xml,%3Csvg width='40' height='40' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M0 0h40v40H0z' fill='none'/%3E%3Cpath d='M0 0h1v40H0zM39 0h1v40h-1zM0 0h40v1H0zM0 39h40v1H0z' fill='%2306b6d41a'/%3E%3C/svg%3E\")",
        'gradient-main': 'linear-gradient(135deg, #050510 0%, #0d0d2b 50%, #050510 100%)',
      },
      boxShadow: {
        'neon-cyan':   '0 0 20px #06b6d466, 0 0 60px #06b6d422',
        'neon-purple': '0 0 20px #a855f766, 0 0 60px #a855f722',
        'neon-pink':   '0 0 20px #ec489966, 0 0 60px #ec489922',
        'neon-green':  '0 0 20px #00ff8866, 0 0 60px #00ff8822',
        'neon-red':    '0 0 20px #ff336666, 0 0 60px #ff336622',
        'glass':       'inset 0 1px 0 rgba(255,255,255,0.1), 0 4px 32px rgba(0,0,0,0.4)',
      },
      animation: {
        'pulse-neon':  'pulseNeon 2s ease-in-out infinite',
        'scan-line':   'scanLine 3s linear infinite',
        'flicker':     'flicker 0.15s infinite',
        'data-flow':   'dataFlow 20s linear infinite',
        'float':       'float 6s ease-in-out infinite',
      },
      keyframes: {
        pulseNeon: {
          '0%, 100%': { opacity: '1' },
          '50%':      { opacity: '0.6' },
        },
        scanLine: {
          '0%':   { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100vh)' },
        },
        flicker: {
          '0%, 100%': { opacity: '1' },
          '50%':      { opacity: '0.8' },
        },
        dataFlow: {
          '0%':   { backgroundPosition: '0% 0%' },
          '100%': { backgroundPosition: '0% 100%' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%':      { transform: 'translateY(-10px)' },
        },
      },
    },
  },
  plugins: [],
}
