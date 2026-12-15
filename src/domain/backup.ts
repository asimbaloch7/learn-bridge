import { evaluate, updateEvidence } from './engine';
import type { Attempt, Evidence, Phase, Profile, Response } from './types';

export const MAX_BACKUP_ATTEMPTS = 1500;
export const MAX_BACKUP_CHARS = 500_000;
export interface LearningBackup {
  schemaVersion: 1;
  profile: Profile;
  attempts: Attempt[];
}
export interface RestoredBackup extends LearningBackup { evidence: Evidence[] }

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid backup object');
  return value as Record<string, unknown>;
}
function isPhase(value: unknown): value is Phase {
  return value === 'diagnostic' || value === 'practice' || value === 'review';
}
function safeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value);
}
function parseResponse(value: unknown): Response {
  const r = object(value);
  if (typeof r.questionId !== 'string' || !safeInteger(r.answer) ||
      (r.reason !== null && !safeInteger(r.reason)) ||
      (r.confidence !== null && r.confidence !== 'guess' && r.confidence !== 'unsure' && r.confidence !== 'sure')) {
    throw new Error('Invalid saved answer');
  }
  return { questionId: r.questionId, answer: r.answer, reason: r.reason, confidence: r.confidence };
}

/** Recompute scores and evidence rather than trusting uploaded calculated values. */
export function validateBackup(value: unknown): RestoredBackup {
  const data = object(value);
  if (data.schemaVersion !== 1 || !Array.isArray(data.attempts) || data.attempts.length > MAX_BACKUP_ATTEMPTS ||
      JSON.stringify(data).length > MAX_BACKUP_CHARS) throw new Error('Unsupported or oversized backup');
  const p = object(data.profile);
  if (typeof p.name !== 'string' || !p.name.trim() || p.name.length > 60 ||
      (p.language !== 'en' && p.language !== 'ur')) throw new Error('Invalid backup profile');
  const profile: Profile = { name: p.name.trim(), language: p.language };
  const records = data.attempts.map(object);
  const ids = new Set<number>();
  const parsed = records.map(row => {
    if (!safeInteger(row.id) || row.id <= 0 || ids.has(row.id) ||
        !isPhase(row.phase) || typeof row.targetId !== 'string' ||
        !safeInteger(row.createdAt) || row.createdAt < 0 || row.createdAt > 8_640_000_000_000_000 ||
        !Array.isArray(row.responses) || row.responses.length > 100) throw new Error('Invalid saved attempt');
    ids.add(row.id);
    const responses = row.responses.map(parseResponse);
    return { id: row.id, phase: row.phase, targetId: row.targetId, createdAt: row.createdAt,
      evaluations: evaluate(row.targetId, row.phase, responses), responses };
  }).sort((a, b) => a.id - b.id);
  const evidence = new Map<string, Evidence>();
  for (const attempt of parsed) {
    if (attempt.phase === 'review') {
      const previous = evidence.get(attempt.targetId);
      if (!previous || previous.status !== 'demonstrated' || previous.dueAt === null || previous.dueAt > attempt.createdAt)
        throw new Error('Invalid review history');
    }
    for (const result of attempt.evaluations) {
      const next = updateEvidence(result, evidence.get(result.conceptId), attempt.createdAt);
      if (next) evidence.set(result.conceptId, next);
    }
  }
  return { schemaVersion: 1, profile, attempts: parsed, evidence: [...evidence.values()] };
}

export function accountDatabaseName(userId: string | null): string {
  if (userId === null) return 'learnbridge.db';
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) throw new Error('Invalid account identifier');
  return 'learnbridge-' + userId.toLowerCase() + '.db';
}
