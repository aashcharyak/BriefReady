import express from 'express';
import { configureSecurityMiddleware } from './middleware/security.js';
import analyzeRoutes from './routes/analyze.js';
import briefsRoutes from './routes/briefs.js';

export function createApp() {
  const app = express();

  configureSecurityMiddleware(app);
  app.use(express.json({ limit: '64kb' }));

  app.get('/', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'briefready-backend',
      endpoints: ['/api/health', '/api/analyze', '/api/reply', '/api/briefs'],
    });
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'briefready-backend',
      aiConfigured: Boolean(
        process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your_gemini_api_key_here'
      ),
      dbConfigured: Boolean(
        process.env.SUPABASE_URL && !process.env.SUPABASE_URL.includes('your-project')
      ),
    });
  });

  app.use('/api', analyzeRoutes);
  app.use('/api/briefs', briefsRoutes);

  app.use((_req, res) => {
    res.status(404).json({ error: 'Route not found.' });
  });

  return app;
}
