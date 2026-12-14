/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",

    // Flowbite
    "./node_modules/flowbite/**/*.js",
  ],

  theme: {
    extend: {
      colors: {
        primary: "#292976",
        "primary-dark": "#1c1c4e",
        secondary: "#292976",
        psy: "#292976",
      },
    },
  },

  plugins: [
    require("flowbite/plugin")
  ],
};