import { defineConfig } from "@playwright/test";

const baseURL = process.env.SKETCHSLIDES_TEST_URL ?? "http://127.0.0.1:4173";

export default defineConfig({
    testDir: "./tests",
    use: { baseURL },
    webServer: process.env.SKETCHSLIDES_TEST_URL ? undefined : {
        command: "npm run build && npm run preview -- --host 127.0.0.1 --strictPort",
        url: baseURL,
    },
});
