import { Router } from 'express';
import { AnalyzeRequestSchema, ReplyRequestSchema } from '../schemas/brief.schema.js';
import { analyzeRequest } from '../services/geminiAnalyzer.js';
import { evaluateBriefUpdate } from '../services/briefUpdater.js';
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

  try {
    const proposal = await evaluateBriefUpdate(parsed.data);
    return res.json(proposal);
  } catch (err) {
    if (err?.code === 'AI_TIMEOUT') {
      return res.status(504).json({
        error: 'Update check timed out. Your brief was not changed — please retry.',
      });
    }
    if (err?.code === 'INVALID_AI_OUTPUT') {
      return res.status(502).json({
        error: err.message,
      });
    }
    return res.status(502).json({
      error: 'Could not evaluate the update right now. Your brief was not changed.',
    });
  }
});

export default router;
