import { z } from 'zod';

export const MAX_REQUEST_CHARS = 10000;
export const MIN_REQUEST_CHARS = 20;

export const AnalyzeRequestSchema = z.object({
  text: z
    .string({ required_error: 'Request text is required.' })
    .trim()
    .min(MIN_REQUEST_CHARS, `Please paste at least ${MIN_REQUEST_CHARS} characters for accurate quote extraction.`)
    .max(MAX_REQUEST_CHARS, `Request text must be at most ${MAX_REQUEST_CHARS} characters.`),
});

export const BriefItemSchema = z.object({
  id: z.string().min(1),
  category: z.string().min(1),
  status: z.enum(['Confirmed', 'Unclear', 'Missing']),
  summary: z.string().min(1),
  value: z.string().min(1),
  quote: z.string().nullable().default(null),
  linkedTerms: z.array(z.string()).default([]),
  sourceMessageId: z.string().nullable().default(null),
  manualEdit: z.boolean().default(false),
});

export const ContradictionSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  detail: z.string().min(1),
  itemId: z.string().nullable().default(null),
  existingQuote: z.string().nullable().default(null),
  newQuote: z.string().nullable().default(null),
  newValue: z.string().nullable().default(null),
  resolved: z.boolean().default(false),
});

export const QuestionSchema = z.object({
  id: z.string().min(1),
  targetItemId: z.string().min(1),
  category: z.string().min(1),
  question: z.string().min(1),
  choices: z.array(z.string().min(1)).min(2).max(6),
  status: z.enum(['open', 'resolved']).default('open'),
  priority: z.number().int().min(1).max(5).default(3),
  answerQuote: z.string().nullable().default(null),
  sourceMessageId: z.string().nullable().default(null),
});

export const ChecklistItemSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  done: z.boolean().default(false),
});

export const VagueMatchSchema = z.object({
  id: z.string().min(1),
  term: z.string().min(1),
  index: z.number().int().nonnegative(),
  length: z.number().int().positive(),
  reason: z.string().min(1),
  quote: z.string().min(1),
});

export const UpdateMessageSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1).max(MAX_REQUEST_CHARS),
  createdAt: z.string().optional(),
});

export const AIAnalysisOutputSchema = z.object({
  items: z.array(BriefItemSchema).min(1),
  contradictions: z.array(ContradictionSchema).default([]),
  questions: z.array(QuestionSchema).default([]),
  checklist: z.array(ChecklistItemSchema).default([]),
});

export const AIUpdateOutputSchema = z.object({
  pointUpdates: z
    .array(
      z.object({
        targetItemId: z.string().min(1),
        status: z.enum(['Confirmed', 'Unclear', 'Missing']),
        value: z.string().min(1),
        summary: z.string().min(1),
        quote: z.string().nullable().default(null),
        sourceMessageId: z.string().nullable().default(null),
      })
    )
    .default([]),
  newPoints: z
    .array(
      z.object({
        category: z.string().min(1),
        status: z.enum(['Confirmed', 'Unclear', 'Missing']),
        value: z.string().min(1),
        summary: z.string().min(1),
        quote: z.string().nullable().default(null),
        sourceMessageId: z.string().nullable().default(null),
      })
    )
    .default([]),
  questionUpdates: z
    .array(
      z.object({
        questionId: z.string().min(1),
        status: z.enum(['open', 'resolved']),
        narrowedQuestion: z.string().min(1).nullable().default(null),
        narrowedChoices: z.array(z.string().min(1)).min(2).max(6).nullable().default(null),
        answerQuote: z.string().nullable().default(null),
        sourceMessageId: z.string().nullable().default(null),
      })
    )
    .default([]),
  newQuestions: z
    .array(
      z.object({
        targetItemId: z.string().nullable().default(null),
        category: z.string().min(1),
        question: z.string().min(1),
        priority: z.number().int().min(1).max(5).default(3),
        choices: z.array(z.string().min(1)).min(2).max(6),
      })
    )
    .default([]),
  contradictions: z
    .array(
      z.object({
        targetItemId: z.string().nullable().default(null),
        title: z.string().min(1),
        detail: z.string().min(1),
        existingQuote: z.string().nullable().default(null),
        newQuote: z.string().nullable().default(null),
        newValue: z.string().nullable().default(null),
      })
    )
    .default([]),
});

export const ReplyRequestSchema = z.object({
  replyText: z
    .string({ required_error: 'Reply text is required.' })
    .trim()
    .min(5, 'Client reply must be at least 5 characters.')
    .max(MAX_REQUEST_CHARS, `Reply text must be at most ${MAX_REQUEST_CHARS} characters.`),
  originalText: z.string().max(MAX_REQUEST_CHARS).default(''),
  previousUpdates: z.array(UpdateMessageSchema).max(50).default([]),
  items: z.array(BriefItemSchema).min(1),
  questions: z.array(QuestionSchema).default([]),
  contradictions: z.array(ContradictionSchema).default([]),
});

export const SaveBriefSchema = z.object({
  title: z.string().trim().min(1).max(160).default('Untitled Brief'),
  originalText: z.string().min(1).max(MAX_REQUEST_CHARS),
  analysis: z.object({
    originalText: z.string(),
    items: z.array(BriefItemSchema),
    vagueMatches: z.array(VagueMatchSchema).default([]),
    contradictions: z.array(ContradictionSchema).default([]),
    questions: z.array(QuestionSchema).default([]),
    checklist: z.array(ChecklistItemSchema).default([]),
    updates: z.array(UpdateMessageSchema).default([]),
    analyzedAt: z.string().optional(),
  }),
});
