import { describe, it, expect, vi } from 'vitest';
import { evaluateBriefUpdate, isDuplicateQuestion } from '../src/services/briefUpdater.js';

const BASE_ORIGINAL = 'Build a modern website for my bakery quickly. It should have a menu page.';

const BASE_ITEMS = [
  {
    id: 'item-goal',
    category: 'Project Goal',
    status: 'Confirmed',
    summary: 'Bakery website',
    value: 'Bakery website',
    quote: 'website for my bakery',
    linkedTerms: [],
    sourceMessageId: 'original',
    manualEdit: false,
  },
  {
    id: 'item-timeline',
    category: 'Timeline & Deadline',
    status: 'Unclear',
    summary: 'Relative timeframe',
    value: 'quickly',
    quote: 'quickly',
    linkedTerms: ['quickly'],
    sourceMessageId: 'original',
    manualEdit: false,
  },
  {
    id: 'item-budget',
    category: 'Budget Range',
    status: 'Missing',
    summary: 'No budget stated',
    value: 'To be confirmed',
    quote: null,
    linkedTerms: [],
    sourceMessageId: null,
    manualEdit: false,
  },
];

const BASE_QUESTIONS = [
  {
    id: 'q-timeline',
    targetItemId: 'item-timeline',
    category: 'Timeline & Deadline',
    question: 'What is the exact target launch date or delivery window?',
    choices: ['Within 1 week', 'Within 2 weeks', 'Fixed date'],
    status: 'open',
    priority: 1,
    answerQuote: null,
    sourceMessageId: 'original',
  },
  {
    id: 'q-budget',
    targetItemId: 'item-budget',
    category: 'Budget Range',
    question: 'What is your approved budget range?',
    choices: ['Under $1,500', '$1,500–$5,000', 'Fixed milestone'],
    status: 'open',
    priority: 2,
    answerQuote: null,
    sourceMessageId: 'original',
  },
];

