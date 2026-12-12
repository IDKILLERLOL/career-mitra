import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

function localApiMiddleware(): Plugin {
  return {
    name: 'career-mitra-local-api',
    configureServer(server) {
      const env = loadEnv('development', process.cwd(), '');
      for (const key of [
        'GEMINI_API_KEY',
        'GEMINI_MODEL',
        'GITHUB_TOKEN',
        'FIREBASE_SERVICE_ACCOUNT_B64',
        'UPSTASH_REDIS_REST_URL',
        'UPSTASH_REDIS_REST_TOKEN',
        'REQUIRE_APP_CHECK',
        'GMAIL_CLIENT_ID',
        'GMAIL_CLIENT_SECRET',
        'GMAIL_REFRESH_TOKEN',
        'GMAIL_SENDER',
      ]) {
        if (env[key] && !process.env[key]) process.env[key] = env[key];
      }

      const routes: Record<string, string> = {
        '/api/discover-opportunities': './api/discover-opportunities.ts',
        '/api/discover-people': './api/discover-people.ts',
        '/api/financial-products': './api/financial-products.ts',
        '/api/news': './api/news.ts',
        '/api/github': './api/github.ts',
        '/api/admin-set-role': './api/admin-set-role.ts',
        '/api/admin-delete-account': './api/admin-delete-account.ts',
        '/api/send-verification-email': './api/send-verification-email.ts',
        '/api/generate-goal-roadmap': './api/generate-goal-roadmap.ts',
        '/api/monitor-goal-progress': './api/monitor-goal-progress.ts',
        '/api/verify-goal-proof': './api/verify-goal-proof.ts',
        '/api/validate-goal-step': './api/validate-goal-step.ts',
        '/api/generate-syllabus-plan': './api/generate-syllabus-plan.ts',
        '/api/generate-syllabus-quiz': './api/generate-syllabus-quiz.ts',
      };

      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/')) return next();
        const url = new URL(req.url, 'http://localhost');
        const handlerPath = routes[url.pathname];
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
            const query: Record<string, string> = {};
            for (const [key, value] of url.searchParams) query[key] = value;
            await mod.default(
              { method: req.method, url: req.url, query, headers: req.headers, body: parsedBody },
              apiRes,
            );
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
});
