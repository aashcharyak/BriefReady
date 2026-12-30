import { Router } from 'express';
import { AnalyzeRequestSchema, ReplyRequestSchema } from '../schemas/brief.schema.js';
import { analyzeRequest } from '../services/geminiAnalyzer.js';
import { trackReplyUpdates } from '../services/replyTracker.js';
import { optionalAuth } from '../middleware/auth.js';

const router = Router();

router.post('/analyze', optionalAuth, async (req, res) => {
  const parsed = AnalyzeRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Invalid request payload.',
      issues: parsed.error.issues,
    });
  }

  try {
    const result = await analyzeRequest(parsed.data.text);
    return res.json(result);
  } catch {
    return res.status(502).json({
      error: 'Analysis service encountered an error. Please retry.',
    });
  }
});

router.post('/reply', optionalAuth, async (req, res) => {
  const parsed = ReplyRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Invalid reply payload.',
      issues: parsed.error.issues,
    });
  }

  const tracked = trackReplyUpdates(parsed.data.items, parsed.data.replyText);
  return res.json(tracked);
});

export default router;
