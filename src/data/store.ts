import { evaluate, updateEvidence } from '../domain/engine';
import { validateBackup, type LearningBackup } from '../domain/backup';
import type { Attempt, Evidence, Language, Phase, Profile, Response } from '../domain/types';
export type Param = string | number | null;
export interface QueryConnection {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, ...params: Param[]): Promise<{lastInsertRowId: number; changes: number}>;
  getFirstAsync<T>(sql: string, ...params: Param[]): Promise<T | null>;
  getAllAsync<T>(sql: string, ...params: Param[]): Promise<T[]>;
}
export interface Database extends QueryConnection {
  withExclusiveTransactionAsync(task: (txn: QueryConnection) => Promise<void>): Promise<void>;
}
export async function migrate(db: Database) {
  await db.execAsync('PRAGMA journal_mode = WAL;');
  await db.withExclusiveTransactionAsync(async txn => {
    const row = await txn.getFirstAsync<{user_version:number}>('PRAGMA user_version');
    const version = row?.user_version ?? 0;
    if (version > 1) throw new Error('Unsupported database version');
    if (version === 0) await txn.execAsync(`
      CREATE TABLE profile (id INTEGER PRIMARY KEY CHECK(id=1), name TEXT NOT NULL CHECK(length(name) BETWEEN 1 AND 60), language TEXT NOT NULL CHECK(language IN ('en','ur')));
      CREATE TABLE attempts (id INTEGER PRIMARY KEY, phase TEXT NOT NULL CHECK(phase IN ('diagnostic','practice','review')), target_id TEXT NOT NULL, created_at INTEGER NOT NULL, evaluations TEXT NOT NULL, responses TEXT NOT NULL);
      CREATE TABLE evidence (concept_id TEXT PRIMARY KEY NOT NULL, status TEXT NOT NULL CHECK(status IN ('needs-practice','demonstrated')), review_level INTEGER NOT NULL CHECK(review_level BETWEEN 0 AND 4), due_at INTEGER, CHECK((status='demonstrated' AND due_at IS NOT NULL) OR (status='needs-practice' AND due_at IS NULL)));
      CREATE INDEX evidence_due ON evidence(due_at);
      PRAGMA user_version = 1;
    `);
  });
}
interface EvidenceRow { concept_id:string; status: Evidence['status']; review_level:number; due_at:number|null }
const fromEvidence = (row: EvidenceRow): Evidence => ({conceptId:row.concept_id,status:row.status,reviewLevel:row.review_level,dueAt:row.due_at});
interface AttemptRow {id:number; phase:Phase; target_id:string; created_at:number; evaluations:string; responses:string}
export class LearningStore {
  constructor(private readonly db: Database) {}
  async profile(): Promise<Profile | null> {
    const row = await this.db.getFirstAsync<Profile>('SELECT name, language FROM profile WHERE id=1');
    return row ? {name:row.name,language:row.language} : null;
  }
  async saveProfile(name: string, language: Language) {
    const normalized=name.trim();
    if (!normalized || normalized.length>60 || !['en','ur'].includes(language)) throw new Error('Invalid profile');
    await this.db.runAsync('INSERT INTO profile(id,name,language) VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name, language=excluded.language',normalized,language);
  }
  async evidence(): Promise<Evidence[]> { return (await this.db.getAllAsync<EvidenceRow>('SELECT * FROM evidence')).map(fromEvidence); }
  async attempts(): Promise<Attempt[]> {
    return (await this.db.getAllAsync<AttemptRow>('SELECT * FROM attempts ORDER BY id DESC')).map(row=>({id:row.id,phase:row.phase,targetId:row.target_id,createdAt:row.created_at,evaluations:JSON.parse(row.evaluations),responses:JSON.parse(row.responses)}));
  }
  async record(target: string, phase: Phase, responses: readonly Response[], now=Date.now()) {
    const results=evaluate(target,phase,responses);
    await this.db.withExclusiveTransactionAsync(async txn=>{
      if(phase==='review') {
        const row=await txn.getFirstAsync<EvidenceRow>('SELECT * FROM evidence WHERE concept_id=?',target);
        if(!row || row.status!=='demonstrated' || row.due_at===null || row.due_at>now) throw new Error('Review is not due');
      }
      await txn.runAsync('INSERT INTO attempts(phase,target_id,created_at,evaluations,responses) VALUES(?,?,?,?,?)',phase,target,now,JSON.stringify(results),JSON.stringify(responses));
      for(const result of results) {
        const previous=await txn.getFirstAsync<EvidenceRow>('SELECT * FROM evidence WHERE concept_id=?',result.conceptId);
        const next=updateEvidence(result,previous?fromEvidence(previous):undefined,now);
        if(next) await txn.runAsync('INSERT INTO evidence(concept_id,status,review_level,due_at) VALUES(?,?,?,?) ON CONFLICT(concept_id) DO UPDATE SET status=excluded.status,review_level=excluded.review_level,due_at=excluded.due_at',next.conceptId,next.status,next.reviewLevel,next.dueAt);
      }
    });
    return results;
  }
  async exportBackup(): Promise<LearningBackup> {
    let backup: LearningBackup | undefined;
    await this.db.withExclusiveTransactionAsync(async txn => {
      const profile = await txn.getFirstAsync<Profile>('SELECT name, language FROM profile WHERE id=1');
      if (!profile) throw new Error('Create your learning profile first');
      const rows = await txn.getAllAsync<AttemptRow>('SELECT * FROM attempts ORDER BY id');
      const checked = validateBackup({ schemaVersion: 1, profile, attempts: rows.map(row => ({
        id: row.id, phase: row.phase, targetId: row.target_id, createdAt: row.created_at,
        responses: JSON.parse(row.responses),
      })) });
      backup = { schemaVersion: 1, profile: checked.profile, attempts: checked.attempts };
    });
    if (!backup) throw new Error('Backup could not be created');
    return backup;
  }

  async restoreBackup(value: unknown): Promise<void> {
    const backup = validateBackup(value);
    await this.db.withExclusiveTransactionAsync(async txn => {
      await txn.execAsync('DELETE FROM attempts; DELETE FROM evidence; DELETE FROM profile;');
      await txn.runAsync('INSERT INTO profile(id,name,language) VALUES(1,?,?)', backup.profile.name, backup.profile.language);
      for (const attempt of backup.attempts) {
        await txn.runAsync('INSERT INTO attempts(id,phase,target_id,created_at,evaluations,responses) VALUES(?,?,?,?,?,?)',
          attempt.id, attempt.phase, attempt.targetId, attempt.createdAt, JSON.stringify(attempt.evaluations), JSON.stringify(attempt.responses));
      }
      for (const item of backup.evidence) {
        await txn.runAsync('INSERT INTO evidence(concept_id,status,review_level,due_at) VALUES(?,?,?,?)',
          item.conceptId,item.status,item.reviewLevel,item.dueAt);
      }
    });
  }

  async reset() { await this.db.withExclusiveTransactionAsync(async txn=>{await txn.execAsync('DELETE FROM attempts; DELETE FROM evidence; DELETE FROM profile;');}); }
}
