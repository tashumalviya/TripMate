export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        forest: "#1C3326", // ink + dark nav
        olive: "#55663F",  // primary buttons (ref 1)
        lime: "#D3F25B",   // active / highlight (ref 2)
        sage: "#A9B89C",
        mist: "#E6ECDD",   // page
        cream: "#FAF8F1",  // cards
        sand: "#DDE3D0",   // hairlines
        coral: "#E8643C",  // hearts + errors only
      },
      fontFamily: {
        display: ["Outfit", "system-ui", "sans-serif"],
        sans: ["Manrope", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 8px 30px rgba(28,51,38,.08)",
        lift: "0 18px 44px rgba(28,51,38,.18)",
        nav: "0 14px 36px rgba(28,51,38,.35)",
      },
    },
  },
  plugins: [],
};
