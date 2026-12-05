import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        id: '/',
        name: 'Orbit — Learn in your own rhythm',
        short_name: 'Orbit',
        description: 'Your personal learning universe. One concept at a time, in your own rhythm.',
        lang: 'en',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#aa91ed',
        theme_color: '#aa91ed',
        icons: [
          { src: '/orbit-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/orbit-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/orbit-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
        cleanupOutdatedCaches: true,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        // Cache app files only. Supabase auth and database requests stay on the network.
        runtimeCaching: [],
      },
      devOptions: { enabled: false },
    }),
  ],
});
