import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
export default defineConfig({
    plugins: [
        react(),
        VitePWA({
            registerType: 'autoUpdate',
            includeAssets: ['offline.html', 'assets/icons/3d/manifest.json', 'sound-packs/**/*'],
            manifest: {
                name: 'QuackTrack — Study Sidekick',
                short_name: 'QuackTrack',
                description: 'A cozy offline-first student activity tracker with a duck companion.',
                theme_color: '#0F1117',
                background_color: '#0F1117',
                display: 'standalone',
                start_url: '/',
                scope: '/',
                icons: [
                    { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
                    { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
                    { src: '/icons/maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
                    { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
                ]
            },
            workbox: {
                navigateFallback: '/index.html',
                globPatterns: ['**/*.{js,css,html,ico,png,svg,webp,woff,woff2,ttf,otf,json,mp3,ogg,wav}'],
                maximumFileSizeToCacheInBytes: 2 * 1024 * 1024
            }
        })
    ]
});
