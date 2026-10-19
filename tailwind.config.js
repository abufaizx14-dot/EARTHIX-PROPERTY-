/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx}", "./components/**/*.{js,jsx}"],
  // The design is carried by the original stylesheet (app/globals.css). Preflight is off so Tailwind's reset cannot change it.
  corePlugins: { preflight: false },
  theme: { extend: {} },
  plugins: [],
};
