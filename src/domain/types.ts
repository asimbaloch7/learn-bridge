export type Language = 'en' | 'ur';
export type Localized = Readonly<Record<Language, string>>;
export type Phase = 'diagnostic' | 'practice' | 'review';
export type Confidence = 'guess' | 'unsure' | 'sure';
export interface Concept {
  id: string;
  title: Localized;
  prerequisites: readonly string[];
  lesson: Localized;
  code: string;
  source: string;
}
export interface Question {
  id: string;
  conceptId: string;
  phase: Phase;
  prompt: Localized;
  code: string;
  choices: readonly Localized[];
  answer: number;
  reasons?: readonly Localized[];
  reasonAnswer?: number;
  explanation: Localized;
}
export interface Response {
  questionId: string;
  answer: number;
  reason: number | null;
  confidence: Confidence | null;
}
export interface Evidence {
  conceptId: string;
  status: 'needs-practice' | 'demonstrated';
  reviewLevel: number;
  dueAt: number | null;
}
export interface Evaluation {
  conceptId: string;
  correct: number;
  total: number;
  confidentErrors: number;
  phase: Phase;
}
export interface Profile { name: string; language: Language }
export interface Attempt {
  id: number;
  phase: Phase;
  targetId: string;
  createdAt: number;
  evaluations: Evaluation[];
  responses: Response[];
}
