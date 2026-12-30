import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import {
  normalizeForMatch,
  quoteExistsInSource,
  verifyItemQuotes,
  extractVagueMatches,
} from '../src/services/quoteVerifier.js';
import { detectContradictions } from '../src/services/contradictionDetector.js';
import { trackReplyUpdates } from '../src/services/replyTracker.js';
import { AnalyzeRequestSchema, AIAnalysisOutputSchema } from '../src/schemas/brief.schema.js';

describe('Quote Verification ("No proof, no Confirmed")', () => {
  it('matches quotes ignoring case and extra whitespace', () => {
    const source = 'Build a modern   website for my   BAKERY quickly.';
    expect(normalizeForMatch(source)).toBe('build a modern website for my bakery quickly.');
    expect(quoteExistsInSource('website for my bakery', source)).toBe(true);
  });

  it('downgrades Confirmed items to Unclear when quote is missing or hallucinated', () => {
    const source = 'Build a modern website for my bakery quickly. It should have a menu page.';
    const items = [
      {
        id: 'item-goal',
        category: 'Project Goal',
        status: 'Confirmed',
        summary: 'Bakery website',
        value: 'Bakery website',
        quote: 'website for my bakery',
        linkedTerms: [],
      },
      {
        id: 'item-budget',
        category: 'Budget Range',
        status: 'Confirmed',
        summary: 'Hallucinated budget',
        value: '$2,500',
        quote: 'budget is $2,500',
        linkedTerms: [],
      },
    ];

    const verified = verifyItemQuotes(items, source);
    expect(verified[0].status).toBe('Confirmed');
    expect(verified[1].status).toBe('Unclear');
    expect(verified[1].quote).toBeNull();
  });

  it('highlights vague words with exact positions', () => {
    const text = 'Build a modern website for my bakery quickly.';
    const matches = extractVagueMatches(text);
    const terms = matches.map((m) => m.term.toLowerCase());
    expect(terms).toContain('modern');
    expect(terms).toContain('quickly');
  });
});

describe('Zod Schema Validation', () => {
  it('rejects requests shorter than 20 chars or exceeding 10000 chars', () => {
    expect(AnalyzeRequestSchema.safeParse({ text: 'Too short' }).success).toBe(false);
    expect(AnalyzeRequestSchema.safeParse({ text: 'a'.repeat(10001) }).success).toBe(false);
    expect(
      AnalyzeRequestSchema.safeParse({
        text: 'Build a modern website for my bakery quickly.',
      }).success
    ).toBe(true);
  });

  it('rejects malformed AI output shapes', () => {
    const malformed = { items: [{ id: 'x', status: 'InvalidStatus' }] };
    expect(AIAnalysisOutputSchema.safeParse(malformed).success).toBe(false);
  });
});

describe('Contradiction Alerts', () => {
  it('detects one-page site vs separate pages conflict', () => {
    const text = 'We want a one-page site with separate menu and contact pages.';
    const conflicts = detectContradictions(text);
    expect(conflicts.some((c) => c.id === 'contra-onepage-multipage')).toBe(true);
  });

  it('detects urgency + complex scope and low budget + complex scope', () => {
    const text = 'Need a custom login client portal with billing ASAP on a tight budget.';
    const conflicts = detectContradictions(text);
    const ids = conflicts.map((c) => c.id);
    expect(ids).toContain('contra-speed-scope');
    expect(ids).toContain('contra-budget-scope');
  });
});

describe('Reply Tracking', () => {
  it('moves Unclear/Missing items to Confirmed when reply contains matching proof', () => {
    const existingItems = [
      {
        id: 'item-timeline',
        category: 'Timeline & Deadline',
        status: 'Unclear',
        summary: 'Relative timeframe',
        value: 'quickly',
        quote: 'quickly',
        linkedTerms: [],
      },
      {
        id: 'item-budget',
        category: 'Budget Range',
        status: 'Missing',
        summary: 'Missing budget',
        value: 'To be confirmed',
        quote: null,
        linkedTerms: [],
      },
    ];

    const replyText = 'We need it live within 2 weeks and our budget is $2,500.';
    const result = trackReplyUpdates(existingItems, replyText);

    expect(result.updates.length).toBe(2);
    expect(result.items[0].status).toBe('Confirmed');
    expect(result.items[0].quote).toContain('within 2 weeks');
    expect(result.items[1].status).toBe('Confirmed');
    expect(result.items[1].quote).toContain('$2,500');
  });
});

describe('Express API Endpoints', () => {
  const app = createApp();

  it('GET /api/health returns service status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.service).toBe('briefready-backend');
  });

  it('POST /api/analyze analyzes a sample request with verified quotes', async () => {
    const res = await request(app).post('/api/analyze').send({
      text: 'Build a modern website for my bakery quickly. It should have a menu page.',
    });

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.items)).toBe(true);
    expect(Array.isArray(res.body.vagueMatches)).toBe(true);
    expect(Array.isArray(res.body.questions)).toBe(true);
    expect(Array.isArray(res.body.checklist)).toBe(true);

    const confirmed = res.body.items.filter((i) => i.status === 'Confirmed');
    expect(confirmed.length).toBeGreaterThan(0);
    for (const item of confirmed) {
      expect(quoteExistsInSource(item.quote, res.body.originalText)).toBe(true);
    }
  });

  it('POST /api/analyze returns 400 for empty or short text', async () => {
    const res = await request(app).post('/api/analyze').send({ text: 'hi' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBeTruthy();
  });

  it('GET /api/briefs requires authentication (401 for guests)', async () => {
    const res = await request(app).get('/api/briefs');
    expect(res.status).toBe(401);
  });
});
