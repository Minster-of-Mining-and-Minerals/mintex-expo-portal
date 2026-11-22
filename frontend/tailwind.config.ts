import type { Config } from "tailwindcss";

const config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,jsx,ts,tsx}",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "var(--font-latin)",
          "var(--font-script)",
          "ui-sans-serif",
          "system-ui",
          "sans-serif",
        ],
      },
      colors: {
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        chart: {
          "1": "hsl(var(--chart-1))",
          "2": "hsl(var(--chart-2))",
          "3": "hsl(var(--chart-3))",
          "4": "hsl(var(--chart-4))",
          "5": "hsl(var(--chart-5))",
        },
        sidebar: {
          DEFAULT: "hsl(var(--sidebar-background))",
          foreground: "hsl(var(--sidebar-foreground))",
          primary: "hsl(var(--sidebar-primary))",
          "primary-foreground": "hsl(var(--sidebar-primary-foreground))",
          accent: "hsl(var(--sidebar-accent))",
          "accent-foreground": "hsl(var(--sidebar-accent-foreground))",
          border: "hsl(var(--sidebar-border))",
          ring: "hsl(var(--sidebar-ring))",
        },
        golden: {
          /* Design-system gold: bright = on navy only; deep = on white / gold buttons */
          bright: "hsl(var(--golden-bright) / <alpha-value>)",
          deep: "hsl(var(--golden-deep) / <alpha-value>)",
          /* Legacy shades below — aliases kept until pages are migrated (removed in Step 7) */
          50: '#fbf7eb',
          100: '#f6ebcd',
          200: '#edd69b',
          300: '#e3be69',
          400: '#d9a637',
          500: '#ffbf00',
          600: '#b8891f',
          700: '#926c1e',
          800: '#76551a',
          900: '#624618',
          950: '#38250a',
          dark: "hsl(var(--golden-dark) / <alpha-value>)",
          light: "hsl(var(--golden-light) / <alpha-value>)",
          metallic: "hsl(var(--golden-metallic))",
          soft: "hsl(var(--golden-soft) / <alpha-value>)",
          classic: "hsl(var(--golden-classic) / <alpha-value>)",
          darkHover: "hsl(var(--golden-dark-hover))",
          darkLight: "hsl(var(--golden-dark-light))",
          dark10: "hsl(var(--golden-dark-10))",
          dark20: "hsl(var(--golden-dark-20))",
          dark30: "hsl(var(--golden-dark-30))",
          dark40: "hsl(var(--golden-dark-40))",
          dark50: "hsl(var(--golden-dark-50))",
          dark60: "hsl(var(--golden-dark-60))",
          dark70: "hsl(var(--golden-dark-70))",
          dark80: "hsl(var(--golden-dark-80))",
          dark90: "hsl(var(--golden-dark-90))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },

    },
  },
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  plugins: [require("tailwindcss-animate"), require("@tailwindcss/typography")],
} satisfies Config;

export default config;