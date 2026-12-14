const { test } = require('node:test');
const assert = require('node:assert/strict');
const { concepts, questions } = require('../.test-build/domain/content');
const { featuredConcepts, labConcepts, labKindFor } = require('../.test-build/domain/labCatalog');
const { questionsFor, evaluate } = require('../.test-build/domain/engine');
const app = require('../app.json');
const pkg = require('../package.json');

test('the three Phase 2 topics are featured and registered in the curriculum', () => {
  assert.deepEqual(featuredConcepts().map(c => c.id), ['stacks','queues','recursion']);
  for (const c of featuredConcepts()) {
    assert.ok(c.title.en && c.title.ur && c.lesson.en && c.lesson.ur);
    assert.ok(labKindFor(c.id));
    for (const phase of ['diagnostic','practice','review']) {
      const bank=questionsFor(c.id,phase);
      assert.ok(bank.length >= 2);
      const results=evaluate(c.id,phase,bank.map(q=>({
        questionId:q.id,answer:q.answer,reason:phase==='diagnostic'?q.reasonAnswer:null,
        confidence:phase==='diagnostic'?'sure':null,
      })));
      assert.ok(results.every(r=>r.correct===r.total));
    }
  }
});

test('every registered lab points to an existing concept and known simulator', () => {
  assert.deepEqual(labConcepts().map(c=>[c.id,labKindFor(c.id)]),[
    ['pointers','pointer'],['lists','list'],['stacks','stack'],['queues','queue'],['recursion','recursion'],
  ]);
  assert.equal(labKindFor('values'),undefined);
  assert.equal(labKindFor('unknown'),undefined);
  assert.equal(labKindFor('toString'),undefined);
  assert.equal(concepts.length,8);
  assert.equal(questions.length,48);
});

test('app and package versions match and phone commands select Expo Go explicitly',()=>{
  assert.equal(app.expo.version,pkg.version);
  assert.match(pkg.scripts['phone:lan'],/--go --lan/);
  assert.match(pkg.scripts['phone:tunnel'],/--go --tunnel/);
  assert.match(pkg.scripts['phone:usb'],/--go --localhost/);
  assert.ok(pkg.devDependencies['@expo/ngrok']);
});
