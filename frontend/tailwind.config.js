/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Poppins', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        ink: '#111111',
        peach: {
          DEFAULT: '#F6A57C',
          soft: '#FDE8DC',
        },
        lavender: {
          DEFAULT: '#B9A4F2',
          soft: '#EFEAFC',
        },
        mint: {
          DEFAULT: '#8FD3B6',
          soft: '#E3F6EE',
        },
        coral: {
          DEFAULT: '#F2616B',
          soft: '#FDE4E6',
        },
        amber: {
          DEFAULT: '#F5C26B',
          soft: '#FEF3DC',
        },
        sand: '#F4F5F8',
        muted: '#8A8F98',
        line: '#E6E8EE',
      },
      borderRadius: {
        input: '12px',
        card: '22px',
        sheet: '28px',
      },
    },
  },
  plugins: [],
};
