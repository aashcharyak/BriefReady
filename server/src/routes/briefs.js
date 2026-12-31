import { Router } from 'express';
import { SaveBriefSchema } from '../schemas/brief.schema.js';
import { getSupabaseClient, requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', requireAuth, async (req, res) => {
  const supabase = getSupabaseClient(req.accessToken);
  if (!supabase) {
    return res.status(503).json({ error: 'Database is not configured.' });
  }

  const { data, error } = await supabase
    .from('briefs')
    .select('id, title, raw_request, analysis_json, status, created_at, updated_at')
    .eq('user_id', req.user.id)
    .order('updated_at', { ascending: false });

  if (error) {
    return res.status(500).json({ error: 'Failed to load saved briefs.' });
  }

  return res.json({ briefs: data || [] });
});

router.post('/', requireAuth, async (req, res) => {
  const parsed = SaveBriefSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Invalid brief payload.',
    });
  }

  const supabase = getSupabaseClient(req.accessToken);
  if (!supabase) {
    return res.status(503).json({ error: 'Database is not configured.' });
  }

  const { data, error } = await supabase
    .from('briefs')
    .insert({
      user_id: req.user.id,
      title: parsed.data.title,
      raw_request: parsed.data.originalText,
      analysis_json: parsed.data.analysis,
    })
    .select('id, title, created_at, updated_at')
    .single();

  if (error) {
    return res.status(500).json({ error: 'Failed to save brief.' });
  }

  return res.status(201).json({ brief: data });
});

router.get('/:id/replies', requireAuth, async (req, res) => {
  const supabase = getSupabaseClient(req.accessToken);
  if (!supabase) {
    return res.status(503).json({ error: 'Database is not configured.' });
  }

  const { data, error } = await supabase
    .from('brief_replies')
    .select('id, brief_id, reply_text, updates, created_at')
    .eq('brief_id', req.params.id)
    .eq('user_id', req.user.id)
    .order('created_at', { ascending: true });

  if (error) {
    return res.status(500).json({ error: 'Failed to load brief update history.' });
  }

  return res.json({ replies: data || [] });
});

router.post('/:id/replies', requireAuth, async (req, res) => {
  const supabase = getSupabaseClient(req.accessToken);
  if (!supabase) {
    return res.status(503).json({ error: 'Database is not configured.' });
  }

  const replyText = String(req.body?.replyText || '').trim();
  const updates = Array.isArray(req.body?.updates) ? req.body.updates : [];
  if (replyText.length < 5 || replyText.length > 10000) {
    return res.status(400).json({ error: 'Reply text must be between 5 and 10,000 characters.' });
  }

  const { data, error } = await supabase
    .from('brief_replies')
    .insert({
      brief_id: req.params.id,
      user_id: req.user.id,
      reply_text: replyText,
      updates,
    })
    .select('id, brief_id, reply_text, updates, created_at')
    .single();

  if (error) {
    return res.status(500).json({ error: 'Failed to save reply history.' });
  }

  return res.status(201).json({ reply: data });
});

router.delete('/:id', requireAuth, async (req, res) => {
  const supabase = getSupabaseClient(req.accessToken);
  if (!supabase) {
    return res.status(503).json({ error: 'Database is not configured.' });
  }

  const { error } = await supabase
    .from('briefs')
    .delete()
    .eq('id', req.params.id)
    .eq('user_id', req.user.id);

  if (error) {
    return res.status(500).json({ error: 'Failed to delete brief.' });
  }

  return res.json({ deleted: true });
});

export default router;
