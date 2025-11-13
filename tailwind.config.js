/** @type {import('tailwindcss').Config} */
const plugin = require("tailwindcss/plugin");

module.exports = {
  // NOTE: Update this to include the paths to all of your component files.
  content: ["./App.tsx", "./app/**/*.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  corePlugins: {
    space: false,
  },
  theme: {
    // Updated Limes Theme - Dark mode with magenta/purple accents
    extend: {
      colors: {
        // Dark mode colors
        background: "#000000", // Pure black
        foreground: "#ffffff", // Pure white
        card: {
          DEFAULT: "#000000", // Pure black
          foreground: "#ffffff", // Pure white
        },
        popover: {
          DEFAULT: "#000000",
          foreground: "#ffffff",
        },
        primary: {
          DEFAULT: "#7c0051", // Magenta/purple
          foreground: "#000000", // Black text on magenta
        },
        secondary: {
          DEFAULT: "#222222", // Dark gray
          foreground: "#ffffff",
        },
        muted: {
          DEFAULT: "#1d1d1d", // Very dark gray
          foreground: "#a4a4a4", // Medium gray
        },
        accent: {
          DEFAULT: "#333333", // Charcoal
          foreground: "#5200ce", // Purple
        },
        destructive: {
          DEFAULT: "#5b5bff", // Blue
          foreground: "#000000",
        },
        border: "#242424", // Very dark gray
        input: "#333333", // Charcoal
        ring: "#a4a4a4", // Medium gray
        chart: {
          1: "#af05ff", // Purple
          2: "#71f426", // Lime green
          3: "#747474", // Gray
          4: "#525252", // Dark gray
          5: "#e4e4e4", // Light gray
        },
      },
      fontSize: {
        xs: "10px",
        sm: "12px",
        base: "14px",
        lg: "18px",
        xl: "20px",
        "2xl": "24px",
        "3xl": "32px",
        "4xl": "40px",
        "5xl": "48px",
        "6xl": "56px",
        "7xl": "64px",
        "8xl": "72px",
        "9xl": "80px",
      },
      borderRadius: {
        lg: "0.5rem",
        md: "0.375rem",
        sm: "0.25rem",
      },
      fontFamily: {
        sans: ["System"],
        mono: ["Courier"],
      },
    },
  },
  darkMode: "class",
  plugins: [
    plugin(({ matchUtilities, theme }) => {
      const spacing = theme("spacing");

      // space-{n}  ->  gap: {n}
      matchUtilities(
        { space: (value) => ({ gap: value }) },
        { values: spacing, type: ["length", "number", "percentage"] },
      );

      // space-x-{n}  ->  column-gap: {n}
      matchUtilities(
        { "space-x": (value) => ({ columnGap: value }) },
        { values: spacing, type: ["length", "number", "percentage"] },
      );

      // space-y-{n}  ->  row-gap: {n}
      matchUtilities(
        { "space-y": (value) => ({ rowGap: value }) },
        { values: spacing, type: ["length", "number", "percentage"] },
      );
    }),
  ],
};
