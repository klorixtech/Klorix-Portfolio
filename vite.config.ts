import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  const isGhStatic = process.env.VITE_GH_STATIC === 'true';
  const base = isGhStatic ? './' : process.env.VITE_BASE_PATH || '/';
  return {
    base,
    build: isGhStatic
      ? {
          outDir: 'gh-static',
          emptyOutDir: true,
          rollupOptions: {
            output: {
              entryFileNames: 'app.js',
              chunkFileNames: 'chunks/[name]-[hash].js',
              assetFileNames: (assetInfo) =>
                assetInfo.names?.[0]?.endsWith('.css') ? 'app.css' : 'assets/[name]-[hash][extname]',
            },
          },
        }
      : undefined,
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'strip-raw-gh-fallback-on-build',
        transformIndexHtml(html, ctx) {
          if (!ctx.bundle) return html;
          return html
            .replace(/ onerror="[^"]*"/g, '')
            .replace(/<!--RAW_GITHUB_FALLBACK_START-->[\s\S]*?<!--RAW_GITHUB_FALLBACK_END-->/g, '');
        },
      },
      // Copies src/assets into dist/ and mirrors index.html to 404.html & CNAME for GitHub Pages SPA routing.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error || isGhStatic) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
          const indexHtml = path.join(distDir, 'index.html');
          const fallback404 = path.join(distDir, '404.html');
          if (fs.existsSync(indexHtml)) {
            fs.copyFileSync(indexHtml, fallback404);
          }
          const rootCname = path.resolve(__dirname, 'CNAME');
          const distCname = path.join(distDir, 'CNAME');
          if (fs.existsSync(rootCname)) {
            fs.copyFileSync(rootCname, distCname);
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
