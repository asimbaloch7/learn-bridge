import { concepts, questions } from './content';
import type { Concept, Evaluation, Evidence, Phase, Question, Response } from './types';
const DAY = 86_400_000;
export const reviewDays = [1,3,7,14,30] as const;
export function conceptById(id: string): Concept {
  const concept = concepts.find(c => c.id === id);
  if (!concept) throw new Error('Unknown concept');
  return concept;
}
export function prerequisiteOrder(target: string): string[] {
  const result: string[] = [], visiting = new Set<string>(), visited = new Set<string>();
  const visit = (id: string) => {
    if (visiting.has(id)) throw new Error('Prerequisite cycle');
    if (visited.has(id)) return;
    visiting.add(id);
    for (const parent of conceptById(id).prerequisites) visit(parent);
    visiting.delete(id); visited.add(id); result.push(id);
  };
  visit(target); return result;
}
export function questionsFor(target: string, phase: Phase): Question[] {
  const ids = phase === 'diagnostic' ? prerequisiteOrder(target) : [conceptById(target).id];
  return ids.flatMap(id => questions.filter(q => q.conceptId === id && q.phase === phase));
}
export function evaluate(target: string, phase: Phase, responses: readonly Response[]): Evaluation[] {
  const expected = questionsFor(target,phase);
  if (!expected.length || responses.length !== expected.length || new Set(responses.map(r=>r.questionId)).size !== expected.length) throw new Error('Incomplete or duplicate assessment');
  const byId = new Map(responses.map(r=>[r.questionId,r]));
  const results = new Map<string, Evaluation>();
  for (const q of expected) {
    const r = byId.get(q.id);
    if (!r || !Number.isInteger(r.answer) || r.answer<0 || r.answer>=q.choices.length) throw new Error('Invalid answer');
    if (phase==='diagnostic' && (r.reason===null || !Number.isInteger(r.reason) || r.reason<0 || r.reason>=(q.reasons?.length??0) || !['guess','unsure','sure'].includes(r.confidence??''))) throw new Error('Invalid diagnostic evidence');
    if (phase!=='diagnostic' && (r.reason!==null || r.confidence!==null)) throw new Error('Unexpected independent assessment evidence');
    const result = results.get(q.conceptId) ?? {conceptId:q.conceptId,phase,correct:0,total:0,confidentErrors:0};
    const correct = r.answer===q.answer && (phase!=='diagnostic' || r.reason===q.reasonAnswer);
    result.total++; if(correct) result.correct++; else if(r.confidence==='sure') result.confidentErrors++;
    results.set(q.conceptId,result);
  }
  return [...results.values()];
}
export function nextConcept(target: string, results: readonly Evaluation[]): string {
  return prerequisiteOrder(target).find(id=>results.some(r=>r.conceptId===id && r.correct<r.total)) ?? target;
}
export function updateEvidence(result: Evaluation, previous: Evidence | undefined, now: number): Evidence | undefined {
  const pass = result.total>=2 && result.correct===result.total;
  if (result.phase==='diagnostic' && pass) return previous;
  if (!pass) return {conceptId:result.conceptId,status:'needs-practice',reviewLevel:0,dueAt:null};
  const reviewLevel = result.phase==='review' && previous?.status==='demonstrated' ? Math.min(previous.reviewLevel+1,reviewDays.length-1) : 0;
  return {conceptId:result.conceptId,status:'demonstrated',reviewLevel,dueAt:now+(reviewDays[reviewLevel]??1)*DAY};
}
export function dueReviews(evidence: readonly Evidence[], now: number): Evidence[] {
  return evidence.filter(e=>e.status==='demonstrated' && e.dueAt!==null && e.dueAt<=now).sort((a,b)=>(a.dueAt??0)-(b.dueAt??0));
}
