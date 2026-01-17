import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        'bags-green': '#02ff40',
        'bags-green-dark': '#00cc33',
        'bags-cyan': '#06B6D4',
        'bags-dark': '#16142a',
        'bags-darker': '#0e0c1d',
        'bags-card': '#1c1a30',
        'bags-border': '#2e2b4a',
      },
    },
  },
  plugins: [],
};

export default config;
