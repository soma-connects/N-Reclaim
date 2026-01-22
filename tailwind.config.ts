// Tailwind v4 moves configuration to CSS. Keeping this file empty or removing it is recommended if fully migrating.
// For now, I'll remove it or keep a minimal export to avoid conflicts.
import type { Config } from "tailwindcss";

const config: Config = {
    content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
    theme: {
        extend: {},
    },
    plugins: [],
};
export default config;
