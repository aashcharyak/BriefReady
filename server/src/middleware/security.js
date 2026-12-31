import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

export function configureSecurityMiddleware(app) {
  app.use(helmet());

  const rawOrigin = process.env.CORS_ORIGIN || 'http://localhost:5173';
  const allowedOrigin =
    rawOrigin === '*'
      ? '*'
      : rawOrigin.includes(',')
        ? rawOrigin.split(',').map((o) => o.trim()).filter(Boolean)
        : rawOrigin;
  app.use(
    cors({
      origin: allowedOrigin,
      methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  // Rate limit API endpoints to protect AI quota and server resources
  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests. Please wait a minute before trying again.' },
  });

  // Tighter rate limit for AI-backed routes (/api/analyze, /api/reply)
  const aiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'AI rate limit reached. Please wait a minute before trying again.' },
  });

  app.use('/api', apiLimiter);
  app.use('/api/analyze', aiLimiter);
  app.use('/api/reply', aiLimiter);

  // Responsible design: log only method, path, status, and duration — never request text
  app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
      if (process.env.NODE_ENV !== 'test') {
        const ms = Date.now() - start;
        console.log(`${req.method} ${req.path} -> ${res.statusCode} (${ms}ms)`);
      }
    });
    next();
  });
}
