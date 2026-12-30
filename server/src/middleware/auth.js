import { createClient } from '@supabase/supabase-js';

export function getSupabaseClient(accessToken = null) {
  const url = process.env.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY;

  if (!url || !anonKey || url.includes('your-project')) {
    return null;
  }

  return createClient(url, anonKey, {
    global: accessToken
      ? { headers: { Authorization: `Bearer ${accessToken}` } }
      : undefined,
  });
}

function extractBearerToken(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  return header.slice(7).trim() || null;
}

/**
 * Attaches req.user and req.accessToken if a valid Supabase JWT is provided.
 * Allows guest requests through without failing.
 */
export async function optionalAuth(req, _res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    req.user = null;
    req.accessToken = null;
    return next();
  }

  const supabase = getSupabaseClient(token);
  if (!supabase) {
    req.user = null;
    req.accessToken = null;
    return next();
  }

  try {
    const { data, error } = await supabase.auth.getUser(token);
    if (!error && data?.user) {
      req.user = data.user;
      req.accessToken = token;
    } else {
      req.user = null;
      req.accessToken = null;
    }
  } catch {
    req.user = null;
    req.accessToken = null;
  }
  return next();
}

/**
 * Requires an authenticated Supabase user. Returns 401 for guests.
 */
export async function requireAuth(req, res, next) {
  await optionalAuth(req, res, () => {
    if (!req.user) {
      return res.status(401).json({
        error: 'Authentication required. Sign in to save or manage brief history.',
      });
    }
    return next();
  });
}
