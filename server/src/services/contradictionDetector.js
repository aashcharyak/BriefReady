/**
 * Detects logical contradictions in a client request and merges them
 * with any AI-reported contradictions without duplicating IDs.
 */
export function detectContradictions(rawText, aiContradictions = []) {
  const lower = String(rawText || '').toLowerCase();
  const detected = [];

  const hasUrgency = /\b(asap|soon|fast|rushed|quickly)\b/i.test(lower);
  const hasFlexible = /\b(flexible|maybe next month|no rush)\b/i.test(lower);
  const hasLowBudget = /\b(cheap|tight|affordable|reasonable|low budget)\b/i.test(lower);
  const hasComplexScope = /\b(portal|billing|gps|real-time|payouts|custom login|chat|dashboard)\b/i.test(lower);
  const hasOnePage = /\b(one-page|one page|single-page|single page|landing page only)\b/i.test(lower);
  const hasSeparatePages = /\b(separate\s+\w+\s+pages?|menu and contact pages|multiple pages|few pages|about,\s*services)\b/i.test(lower);

  if (hasOnePage && hasSeparatePages) {
    detected.push({
      id: 'contra-onepage-multipage',
      title: 'Single-Page vs. Multi-Page Scope',
      detail:
        'Request mentions a one-page/single-page site alongside separate or multiple pages. Clarify whether sections live on one page or separate routes.',
    });
  }

  if (hasUrgency && hasComplexScope) {
    detected.push({
      id: 'contra-speed-scope',
      title: 'Timeline vs. Technical Complexity',
      detail:
        'Request asks for rapid delivery alongside custom engineering features (e.g., portals, real-time tracking, or billing). Recommend phasing into MVP + Phase 2.',
    });
  }

  if (hasLowBudget && hasComplexScope) {
    detected.push({
      id: 'contra-budget-scope',
      title: 'Budget Constraint vs. Custom Scope',
      detail:
        'Low-budget language conflicts with custom backend or multi-feature requirements. Clarify must-have vs. nice-to-have items.',
    });
  }

  if (hasUrgency && hasFlexible) {
    detected.push({
      id: 'contra-urgency-flex',
      title: 'Conflicting Timeline Signals',
      detail:
        'Message mentions both "flexible" timing and urgent delivery ("ASAP"/"quickly"). Lock down a single hard launch date.',
    });
  }

  const seen = new Set(detected.map((c) => c.id));
  for (const c of aiContradictions) {
    if (c && c.id && !seen.has(c.id)) {
      seen.add(c.id);
      detected.push(c);
    }
  }

  return detected;
}