describe('Gemini Brief Updater (mocked model)', () => {
  it('handles a partial answer by keeping the question open and narrowing it', async () => {
    const generateFn = vi.fn().mockResolvedValue(
      JSON.stringify({
        pointUpdates: [
          {
            targetItemId: 'item-timeline',
            status: 'Unclear',
            value: 'Sometime next month',
            summary: 'Month given, exact date still missing.',
            quote: 'sometime next month',
            sourceMessageId: 'update-1',
          },
        ],
        newPoints: [],
        questionUpdates: [
          {
            questionId: 'q-timeline',
            status: 'open',
            narrowedQuestion: 'Which exact day next month should we launch?',
            narrowedChoices: ['1st of month', '15th of month', 'End of month'],
            answerQuote: null,
            sourceMessageId: null,
          },
        ],
        newQuestions: [],
        contradictions: [],
      })
    );

    const res = await evaluateBriefUpdate(
      {
        originalText: BASE_ORIGINAL,
        previousUpdates: [],
        items: BASE_ITEMS,
        questions: BASE_QUESTIONS,
        replyText: 'We want to launch sometime next month.',
      },
      { generateFn }
    );

    expect(res.mode).toBe('gemini');
    expect(res.proposedItems.find((i) => i.id === 'item-timeline').status).toBe('Unclear');
    const q = res.proposedQuestions.find((x) => x.id === 'q-timeline');
    expect(q.status).toBe('open');
    expect(q.question).toBe('Which exact day next month should we launch?');
    expect(res.diff.questionChanges[0].action).toBe('narrowed');
  });

  it('handles a full answer: verifies quote source and resolves the question', async () => {
    const generateFn = vi.fn().mockResolvedValue(
      JSON.stringify({
        pointUpdates: [
          {
            targetItemId: 'item-budget',
            status: 'Confirmed',
            value: '$3,000 fixed',
            summary: 'Budget explicitly confirmed by client.',
            quote: 'our budget is $3,000 fixed',
            sourceMessageId: 'update-1',
          },
        ],
        newPoints: [],
        questionUpdates: [
          {
            questionId: 'q-budget',
            status: 'resolved',
            narrowedQuestion: null,
            narrowedChoices: null,
            answerQuote: 'our budget is $3,000 fixed',
            sourceMessageId: 'update-1',
          },
        ],
        newQuestions: [],
        contradictions: [],
      })
    );

    const res = await evaluateBriefUpdate(
      {
        originalText: BASE_ORIGINAL,
        previousUpdates: [],
        items: BASE_ITEMS,
        questions: BASE_QUESTIONS,
        replyText: 'Our budget is $3,000 fixed.',
      },
      { generateFn }
    );

    const budget = res.proposedItems.find((i) => i.id === 'item-budget');
    expect(budget.status).toBe('Confirmed');
    expect(budget.sourceMessageId).toBe('update-1');
    const q = res.proposedQuestions.find((x) => x.id === 'q-budget');
    expect(q.status).toBe('resolved');
    expect(q.answerQuote).toBe('our budget is $3,000 fixed');
  });

  it('adds a new feature with server-assigned IDs and follow-up question', async () => {
    const generateFn = vi.fn().mockResolvedValue(
      JSON.stringify({
        pointUpdates: [],
        newPoints: [
          {
            category: 'Payments',
            status: 'Confirmed',
            value: 'Online payments',
            summary: 'Client requested online payment support.',
            quote: 'Please add online payments',
            sourceMessageId: 'update-1',
          },
        ],
        questionUpdates: [],
        newQuestions: [
          {
            targetItemId: null,
            category: 'Payments',
            question: 'Which payment methods should we integrate?',
            priority: 1,
            choices: ['UPI', 'Credit/Debit Cards', 'Stripe', 'Razorpay'],
          },
        ],
        contradictions: [],
      })
    );

    const res = await evaluateBriefUpdate(
      {
        originalText: BASE_ORIGINAL,
        previousUpdates: [],
        items: BASE_ITEMS,
        questions: BASE_QUESTIONS,
        replyText: 'Please add online payments to the bakery website.',
      },
      { generateFn }
    );

    const paymentItem = res.proposedItems.find((i) => i.category === 'Payments');
    expect(paymentItem).toBeDefined();
    expect(paymentItem.id).toMatch(/^item-payments-\d+$/);
    expect(paymentItem.sourceMessageId).toBe('update-1');

    const paymentQuestion = res.proposedQuestions.find((q) => q.category === 'Payments');
    expect(paymentQuestion).toBeDefined();
    expect(paymentQuestion.id).toMatch(/^q-payments-\d+$/);
    expect(paymentQuestion.targetItemId).toBe(paymentItem.id);
    // Highest priority open question sorted to the front
    expect(res.proposedQuestions[0].priority).toBe(1);
  });

  it('flags a contradiction without silently overwriting the earlier Confirmed point', async () => {
    const generateFn = vi.fn().mockResolvedValue(
      JSON.stringify({
        pointUpdates: [
          {
            targetItemId: 'item-goal',
            status: 'Confirmed',
            value: 'Mobile app instead of website',
            summary: 'Should NOT silently overwrite',
            quote: 'actually make it a mobile app only',
            sourceMessageId: 'update-1',
          },
        ],
        newPoints: [],
        questionUpdates: [],
        newQuestions: [],
        contradictions: [
          {
            targetItemId: 'item-goal',
            title: 'Website vs. Mobile App Only',
            detail: 'Original request asked for a bakery website; new reply asks for a mobile app only.',
            existingQuote: 'website for my bakery',
            newQuote: 'actually make it a mobile app only',
            newValue: 'Mobile app only',
          },
        ],
      })
    );

    const res = await evaluateBriefUpdate(
      {
        originalText: BASE_ORIGINAL,
        previousUpdates: [],
        items: BASE_ITEMS,
        questions: BASE_QUESTIONS,
        replyText: 'Actually make it a mobile app only.',
      },
      { generateFn }
    );

    // Original Confirmed item is untouched
    const goal = res.proposedItems.find((i) => i.id === 'item-goal');
    expect(goal.value).toBe('Bakery website');
    expect(res.diff.newContradictions.length).toBe(1);
    expect(res.diff.newContradictions[0].existingQuote).toBe('website for my bakery');
    expect(res.diff.newContradictions[0].newQuote).toBe('actually make it a mobile app only');
  });

  it('keeps state unchanged on an irrelevant reply', async () => {
    const generateFn = vi.fn().mockResolvedValue(
      JSON.stringify({
        pointUpdates: [],
        newPoints: [],
        questionUpdates: [],
        newQuestions: [],
        contradictions: [],
      })
    );

    const res = await evaluateBriefUpdate(
      {
        originalText: BASE_ORIGINAL,
        previousUpdates: [],
        items: BASE_ITEMS,
        questions: BASE_QUESTIONS,
        replyText: 'Thanks! Hope you have a great weekend.',
      },
      { generateFn }
    );

    expect(res.diff.hasChanges).toBe(false);
    expect(res.proposedItems).toEqual(BASE_ITEMS);
  });

  it('deduplicates repeated replies and reworded questions', async () => {
    expect(
      isDuplicateQuestion('What is the target launch date for delivery?', BASE_QUESTIONS)
    ).toBe(true);

    const generateFn = vi.fn().mockResolvedValue(
      JSON.stringify({
        pointUpdates: [],
        newPoints: [
          {
            category: 'Project Goal',
            status: 'Confirmed',
            value: 'Bakery website',
            summary: 'Duplicate point',
            quote: 'website for my bakery',
            sourceMessageId: 'original',
          },
        ],
        questionUpdates: [],
        newQuestions: [
          {
            targetItemId: 'item-budget',
            category: 'Budget Range',
            question: 'What is your approved budget range?',
            priority: 2,
            choices: ['Under $1,500', '$1,500–$5,000'],
          },
        ],
        contradictions: [],
      })
    );

    const res = await evaluateBriefUpdate(
      {
        originalText: BASE_ORIGINAL,
        previousUpdates: [],
        items: BASE_ITEMS,
        questions: BASE_QUESTIONS,
        replyText: 'Same message: build a website for my bakery.',
      },
      { generateFn }
    );

    expect(res.proposedItems.length).toBe(BASE_ITEMS.length);
    expect(res.proposedQuestions.length).toBe(BASE_QUESTIONS.length);
    expect(res.diff.hasChanges).toBe(false);
  });

  it('rejects fake/hallucinated quotes so items cannot become Confirmed', async () => {
    const generateFn = vi.fn().mockResolvedValue(
      JSON.stringify({
        pointUpdates: [
          {
            targetItemId: 'item-budget',
            status: 'Confirmed',
            value: '$10,000',
            summary: 'Fake quote from model',
            quote: 'our budget is ten thousand dollars',
            sourceMessageId: 'update-1',
          },
        ],
        newPoints: [],
        questionUpdates: [],
        newQuestions: [],
        contradictions: [],
      })
    );

    const res = await evaluateBriefUpdate(
      {
        originalText: BASE_ORIGINAL,
        previousUpdates: [],
        items: BASE_ITEMS,
        questions: BASE_QUESTIONS,
        replyText: 'We will discuss money later.',
      },
      { generateFn }
    );

    const budget = res.proposedItems.find((i) => i.id === 'item-budget');
    expect(budget.status).toBe('Unclear');
    expect(budget.quote).toBeNull();
    expect(budget.sourceMessageId).toBeNull();
  });

  it('retries once on invalid JSON and throws INVALID_AI_OUTPUT if both fail', async () => {
    // Case A: First invalid, second valid → succeeds
    const retrySucceeds = vi
      .fn()
      .mockResolvedValueOnce('not valid json {')
      .mockResolvedValueOnce(
        JSON.stringify({
          pointUpdates: [],
          newPoints: [],
          questionUpdates: [],
          newQuestions: [],
          contradictions: [],
        })
      );

    const ok = await evaluateBriefUpdate(
      {
        originalText: BASE_ORIGINAL,
        previousUpdates: [],
        items: BASE_ITEMS,
        questions: BASE_QUESTIONS,
        replyText: 'Checking retry logic.',
      },
      { generateFn: retrySucceeds }
    );
    expect(retrySucceeds).toHaveBeenCalledTimes(2);
    expect(ok.mode).toBe('gemini');

    // Case B: Both invalid → throws INVALID_AI_OUTPUT
    const retryFails = vi.fn().mockResolvedValue('{"bad": true');
    await expect(
      evaluateBriefUpdate(
        {
          originalText: BASE_ORIGINAL,
          previousUpdates: [],
          items: BASE_ITEMS,
          questions: BASE_QUESTIONS,
          replyText: 'Checking failure logic.',
        },
        { generateFn: retryFails }
      )
    ).rejects.toMatchObject({ code: 'INVALID_AI_OUTPUT' });
    expect(retryFails).toHaveBeenCalledTimes(2);
  });

  it('protects manual user edits from being overwritten by updates', async () => {
    const manualItems = BASE_ITEMS.map((item) =>
      item.id === 'item-budget'
        ? {
            ...item,
            status: 'Confirmed',
            value: '$5,000 manual',
            quote: 'Approved manually',
            sourceMessageId: 'manual',
            manualEdit: true,
          }
        : item
    );

    const generateFn = vi.fn().mockResolvedValue(
      JSON.stringify({
        pointUpdates: [
          {
            targetItemId: 'item-budget',
            status: 'Confirmed',
            value: '$1,000 from AI',
            summary: 'AI trying to overwrite manual edit',
            quote: 'budget is $1,000',
            sourceMessageId: 'update-1',
          },
        ],
        newPoints: [],
        questionUpdates: [],
        newQuestions: [],
        contradictions: [],
      })
    );

    const res = await evaluateBriefUpdate(
      {
        originalText: BASE_ORIGINAL,
        previousUpdates: [],
        items: manualItems,
        questions: BASE_QUESTIONS,
        replyText: 'Actually budget is $1,000.',
      },
      { generateFn }
    );

    const budget = res.proposedItems.find((i) => i.id === 'item-budget');
    expect(budget.value).toBe('$5,000 manual');
    expect(budget.manualEdit).toBe(true);
  });

  it('adds new questions for "add online ordering" and adds none on repeated update', async () => {
    const generateFn = vi.fn().mockResolvedValue(
      JSON.stringify({
        pointUpdates: [],
        newPoints: [
          {
            category: 'Online Ordering',
            status: 'Confirmed',
            value: 'Online ordering',
            summary: 'Client asked to add online ordering.',
            quote: 'add online ordering',
            sourceMessageId: 'update-1',
          },
        ],
        questionUpdates: [],
        newQuestions: [
          {
            targetItemId: null,
            category: 'Online Ordering',
            question: 'Which payment methods should online ordering support?',
            priority: 1,
            choices: ['UPI', 'Cards', 'Cash on delivery'],
          },
          {
            targetItemId: null,
            category: 'Online Ordering',
            question: 'Will you offer delivery, pickup, or both?',
            priority: 2,
            choices: ['Delivery only', 'Pickup only', 'Both'],
          },
        ],
        contradictions: [],
      })
    );

    const first = await evaluateBriefUpdate(
      {
        originalText: BASE_ORIGINAL,
        previousUpdates: [],
        items: BASE_ITEMS,
        questions: BASE_QUESTIONS,
        replyText: 'Please add online ordering.',
      },
      { generateFn }
    );

    expect(first.newQuestions.length).toBeGreaterThanOrEqual(1);
    expect(first.newQuestions.every((q) => q.isNew === true)).toBe(true);

    // Repeat the same update against the merged state — must add 0 new questions
    const second = await evaluateBriefUpdate(
      {
        originalText: BASE_ORIGINAL,
        previousUpdates: [first.newMessage],
        items: first.proposedItems,
        questions: first.proposedQuestions,
        replyText: 'Please add online ordering.',
      },
      { generateFn }
    );

    expect(second.newQuestions.length).toBe(0);
    expect(second.proposedQuestions.length).toBe(first.proposedQuestions.length);
  });
});
