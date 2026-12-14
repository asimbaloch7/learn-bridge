import { concepts } from './content';
import type { Concept } from './types';

export type LabKind = 'pointer' | 'list' | 'stack' | 'queue' | 'recursion';

const labKinds: Readonly<Partial<Record<string, LabKind>>> = {
  pointers: 'pointer',
  lists: 'list',
  stacks: 'stack',
  queues: 'queue',
  recursion: 'recursion',
};

export function labKindFor(conceptId: string): LabKind | undefined {
  return Object.prototype.hasOwnProperty.call(labKinds, conceptId) ? labKinds[conceptId] : undefined;
}

export function labConcepts(): Concept[] {
  return concepts.filter(concept => labKindFor(concept.id) !== undefined);
}

export function featuredConcepts(): Concept[] {
  const featured = new Set(['stacks', 'queues', 'recursion']);
  return concepts.filter(concept => featured.has(concept.id));
}
