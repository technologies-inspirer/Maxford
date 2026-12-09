import { copyFileSync, cpSync, existsSync, renameSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const projectRoot = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  base: '/Maxford/',
  publicDir: false,
  // The backend (backend/, npm run dev there) answers /api on port 4000; the dev site runs on 5175 (APP_ORIGINS).
  server: {
    port: 5175, strictPort: true, host: '127.0.0.1',
    proxy: { '/api': { target: 'http://127.0.0.1:4000', changeOrigin: false } },
    watch: { ignored: [resolve(projectRoot, 'index.html').replace(/\\/g, '/'), '**/site-assets/**', '**/backend/**'] }
  },
  optimizeDeps: { entries: ['app.html'], include: ['react', 'react-dom', 'react-dom/client', 'jszip', 'pdfjs-dist'] },
  plugins: [
    react(),
    {
      name: 'development-html-entry',
      configureServer(server) {
        // main/index.html is the published build. Development uses the source HTML.
        server.middlewares.use((request, response, next) => {
          const [path, query] = (request.url || '/').split('?');
          // book pages only through /api/files, which checks the account's access
          if (/\/books\/[^/]+\/p\d{3}\.jpg(\.enc)?$/i.test(path)) { response.statusCode = 404; response.end(); return; }
          if (['/', '/index.html', '/Maxford/', '/Maxford/index.html'].includes(path)) {
            request.url = `${path.startsWith('/Maxford/') ? '/Maxford' : ''}/app.html${query ? `?${query}` : ''}`;
          }
          next();
        });
      }
    },
    {
      name: 'copy-book-activity-assets',
      apply: 'build',
      transformIndexHtml(html) {
        return html.replace(/\r\n?/g, '\n');
      },
      closeBundle() {
        const outputDir = resolve(projectRoot, 'dist');
        const html = resolve(outputDir, 'app.html');
        if (existsSync(html)) renameSync(html, resolve(outputDir, 'index.html'));
        copyFileSync(resolve(projectRoot, 'book-lock-sw.js'), resolve(outputDir, 'book-lock-sw.js'));
        // Keep the original paths, including optional locally supplied lesson videos.
        for (const directory of ['assets', 'books', 'sounds', 'videos']) {
          const source = resolve(projectRoot, directory);
          if (existsSync(source)) {
          cpSync(source, resolve(outputDir, directory), {
            recursive: true,
            // Imported books use page JPEGs; keep large original PDFs local.
            // and book pages, which the server sends through /api/files to accounts allowed to read them
            filter: path => directory !== 'books' || !/(\.pdf|[\\/]p\d{3}\.jpg(\.enc)?)$/i.test(path)
          });
          }
        }
      }
    }
  ],
  build: {
    assetsDir: 'site-assets',
    rollupOptions: {
      input: resolve(projectRoot, 'app.html'),
      output: {
        manualChunks(id) {
          const moduleId = id.replace(/\\/g, '/');
          if (moduleId.includes('/node_modules/pdfjs-dist/')) return 'pdf-engine';
          if (/\/node_modules\/(jszip|pako|readable-stream|lie|immediate|setimmediate|core-util-is|inherits|isarray|process-nextick-args|safe-buffer|string_decoder|util-deprecate)\//.test(moduleId)) return 'authoring-vendor';
          const activityFile = moduleId.match(/\/books\/(activities[^/]+)\.js$/);
          if (activityFile) return activityFile[1];
          if (moduleId.includes('/node_modules/')) return 'vendor';
        }
      }
    }
  }
});
