import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

interface DevSyncRequest {
  method?: string;
  setEncoding?: (encoding: string) => void;
  on: (event: string, listener: (chunk?: unknown) => void) => void;
  destroy?: () => void;
}

interface DevSyncResponse {
  statusCode: number;
  writableEnded?: boolean;
  setHeader: (name: string, value: string) => void;
  end: (data: string) => void;
}

function localProjectSyncPlugin(): Plugin {
  return {
    name: 'local-project-sync',
    configureServer(server) {
      server.middlewares.use('/__sync-to-project', (rawReq, rawRes, next) => {
        const req = rawReq as unknown as DevSyncRequest;
        const res = rawRes as unknown as DevSyncResponse;
        if (req.method !== 'POST') {
          next();
          return;
        }
        req.setEncoding?.('utf8');
        let bodyText = '';
        const maxChars = 256 * 1024 * 1024;
        let aborted = false;

        req.on('data', (chunk) => {
          if (aborted) return;
          bodyText += typeof chunk === 'string' ? chunk : String(chunk ?? '');
          if (bodyText.length > maxChars) {
            aborted = true;
            res.statusCode = 413;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: false, error: 'Payload too large' }));
            req.destroy?.();
          }
        });

        req.on('end', async () => {
          if (aborted || res.writableEnded) return;
          try {
            const parsed = JSON.parse(bodyText);
            const pathSpec = 'node:path';
            const urlSpec = 'node:url';
            const pathMod = (await import(pathSpec)) as { resolve: (...p: string[]) => string };
            const urlMod = (await import(urlSpec)) as { pathToFileURL: (p: string) => { href: string } };
            const helperHref = urlMod.pathToFileURL(pathMod.resolve('scripts', 'syncHelper.mjs')).href;
            const { syncBirthdayConfigToPublic } = (await import(helperHref)) as {
              syncBirthdayConfigToPublic: (cfg: unknown) => {
                ok: boolean;
                imageCount: number;
                totalGalleryCount: number;
                audioSaved: boolean;
                cleanedOldFiles: number;
              };
            };
            const result = syncBirthdayConfigToPublic(parsed);
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify(result));
          } catch (err) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(
              JSON.stringify({
                ok: false,
                error: err instanceof Error ? err.message : 'Failed to sync project files',
              })
            );
          }
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), localProjectSyncPlugin()],
  optimizeDeps: {
    exclude: ['heic-to', 'heic-to/csp'],
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three', '@react-three/fiber', '@react-three/drei'],
          motion: ['framer-motion', 'gsap'],
        },
      },
    },
  },
});
