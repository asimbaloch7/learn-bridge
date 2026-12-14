import { concepts } from './content';
import type { Attempt, Concept, Language, Phase } from './types';

export function searchConcepts(query: string, language: Language): Concept[] {
  const terms = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  return concepts.filter(concept => {
    const searchable = [concept.id, concept.title[language], concept.title.en, concept.title.ur].join(' ').toLocaleLowerCase();
    return terms.every(term => searchable.includes(term));
  });
}

export function summarizeAttempts(attempts: readonly Attempt[], phases: readonly Phase[]) {
  let correct = 0;
  let total = 0;
  let sessions = 0;
  for (const attempt of attempts) {
    if (!phases.includes(attempt.phase)) continue;
    sessions++;
    for (const result of attempt.evaluations) {
      correct += result.correct;
      total += result.total;
    }
  }
  return { sessions, correct, total, accuracy: total ? Math.round(correct * 100 / total) : null };
}

export type SequenceKind = 'stack' | 'queue';
export type SequenceState = { items: readonly number[]; next: number; removed: number | null };
export const capacity = 6;
export const initialSequence = (): SequenceState => ({ items: [10, 20, 30], next: 40, removed: null });

export function sequenceStep(state: SequenceState, kind: SequenceKind, action: 'add' | 'remove' | 'reset'): SequenceState {
  if (action === 'reset') return initialSequence();
  if (action === 'add') {
    if (state.items.length >= capacity) return state;
    return { items: [...state.items, state.next], next: state.next + 10, removed: null };
  }
  if (!state.items.length) return state;
  const index = kind === 'stack' ? state.items.length - 1 : 0;
  return { ...state, items: state.items.filter((_, i) => i !== index), removed: state.items[index] ?? null };
}

export type TraceStep = { frames: number[]; phase: 'call' | 'return'; n: number; value: number | null };
export function factorialTrace(n: number): TraceStep[] {
  if (!Number.isInteger(n) || n < 0 || n > 6) throw new Error('Choose an integer from 0 to 6');
  const steps: TraceStep[] = [];
  const frames: number[] = [];
  for (let i = n; i >= 0; i--) {
    frames.push(i);
    steps.push({ frames: [...frames], phase: 'call', n: i, value: null });
  }
  let value = 1;
  for (let i = 0; i <= n; i++) {
    if (i > 0) value *= i;
    frames.pop();
    steps.push({ frames: [...frames], phase: 'return', n: i, value });
  }
  return steps;
}
