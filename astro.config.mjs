import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tableLabels from './src/plugins/table-labels.mjs';

// Canonical host. Until DNS for dhirennarola.com is active, GitHub Pages
// serves the same build at dhirennarola.github.io/portfolio and 301s over
// once the custom domain is configured (see DOMAIN-SETUP.md).
export default defineConfig({
  site: 'https://dhirennarola.com',
  // Pages are served as folders (/work/), so every link and canonical ends in a slash.
  // 'always' makes the dev server 404 on slash-less links, so a new one gets caught early.
  trailingSlash: 'always',
  markdown: { rehypePlugins: [tableLabels] },
  // Dev-only: expose on LAN + allow ngrok tunnels for mobile-device testing
  server: { host: true },
  vite: {
    server: {
      allowedHosts: ['.ngrok-free.app', '.ngrok.app', '.ngrok.io'],
    },
  },
  integrations: [
    sitemap({
      filter: (page) =>
        !page.includes('/thanks') &&
        !page.includes('/privacy') &&
        !page.includes('/legal/') &&
        !page.includes('/terms/') &&
        !page.includes('/refund-policy/') &&
        !page.includes('/service-delivery/') &&
        !page.includes('/book/'),
      // No lastmod. It used to be stamped with the build time, which told
      // crawlers all 24 pages changed on every deploy — even a CSS tweak.
      // Google explicitly distrusts (and then ignores) lastmod that behaves
      // that way, so an absent value is a stronger signal than a false one.
    }),
  ],
  // Old GitHub-Pages-era URLs → new structure (emitted as static redirect pages)
  redirects: {
    // Short clean address for the LinkedIn profile: the tag shows in Google Analytics only
    '/linkedin': '/?utm_source=linkedin&utm_medium=social&utm_campaign=profile',
    // Legacy GitHub-Pages project path (dhirennarola.github.io/portfolio/…)
    // — github.io 301s preserve the /portfolio prefix, so catch it here
    '/portfolio': '/',
    '/portfolio/erp-rescue.html': '/services/erp-rescue/',
    '/portfolio/meeting.html': '/contact/',
    '/portfolio/all-projects.html': '/work/',
    '/portfolio/project.html': '/work/',
    '/portfolio/case-study-automotive-ksa.html': '/work/ksa-automotive-erp/',
    '/portfolio/case-study-pharma-manufacturing.html': '/work/pharma-manufacturing-erp/',
    '/portfolio/case-study-facility-elevator.html': '/work/elevator-maintenance-automation/',
    '/portfolio/case-study-it-billing.html': '/work/it-services-billing/',
    '/portfolio/odoo-for-automotive-ksa.html': '/industries/automotive-ksa/',
    '/portfolio/odoo-for-manufacturing.html': '/industries/manufacturing/',
    '/portfolio/odoo-for-facility-management.html': '/industries/facility-management/',
    // V2 service slug renames
    '/services/ai-automation': '/services/ai-odoo/',
    '/services/integrations-compliance': '/services/integrations-einvoicing/',
    '/erp-rescue.html': '/services/erp-rescue/',
    '/meeting.html': '/contact/',
    '/all-projects.html': '/work/',
    '/project.html': '/work/',
    '/case-study-automotive-ksa.html': '/work/ksa-automotive-erp/',
    '/case-study-pharma-manufacturing.html': '/work/pharma-manufacturing-erp/',
    '/case-study-facility-elevator.html': '/work/elevator-maintenance-automation/',
    '/case-study-it-billing.html': '/work/it-services-billing/',
    '/odoo-for-automotive-ksa.html': '/industries/automotive-ksa/',
    '/odoo-for-manufacturing.html': '/industries/manufacturing/',
    '/odoo-for-facility-management.html': '/industries/facility-management/',
  },
});
