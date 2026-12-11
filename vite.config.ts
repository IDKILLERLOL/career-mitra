import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

function localApiMiddleware(): Plugin {
  return {
    name: 'career-mitra-local-api',
    configureServer(server) {
      const env = loadEnv('development', process.cwd(), '');
      if (env.GEMINI_API_KEY && !process.env.GEMINI_API_KEY) {
        process.env.GEMINI_API_KEY = env.GEMINI_API_KEY;
      }

      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/')) return next();
        const route = req.url.split('?')[0];
        let handlerPath: string | null = null;
        if (route === '/api/discover-opportunities') handlerPath = './api/discover-opportunities.ts';
        if (route === '/api/discover-people') handlerPath = './api/discover-people.ts';
        if (route === '/api/financial-products') handlerPath = './api/financial-products.ts';
        if (!handlerPath) return next();

        let rawBody = '';
        req.on('data', (chunk) => {
          rawBody += chunk;
        });
        req.on('end', async () => {
          try {
            const mod = await server.ssrLoadModule(handlerPath!);
            let parsedBody: unknown = {};
            if (rawBody) {
              try {
                parsedBody = JSON.parse(rawBody);
              } catch {
                parsedBody = {};
              }
            }
            const apiRes = {
              status(code: number) {
                res.statusCode = code;
                return apiRes;
              },
              setHeader(name: string, value: string) {
                res.setHeader(name, value);
              },
              json(payload: unknown) {
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify(payload));
              },
            };
            await mod.default({ method: req.method, body: parsedBody }, apiRes);
          } catch (err) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(
              JSON.stringify({
                error: 'INTERNAL_API_ERROR',
                message: err instanceof Error ? err.message : 'Unknown error',
              }),
            );
          }
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), localApiMiddleware()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
    dedupe: ['three'],
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three') || id.includes('react-force-graph-3d')) {
            return 'graph-3d';
          }
          if (id.includes('react-force-graph-2d') || id.includes('force-graph')) {
            return 'graph-2d';
          }
        },
      },
    },
  },
});
