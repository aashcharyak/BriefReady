const VAGUE_LEXICON = [
  { word: 'asap', reason: 'No concrete deadline or target date specified.' },
  { word: 'soon', reason: 'Relative timeframe; needs an exact calendar date.' },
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

export function analyzeClientRequest(rawText) {
  const text = rawText.trim();
  const sentences = text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const lower = text.toLowerCase();

  // 1. Detect vague matches with positions
  const vagueMatches = [];
  VAGUE_LEXICON.forEach((entry) => {
    const regex = new RegExp(`\\b(${entry.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})\\b`, 'gi');
    let match;
    while ((match = regex.exec(text)) !== null) {
      const sentence =
        sentences.find((s) => s.toLowerCase().includes(match[0].toLowerCase())) || text;
      vagueMatches.push({
        id: `vague-${match.index}-${match[0].toLowerCase()}`,
        term: match[0],
        index: match.index,
        length: match[0].length,
        reason: entry.reason,
        quote: sentence,
      });
    }
  });

  vagueMatches.sort((a, b) => a.index - b.index);
  const uniqueVague = [];
  let lastEnd = -1;
  for (const m of vagueMatches) {
    if (m.index >= lastEnd) {
      uniqueVague.push(m);
      lastEnd = m.index + m.length;
    }
  }

  // 2. Build Structured Brief Points (Confirmed, Unclear, Missing)
  const items = [];
  const findQuoteFor = (keywords) => {
    for (const s of sentences) {
      const sl = s.toLowerCase();
      if (keywords.some((k) => sl.includes(k))) {
        return s;
      }
    }
    return null;
  };

  const goalQuote = findQuoteFor([
    'website',
    'redesign',
    'app',
    'mvp',
    'brand',
    'landing page',
    'portal',
    'store',
    'platform',
    'build',
    'need',
  ]);
  if (goalQuote) {
    items.push({
      id: 'item-goal',
      category: 'Project Goal',
      status: 'Confirmed',
      summary: 'Core deliverable explicitly requested by the client.',
      value: goalQuote.length > 90 ? goalQuote.slice(0, 87) + '...' : goalQuote,
      quote: goalQuote,
      linkedTerms: [],
    });
  } else {
    items.push({
      id: 'item-goal',
      category: 'Project Goal',
      status: 'Missing',
      summary: 'No clear primary deliverable or project type stated.',
      value: 'To be confirmed',
      quote: null,
      linkedTerms: [],
    });
  }

  const featureQuote = findQuoteFor([
    'home',
    'about',
    'services',
    'contact',
    'gps',
    'chat',
    'payout',
    'login',
    'billing',
    'templates',
    'dashboard',
  ]);
  if (featureQuote) {
    const hasUncertainty = /\b(maybe|probably|not sure|few)\b/i.test(featureQuote);
    items.push({
      id: 'item-features',
      category: 'Scope & Features',
      status: hasUncertainty ? 'Unclear' : 'Confirmed',
      summary: hasUncertainty
        ? 'Features are mentioned with tentative language ("maybe" / "probably").'
        : 'Specific functional features or pages were explicitly named.',
      value: hasUncertainty ? 'Tentative feature list — needs lock-in' : 'Explicitly listed in request',
      quote: featureQuote,
      linkedTerms: uniqueVague
        .filter((v) => featureQuote.toLowerCase().includes(v.term.toLowerCase()))
        .map((v) => v.term.toLowerCase()),
    });
  } else {
    items.push({
      id: 'item-features',
      category: 'Scope & Features',
      status: 'Missing',
      summary: 'Exact pages, user flows, or feature list not specified.',
      value: 'To be confirmed',
      quote: null,
      linkedTerms: [],
    });
  }

  const timelineQuote = findQuoteFor([
    'asap',
    'soon',
    'week',
    'month',
    'deadline',
    'conference',
    'launch',
    'fast',
    'flexible',
    'date',
  ]);
  if (timelineQuote) {
    const hasExactDate = /\b(\d{1,2}\s?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)|q[1-4]|202\d|\d+\s?weeks?)\b/i.test(
      timelineQuote
    );
    items.push({
      id: 'item-timeline',
      category: 'Timeline & Deadline',
      status: hasExactDate ? 'Confirmed' : 'Unclear',
      summary: hasExactDate
        ? 'Concrete timeline reference provided.'
        : 'Urgency is mentioned without a fixed launch date.',
      value: hasExactDate ? 'Specific timeframe stated' : 'Ambiguous urgency — needs exact date',
      quote: timelineQuote,
      linkedTerms: uniqueVague
        .filter((v) => timelineQuote.toLowerCase().includes(v.term.toLowerCase()))
        .map((v) => v.term.toLowerCase()),
    });
  } else {
    items.push({
      id: 'item-timeline',
      category: 'Timeline & Deadline',
      status: 'Missing',
      summary: 'No target launch date or milestone schedule mentioned.',
      value: 'To be confirmed',
      quote: null,
      linkedTerms: [],
    });
  }

  const budgetQuote = findQuoteFor([
    '$',
    'budget',
    'cheap',
    'tight',
    'reasonable',
    'affordable',
    'cost',
    'price',
    'usd',
    'inr',
  ]);
  if (budgetQuote) {
    const hasNumber = /\$\s?\d+|\d+\s?(k|usd|eur|inr)/i.test(budgetQuote);
    items.push({
      id: 'item-budget',
      category: 'Budget Range',
      status: hasNumber ? 'Confirmed' : 'Unclear',
      summary: hasNumber
        ? 'Numeric budget figure stated in request.'
        : 'Qualitative budget terms used without a numeric range.',
      value: hasNumber ? 'Numeric budget stated' : 'Unquantified budget expectation',
      quote: budgetQuote,
      linkedTerms: uniqueVague
        .filter((v) => budgetQuote.toLowerCase().includes(v.term.toLowerCase()))
        .map((v) => v.term.toLowerCase()),
    });
  } else {
    items.push({
      id: 'item-budget',
      category: 'Budget Range',
      status: 'Missing',
      summary: 'No budget ceiling or pricing model mentioned.',
      value: 'To be confirmed',
      quote: null,
      linkedTerms: [],
    });
  }

  const designQuote = findQuoteFor([
    'modern',
    'clean',
    'similar to',
    'stripe',
    'linear',
    'premium',
    'cozy',
    'nice',
    'logo',
  ]);
  if (designQuote) {
    items.push({
      id: 'item-design',
      category: 'Visual & Brand Direction',
      status: 'Unclear',
      summary: 'Subjective style adjectives require concrete visual sign-off.',
      value: 'Subjective aesthetic cues — needs moodboard',
      quote: designQuote,
      linkedTerms: uniqueVague
        .filter((v) => designQuote.toLowerCase().includes(v.term.toLowerCase()))
        .map((v) => v.term.toLowerCase()),
    });
  } else {
    items.push({
      id: 'item-design',
      category: 'Visual & Brand Direction',
      status: 'Missing',
      summary: 'No brand guidelines, references, or visual style provided.',
      value: 'To be confirmed',
      quote: null,
      linkedTerms: [],
    });
  }

  const contentQuote = findQuoteFor(['copy', 'logo', 'assets', 'photos', 'content']);
  items.push({
    id: 'item-assets',
    category: 'Content & Brand Assets',
    status: contentQuote ? 'Unclear' : 'Missing',
    summary: contentQuote
      ? 'Assets are mentioned as incomplete or placeholder.'
      : 'Ownership of copywriting, imagery, and brand assets is not stated.',
    value: contentQuote ? 'Assets not finalized' : 'To be confirmed',
    quote: contentQuote || null,
    linkedTerms: [],
  });

  // 3. Contradiction Detection
  const contradictions = [];
  const hasUrgency = /\b(asap|soon|fast|rushed)\b/i.test(lower);
  const hasFlexible = /\b(flexible|maybe next month)\b/i.test(lower);
  const hasLowBudget = /\b(cheap|tight|affordable|reasonable)\b/i.test(lower);
  const hasComplexScope = /\b(portal|billing|gps|real-time|payouts|custom login|chat)\b/i.test(lower);

  if (hasUrgency && hasComplexScope) {
    contradictions.push({
      id: 'contra-speed-scope',
      title: 'Timeline vs. Technical Complexity',
      detail:
        'Request asks for rapid delivery ("ASAP" / "soon") alongside custom engineering features (e.g., portals, real-time tracking, or billing). Recommend phasing into MVP + Phase 2.',
    });
  }
  if (hasLowBudget && hasComplexScope) {
    contradictions.push({
      id: 'contra-budget-scope',
      title: 'Budget Constraint vs. Custom Scope',
      detail:
        'Low-budget language ("cheap" / "tight") conflicts with custom backend or multi-feature requirements. Clarify must-have vs. nice-to-have items.',
    });
  }
  if (hasUrgency && hasFlexible) {
    contradictions.push({
      id: 'contra-urgency-flex',
      title: 'Conflicting Timeline Signals',
      detail:
        'Message mentions both "flexible" timing and "ASAP" urgency. Lock down a single hard launch date.',
    });
  }

  // 4. Client Questions with Quick Answer Choices
  const questions = [
    {
      id: 'q-timeline',
      targetItemId: 'item-timeline',
      category: 'Timeline & Deadline',
      question: 'What is the exact target launch date or delivery window?',
      choices: ['Within 1 week', 'A fixed date', '2–4 weeks', 'Flexible'],
    },
    {
      id: 'q-budget',
      targetItemId: 'item-budget',
      category: 'Budget Range',
      question: 'What budget range or billing structure are you comfortable with?',
      choices: ['Under $1,500', '$1,500 – $5,000', 'Fixed milestone', 'Hourly'],
    },
    {
      id: 'q-deliverables',
      targetItemId: 'item-features',
      category: 'Scope & Features',
      question: 'Which deliverable scope should we lock in for Phase 1?',
      choices: ['Landing page only', 'Full 5-page site', 'Design + Dev', 'Interactive MVP'],
    },
    {
      id: 'q-assets',
      targetItemId: 'item-assets',
      category: 'Content & Brand Assets',
      question: 'Who will provide the final copy, logo, and imagery?',
      choices: ['Client provides all', 'Need copywriting', 'Use stock + AI draft', 'Brand kit ready'],
    },
  ];

  // 5. Actionable Checklist
  const checklist = [
    { id: 'chk-1', label: 'Confirm exact launch date & review milestones', done: false },
    { id: 'chk-2', label: 'Lock Phase 1 vs. Phase 2 feature scope', done: false },
    { id: 'chk-3', label: 'Approve budget range and 50% deposit terms', done: false },
    { id: 'chk-4', label: 'Collect brand assets, domain access, and copy', done: false },
    { id: 'chk-5', label: 'Send finalized BriefReady summary for client sign-off', done: false },
  ];

  return {
    originalText: text,
    vagueMatches: uniqueVague,
    items,
    contradictions,
    questions,
    checklist,
    analyzedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  };
}
