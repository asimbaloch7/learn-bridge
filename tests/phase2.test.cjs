const { test } = require('node:test');
const assert = require('node:assert/strict');
const { concepts, questions } = require('../.test-build/domain/content');
const { questionsFor, evaluate, prerequisiteOrder, nextConcept } = require('../.test-build/domain/engine');
const { searchConcepts, summarizeAttempts, initialSequence, sequenceStep, factorialTrace, capacity } = require('../.test-build/domain/learningTools');

test('new topics have complete independent banks and stable prerequisite ordering', () => {
  for (const id of ['stacks','queues','recursion']) {
    assert.ok(concepts.some(c => c.id === id));
    for (const phase of ['diagnostic','practice','review']) {
      const bank = questions.filter(q => q.conceptId === id && q.phase === phase);
      assert.equal(bank.length, 2);
      assert.ok(bank.every(q => q.prompt.en && q.prompt.ur && q.explanation.en && q.explanation.ur));
    }
  }
  assert.deepEqual(prerequisiteOrder('recursion'), ['values','functions','stacks','recursion']);
  const responses = questionsFor('recursion','diagnostic').map(q => ({
    questionId:q.id, answer:q.conceptId === 'stacks' ? (q.answer+1)%q.choices.length : q.answer,
    reason:q.reasonAnswer, confidence:'sure',
  }));
  assert.equal(nextConcept('recursion', evaluate('recursion','diagnostic',responses)), 'stacks');
});

test('search handles whitespace, case, both languages and no matches', () => {
  assert.deepEqual(searchConcepts(' STACKS ', 'en').map(c => c.id), ['stacks']);
  assert.deepEqual(searchConcepts('  FIFO  ', 'ur').map(c => c.id), ['queues']);
  assert.deepEqual(searchConcepts('کیوز', 'en').map(c => c.id), ['queues']);
  assert.equal(searchConcepts('', 'en').length, concepts.length);
  assert.deepEqual(searchConcepts('not-a-topic', 'en'), []);
});

test('history analytics separates phases and weights by question count', () => {
  const attempt = (phase, correct, total) => ({ phase, evaluations: [{ correct, total }] });
  const attempts = [attempt('diagnostic',2,2),attempt('practice',1,2),attempt('review',3,4)];
  assert.deepEqual(summarizeAttempts(attempts,['practice','review']), {sessions:2,correct:4,total:6,accuracy:67});
  assert.deepEqual(summarizeAttempts([],['review']), {sessions:0,correct:0,total:0,accuracy:null});
});

test('stack and queue remove opposite ends without mutating input', () => {
  const state = initialSequence();
  assert.deepEqual(sequenceStep(state,'stack','remove').items,[10,20]);
  assert.equal(sequenceStep(state,'stack','remove').removed,30);
  assert.deepEqual(sequenceStep(state,'queue','remove').items,[20,30]);
  assert.equal(sequenceStep(state,'queue','remove').removed,10);
  assert.deepEqual(state.items,[10,20,30]);
});

test('sequence operations enforce capacity, empty removal and reset', () => {
  let state = initialSequence();
  for(let i=0;i<10;i++) state=sequenceStep(state,'queue','add');
  assert.equal(state.items.length,capacity);
  const full=state;
  assert.equal(sequenceStep(full,'queue','add'),full);
  for(let i=0;i<10;i++) state=sequenceStep(state,'queue','remove');
  assert.equal(state.items.length,0);
  assert.equal(sequenceStep(state,'queue','remove'),state);
  assert.deepEqual(sequenceStep(state,'queue','reset'),initialSequence());
});

test('factorial call and return trace handles zero, unwinding and input bounds', () => {
  const steps=factorialTrace(3);
  assert.deepEqual(steps.map(s=>s.n),[3,2,1,0,0,1,2,3]);
  assert.deepEqual(steps[3].frames,[3,2,1,0]);
  assert.deepEqual(steps.at(-1),{frames:[],phase:'return',n:3,value:6});
  assert.equal(factorialTrace(0).at(-1).value,1);
  assert.equal(factorialTrace(6).at(-1).value,720);
  assert.throws(()=>factorialTrace(-1));
  assert.throws(()=>factorialTrace(7));
  assert.throws(()=>factorialTrace(2.5));
});
