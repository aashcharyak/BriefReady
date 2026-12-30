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
