import { execFileSync } from "node:child_process";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

function revision() {
    const commit = process.env.SOURCE_COMMIT;
    if (commit && /^[a-f0-9]{7,64}$/i.test(commit)) return commit.slice(0, 7);
    try {
        return execFileSync("git", ["rev-parse", "--short=7", "HEAD"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
    } catch {
        return "local";
    }
}

export default defineConfig({
    define: { "import.meta.env.VITE_GIT_SHA": JSON.stringify(revision()) },
    plugins: [
        react(),
        tailwindcss(),
        VitePWA({
            registerType: "autoUpdate",
            includeManifestIcons: false,
            injectRegister: "script-defer",
            workbox: {
                skipWaiting: true,
                clientsClaim: true,
                globPatterns: ["**/*.{js,css,html,png,svg,webp,woff2}"],
                // The slide viewer uses the WebP logo. Screenshots are only used by the install prompt.
                globIgnores: ["icons/sketchslides.png", "screenshots/**"],
                navigateFallbackAllowlist: [/^\/(?:index\.html)?(?:\?.*)?$/],
            },
            manifest: {
                id: 'sketchslides',
                name: 'SketchSlides',
                short_name: 'sketchslides',
                start_url: '/',
                display: 'standalone',
                description: 'A slideshow app for sketching and gesture drawing',
                orientation: "portrait-primary",
                background_color: '#222124',
                theme_color: '#000000',
                icons: [
                    {
                        src: "/icons/sketchslides.webp",
                        sizes: "1024x1024",
                        type: "image/webp",
                        purpose: "any"
                    },
                    {
                        src: "/icons/favicon-192x192.webp",
                        sizes: "192x192",
                        type: "image/webp",
                        purpose: "any"
                    },
                    {
                        src: "/icons/favicon-512x512.webp",
                        sizes: "512x512",
                        type: "image/webp",
                        purpose: "any"
                    }
                ],
                screenshots: [
                    {
                        src: "/screenshots/desktop.webp",
                        sizes: "2560x1440",
                        type: "image/webp",
                        form_factor: "wide"
                    },
                    {
                        src: "/screenshots/mobile.webp",
                        sizes: "1080x2400",
                        type: "image/webp",
                        form_factor: "narrow"
                    }
                ],
                launch_handler: {
                    client_mode: ["navigate-existing", "auto"]
                },
                file_handlers: [
                    {
                        "action": "/",
                        "accept": {
                            "image/*": [".jpg", ".jpeg", ".png", ".gif", ".webp"]
                        }
                    }
                ]
            },
        }),
    ],
});
