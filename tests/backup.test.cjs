const {test} = require('node:test');
const assert = require('node:assert/strict');
const {validateBackup, accountDatabaseName} = require('../.test-build/domain/backup');
const {questionsFor} = require('../.test-build/domain/engine');
const {LearningStore,migrate} = require('../.test-build/data/store');
const {DatabaseSync} = require('node:sqlite');

const profile={name:'Student',language:'en'};
function attempt(id, phase, createdAt=0) {
  return {id,phase,targetId:'pointers',createdAt,evaluations:[],
    responses:questionsFor('pointers',phase).map(q=>({questionId:q.id,answer:q.answer,reason:phase==='diagnostic'?q.reasonAnswer:null,confidence:phase==='diagnostic'?'sure':null}))};
}
const payload=(attempts=[])=>({schemaVersion:1,profile,attempts});

test('backup recomputes evidence and scores from responses and restores review schedule',()=>{
  const a=attempt(1,'practice'), b=attempt(2,'review',86400000);
  const result=validateBackup(payload([b,a]));
  assert.deepEqual(result.attempts.map(a=>a.id),[1,2]);
  assert.equal(result.attempts[0].evaluations[0].correct,2);
  assert.equal(result.evidence[0].dueAt,4*86400000);
});
test('backup rejects duplicate ids, invalid responses, future schema, invalid profile and early review',()=>{
  const a=attempt(1,'practice');
  assert.throws(()=>validateBackup(payload([a,a])));
  assert.throws(()=>validateBackup(payload([{...a,responses:[]}])));
  assert.throws(()=>validateBackup({...payload(),schemaVersion:2}));
  assert.throws(()=>validateBackup({...payload(),profile:{name:'',language:'en'}}));
  assert.throws(()=>validateBackup(payload([a,attempt(2,'review',1)])));
});
test('guest and account databases are isolated and paths cannot be injected',()=>{
  assert.equal(accountDatabaseName(null),'learnbridge.db');
  assert.notEqual(accountDatabaseName('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),accountDatabaseName('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'));
  assert.throws(()=>accountDatabaseName('../learnbridge'));
});
function adapter(raw) {
  const conn={execAsync:async s=>raw.exec(s),runAsync:async(s,...p)=>{const r=raw.prepare(s).run(...p);return {lastInsertRowId:Number(r.lastInsertRowId),changes:Number(r.changes)};},getFirstAsync:async(s,...p)=>raw.prepare(s).get(...p)??null,getAllAsync:async(s,...p)=>raw.prepare(s).all(...p)};
  return {...conn,withExclusiveTransactionAsync:async task=>{raw.exec('BEGIN IMMEDIATE');try{await task(conn);raw.exec('COMMIT');}catch(e){raw.exec('ROLLBACK');throw e;}}};
}
test('SQLite backup round trip preserves records, scores and schedule; invalid restore does not delete data',async t=>{
  const a=new DatabaseSync(':memory:'),b=new DatabaseSync(':memory:');t.after(()=>{a.close();b.close();});
  const db1=adapter(a),db2=adapter(b);await migrate(db1);await migrate(db2);
  const first=new LearningStore(db1),second=new LearningStore(db2);
  await first.saveProfile('Student','en');await first.record('pointers','practice',attempt(1,'practice').responses,0);
  await second.restoreBackup(await first.exportBackup());
  assert.deepEqual(await second.profile(),await first.profile());
  assert.deepEqual(await second.evidence(),await first.evidence());
  assert.deepEqual(await second.attempts(),await first.attempts());
  await assert.rejects(second.restoreBackup({schemaVersion:2}));
  assert.equal((await second.attempts()).length,1);
  b.exec("CREATE TRIGGER fail_restore BEFORE INSERT ON evidence BEGIN SELECT RAISE(ABORT,'fail'); END;");
  await assert.rejects(second.restoreBackup(await first.exportBackup()));
  assert.equal((await second.attempts()).length,1);
});
