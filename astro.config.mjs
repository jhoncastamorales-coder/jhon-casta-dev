import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  site: process.env.SITE_URL || process.env.CF_PAGES_URL || "https://jhon-casta-dev.jhoncastamorales.workers.dev/",
  integrations: [sitemap()],
});
