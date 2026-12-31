import { quoteExistsInSource } from './quoteVerifier.js';

const CATEGORY_MATCHERS = [
  {
    id: 'item-timeline',
    categoryRegex: /timeline|deadline|launch|schedule|date/i,
    patterns: [
      /\b(by\s+(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|next\s+\w+|end\s+of\s+\w+|\d{1,2}(?:st|nd|rd|th)?(?:\s+\w+)?))\b/i,
      /\b(within\s+(?:\d+|a|an|one|two|three|four)\s+(?:days?|weeks?|months?))\b/i,
      /\b(in\s+(?:\d+|a|an|one|two|three|four)\s+(?:days?|weeks?|months?))\b/i,
      /\b(\d{4}-\d{2}-\d{2}|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2}|\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*)\b/i,
    ],
  },
  {
    id: 'item-budget',
    categoryRegex: /budget|cost|price|pricing|spend/i,
    patterns: [
      /(\$\s?\d[\d,]*(?:\s*[-–to]+\s*\$?\s?\d[\d,]*)?)/i,
      /(₹\s?\d[\d,]*(?:\s*[-–to]+\s*₹?\s?\d[\d,]*)?)/i,
      /\b(\d[\d,]*\s*(?:usd|inr|eur|gbp|rs\.?|rupees|dollars)|budget\s+is\s+[^.!?\n]+)/i,
    ],
  },
  {
    id: 'item-assets',
    categoryRegex: /content|asset|copy|photo|brand|logo/i,
    patterns: [
      /\b(we\s+(?:will|can)\s+(?:send|provide|supply)\s+[^.!?\n]+|photos?\s+and\s+prices?|brand\s+kit\s+ready|copy\s+is\s+ready)\b/i,
    ],
  },
  {
    id: 'item-features',
    categoryRegex: /feature|scope|page|deliverable|action|output/i,
    patterns: [
      /\b(pages?\s+(?:are|will be|:)\s+[^.!?\n]+|phase\s*1\s+(?:is|:)\s+[^.!?\n]+|only\s+need\s+[^.!?\n]+)\b/i,
    ],
  },
];

/**
 * Tracks which Unclear or Missing brief items can move to Confirmed
 * based on a client's reply, enforcing verbatim quote proof in replyText.
 */
export function trackReplyUpdates(existingItems, replyText) {
  const text = String(replyText || '').trim();
  const sentences = text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const updates = [];
  const updatedItems = existingItems.map((item) => {
    if (item.status === 'Confirmed') return item;

    const matcher = CATEGORY_MATCHERS.find(
      (m) => m.id === item.id || (item.category && m.categoryRegex.test(item.category))
    );
    if (!matcher) return item;

    for (const pattern of matcher.patterns) {
      const match = text.match(pattern);
      if (match) {
        const sentence =
          sentences.find((s) => s.toLowerCase().includes(match[0].toLowerCase())) || match[0];

        if (!quoteExistsInSource(sentence, text)) continue;

        const previousStatus = item.status;
        const nextItem = {
          ...item,
          status: 'Confirmed',
          value: match[0].trim(),
          quote: sentence,
          summary: `Updated from ${previousStatus} via client reply.`,
        };

        updates.push({
          itemId: item.id,
          category: item.category,
          previousStatus,
          newStatus: 'Confirmed',
          newValue: nextItem.value,
          replyQuote: sentence,
        });

        return nextItem;
      }
    }

    return item;
  });

  return {
    items: updatedItems,
    updates,
  };
}
