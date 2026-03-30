import type { Config } from "tailwindcss";
import colors from 'tailwindcss/colors';

export default {
  darkMode: ["class"],
  content: ["./pages/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      boxShadow: {
        'custom': '0 25px 50px -12px rgba(0, 0, 0, 0.4), 0 0 15px rgba(0, 0, 0, 0.2)',
      },
      colors: {
        // Yeni Artorithm Renk Paleti
        artorithm: {
          black: "#121212",
          grey: "#636363",
          white: "#FFFFFF",
          purple: {
            500 : "#4B2C8D",
            400 : "#5B3F8D",
            300: "#704FE6",
            200: "#9B84EE",
            100: "#DEC8FE",
          },
        darkMode: {
            DEFAULT: "#1a1650", // Sayfa geneli, Navbar ve FakeLoader için ana koyu renk
            card: "#3B2C8C",  
            childCard: "#342e81",  // Sanat kategorisi ve oyun kartları için swap (açık) renk
            100: "#1a1650"
          },
          yellow: {
            300: "#FFB802",
            200: "#FFBE17",
            100: "#FFD25D",
          },
        },
        
        // Mevcut Tanımlamalar
        education: {
          DEFAULT: "#9b87f5",
          light: "#E5DEFF",
        },
        clinic: {
          DEFAULT: "#0EA5E9",
          light: "#D3E4FD",
        },
        art: {
          DEFAULT: "#F97316",
          light: "#FFEDD5",
        },
        science: {
          DEFAULT: "#1EAEDB",
          light: "#D3E4FD",
        },

        brand: "#FFDE21",
        brandPurple: "#654bd1",
        brandButton: "#704fe6",
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",

        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
      },
      fontFamily: {
        corporate: ["Figtree", "sans-serif"],
        preschool: ["Plus Jakarta Sans", "sans-serif"],
        science: ["Quicksand", "sans-serif"],
        clinic: ["Inter", "sans-serif"],
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      // ... keyframes ve animation kısımları aynen korunuyor
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config;