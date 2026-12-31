/**
 * Normalizes text for quote matching by collapsing whitespace and lowercasing.
 */
export function normalizeForMatch(text) {
  return String(text || '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/**
 * Checks whether a quote exists verbatim in the source text,
 * ignoring case and extra whitespace.
 */
export function quoteExistsInSource(quote, sourceText) {
  if (!quote || !sourceText) return false;
  const normalizedQuote = normalizeForMatch(quote);
  if (normalizedQuote.length < 2) return false;
  const normalizedSource = normalizeForMatch(sourceText);
  return normalizedSource.includes(normalizedQuote);
}

/**
 * Finds which message in [{ id, text }, ...] contains the verbatim quote,
 * ignoring case and extra whitespace. Checks newest messages first so
 * fresh updates get accurate provenance.
 */
export function findQuoteSourceMessage(quote, messages = []) {
  if (!quote || !Array.isArray(messages) || messages.length === 0) return null;
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const msg = messages[i];
    if (msg?.text && quoteExistsInSource(quote, msg.text)) {
      return msg.id;
    }
  }
  return null;
}

/**
 * Enforces the core BriefReady rule: "No proof, no Confirmed."
 * Checks quotes against the original request and all follow-up update messages.
 * Preserves manual user edits (manualEdit: true) without downgrading them.
 */
export function verifyItemQuotesAgainstMessages(items, messages) {
  return items.map((item) => {
    if (item.manualEdit) {
      return {
        ...item,
        sourceMessageId: item.sourceMessageId || 'manual',
      };
    }

    const matchedSourceId = findQuoteSourceMessage(item.quote, messages);

    if (item.status === 'Confirmed' && !matchedSourceId) {
      return {
        ...item,
        status: 'Unclear',
        quote: null,
        sourceMessageId: null,
        value: item.value === 'To be confirmed' ? 'To be confirmed' : `${item.value} (unverified)`,
        summary: 'Downgraded from Confirmed: no matching verbatim quote found in the request or updates.',
      };
    }

    if (item.status === 'Unclear' && item.quote && !matchedSourceId) {
      return {
        ...item,
        quote: null,
        sourceMessageId: null,
      };
    }

    if (item.status === 'Missing') {
      return {
        ...item,
        quote: null,
        sourceMessageId: null,
      };
    }

    return {
      ...item,
      sourceMessageId: matchedSourceId || item.sourceMessageId || null,
    };
  });
}

/**
 * Enforces the core BriefReady rule: "No proof, no Confirmed."
 * Any Confirmed item whose quote cannot be verified against sourceText
 * is downgraded to Unclear. Unclear items with unverified quotes have
 * their quote cleared.
 */
export function verifyItemQuotes(items, sourceText) {
  return verifyItemQuotesAgainstMessages(items, [
    { id: 'original', text: String(sourceText || '') },
  ]);
}

export const VAGUE_LEXICON = [
  { word: 'asap', reason: 'No concrete deadline or target date specified.' },
  { word: 'soon', reason: 'Relative timeframe; needs an exact calendar date.' },
  { word: 'quickly', reason: 'Relative delivery speed; needs an exact target date.' },
  { word: 'modern', reason: 'Subjective aesthetic term; requires visual references.' },
  { word: 'clean', reason: 'Subjective style descriptor; needs layout examples.' },
  { word: 'nice', reason: 'Too broad to scope design or UX expectations.' },
  { word: 'cheap', reason: 'No numeric budget range or cap provided.' },
  { word: 'tight', reason: 'Budget constraint is unquantified.' },
  { word: 'reasonable', reason: 'Subjective pricing expectation; needs a dollar range.' },
  { word: 'affordable', reason: 'Undefined budget ceiling.' },
  { word: 'few pages', reason: 'Exact page count and content structure are unconfirmed.' },
  { word: 'few', reason: 'Quantity is unspecified.' },
  { word: 'maybe', reason: 'Indicates unconfirmed scope that could cause scope creep.' },
  { word: 'probably', reason: 'Uncertain requirement; needs explicit yes/no.' },
  { word: 'similar to', reason: 'Broad benchmark; clarify which specific features or visuals.' },
  { word: 'fast', reason: 'Undefined velocity or delivery milestone.' },
  { word: 'flexible', reason: 'Open-ended constraint; needs boundaries to schedule work.' },
  { word: 'simple', reason: 'Complexity is subjective; define exact functionality.' },
  { word: 'premium', reason: 'Subjective brand tone; needs moodboard alignment.' },
  { word: 'not sure', reason: 'Client uncertainty—must be locked before kickoff.' },
];

/**
 * Extracts and deduplicates vague-word matches with exact character indices.
 */
export function extractVagueMatches(rawText) {
  const text = String(rawText || '').trim();
  const sentences = text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const matches = [];
  for (const entry of VAGUE_LEXICON) {
    const escaped = entry.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`\\b(${escaped})\\b`, 'gi');
    let match;
    while ((match = regex.exec(text)) !== null) {
      const sentence =
        sentences.find((s) => s.toLowerCase().includes(match[0].toLowerCase())) || text;
      matches.push({
        id: `vague-${match.index}-${match[0].toLowerCase()}`,
        term: match[0],
        index: match.index,
        length: match[0].length,
        reason: entry.reason,
        quote: sentence,
      });
    }
  }

  matches.sort((a, b) => a.index - b.index);
  const unique = [];
  let lastEnd = -1;
  for (const m of matches) {
    if (m.index >= lastEnd) {
      unique.push(m);
      lastEnd = m.index + m.length;
    }
  }
  return unique;
}
