import { supabase } from './supabase';

const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');
const REQUEST_TIMEOUT_MS = 20000;

async function fetchWithTimeout(url, options, timeoutMs = REQUEST_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new Error('Request timed out. Please try again.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export async function requestBackendAnalysis(rawText) {
  let accessToken = null;
  if (supabase) {
    const { data } = await supabase.auth.getSession();
    accessToken = data?.session?.access_token || null;
  }

  const response = await fetchWithTimeout(`${API_BASE_URL}/api/analyze`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
    body: JSON.stringify({ text: rawText }),
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.error || `Could not analyse the request (${response.status}). Please try again.`);
  }

  const data = await response.json();

  return {
    originalText: data.originalText || rawText,
    vagueMatches: data.vagueMatches || [],
    items: data.items || data.points || [],
    contradictions: data.contradictions || [],
    questions: data.questions || [],
    checklist: data.checklist || [
      { id: 'chk-1', label: 'Confirm exact launch date & review milestones', done: false },
      { id: 'chk-2', label: 'Lock Phase 1 vs. Phase 2 feature scope', done: false },
      { id: 'chk-3', label: 'Approve budget range and 50% deposit terms', done: false },
      { id: 'chk-4', label: 'Collect brand assets, domain access, and copy', done: false },
      { id: 'chk-5', label: 'Send finalized BriefReady summary for client sign-off', done: false },
    ],
    updates: Array.isArray(data.updates) ? data.updates : [],
    mode: data.mode || 'heuristic',
    analyzedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  };
}

export async function requestReplyTracking({
  originalText,
  previousUpdates = [],
  items,
  questions = [],
  contradictions = [],
  replyText,
}) {
  let accessToken = null;
  if (supabase) {
    const { data } = await supabase.auth.getSession();
    accessToken = data?.session?.access_token || null;
  }

  const response = await fetchWithTimeout(`${API_BASE_URL}/api/reply`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
    body: JSON.stringify({
      originalText: originalText || '',
      previousUpdates,
      items,
      questions,
      contradictions,
      replyText,
    }),
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.error || `Could not process reply (${response.status}).`);
  }

  return response.json();
}

export async function saveBriefToSupabase({ briefId, userId, rawRequest, analysisJson }) {
  if (!supabase || !userId || userId === 'guest_session') return null;

  const payload = {
    user_id: userId,
    title: rawRequest.slice(0, 48).trim() + (rawRequest.length > 48 ? '...' : ''),
    raw_request: rawRequest,
    analysis_json: analysisJson,
    updated_at: new Date().toISOString(),
  };

  if (briefId) {
    const { data, error } = await supabase
      .from('briefs')
      .update(payload)
      .eq('id', briefId)
      .eq('user_id', userId)
      .select()
      .single();
    if (error) throw error;
    return data;
  } else {
    const { data, error } = await supabase
      .from('briefs')
      .insert(payload)
      .select()
      .single();
    if (error) throw error;
    return data;
  }
}

export async function saveBriefReplyToSupabase({ briefId, userId, replyText, updates }) {
  if (!supabase || !briefId || !userId || userId === 'guest_session') return null;

  const { data, error } = await supabase
    .from('brief_replies')
    .insert({
      brief_id: briefId,
      user_id: userId,
      reply_text: replyText,
      updates: Array.isArray(updates) ? updates : [],
    })
    .select('id, brief_id, reply_text, updates, created_at')
    .single();
  if (error) throw error;
  return data;
}

export async function getBriefReplies(briefId, userId) {
  if (!supabase || !briefId || !userId || userId === 'guest_session') return [];

  const { data, error } = await supabase
    .from('brief_replies')
    .select('id, brief_id, reply_text, updates, created_at')
    .eq('brief_id', briefId)
    .eq('user_id', userId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function getSavedBriefs(userId) {
  if (!supabase || !userId || userId === 'guest_session') return [];

  const { data, error } = await supabase
    .from('briefs')
    .select('id, title, raw_request, analysis_json, updated_at')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function deleteSavedBrief(briefId, userId) {
  if (!supabase || !briefId || !userId || userId === 'guest_session') {
    return false;
  }

  const { error } = await supabase
    .from('briefs')
    .delete()
    .eq('id', briefId)
    .eq('user_id', userId);

  if (error) throw error;
  return true;
}
