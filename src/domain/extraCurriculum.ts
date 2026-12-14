import type { Concept, Localized, Phase, Question } from './types';

const tr = (en: string, ur: string): Localized => ({ en, ur });
const source = 'https://opendsa-server.cs.vt.edu/OpenDSA/StandaloneModules/20260527004920/html/index.html';

export const extraConcepts: readonly Concept[] = [
  {
    id: 'stacks', title: tr('Stacks (LIFO)', 'اسٹیکس (LIFO)'),
    prerequisites: ['values'],
    lesson: tr('A stack removes the most recently added item first (LIFO). Push adds an item to the top; pop removes the top; top reads it without removing it. Check that the stack is not empty before calling pop or top in C++.', 'اسٹیک میں آخری شامل کیا گیا عنصر پہلے نکلتا ہے (LIFO)۔ push اوپر عنصر شامل کرتا ہے، pop اسے ہٹاتا ہے، اور top بغیر ہٹائے اسے پڑھتا ہے۔ C++ میں pop یا top سے پہلے چیک کریں کہ اسٹیک خالی نہ ہو۔'),
    code: 'std::stack<int> s;\ns.push(10);\ns.push(20);\ns.pop();\n// s.top() == 10', source,
  },
  {
    id: 'queues', title: tr('Queues (FIFO)', 'کیوز (FIFO)'),
    prerequisites: ['values'],
    lesson: tr('A queue serves the earliest added item first (FIFO). Enqueue adds at the back, dequeue removes from the front, and front reads the next item without removing it. In std::queue, these operations are push, pop and front. Check for an empty queue first.', 'کیو میں پہلے شامل کیا گیا عنصر پہلے نکلتا ہے (FIFO)۔ enqueue آخر میں عنصر شامل کرتا ہے، dequeue شروع سے ہٹاتا ہے، اور front اگلا عنصر بغیر ہٹائے پڑھتا ہے۔ std::queue میں یہ push، pop اور front ہیں۔ پہلے خالی کیو چیک کریں۔'),
    code: 'std::queue<int> q;\nq.push(10);\nq.push(20);\nq.pop();\n// q.front() == 20', source,
  },
  {
    id: 'recursion', title: tr('Recursion and the call stack', 'ریکَرشَن اور کال اسٹیک'),
    prerequisites: ['functions', 'stacks'],
    lesson: tr('A recursive function calls itself on a smaller problem. A base case returns without another recursive call. Each active call keeps its own state; returns unwind in reverse call order. Trace factorial from n down to zero and back up.', 'ریکَرسیو فنکشن چھوٹے مسئلے کے لیے خود کو کال کرتا ہے۔ بیس کیس مزید کال کے بغیر واپس ہوتا ہے۔ ہر فعال کال کی اپنی حالت ہوتی ہے اور واپسی الٹی ترتیب میں ہوتی ہے۔ factorial کو n سے صفر تک اور پھر واپس ٹریس کریں۔'),
    code: 'int fact(int n) { // n >= 0\n  if (n == 0) return 1;\n  return n * fact(n - 1);\n}\n// fact(3) == 6', source,
  },
];

const stack = tr('The last item pushed is removed first.', 'آخری push کیا گیا عنصر پہلے ہٹتا ہے۔');
const queue = tr('The first item enqueued is removed first.', 'پہلے شامل کیا گیا عنصر پہلے ہٹتا ہے۔');
const base = tr('The base case returns without a recursive call.', 'بیس کیس مزید ریکَرسیو کال کے بغیر واپس ہوتا ہے۔');
const unwind = tr('Each call returns to its caller, so the remaining operations happen in reverse call order.', 'ہر کال اپنے کالر کو واپس ہوتی ہے، اس لیے باقی آپریشنز کال کی الٹی ترتیب میں ہوتے ہیں۔');
const unknown = tr('I am not sure', 'مجھے یقین نہیں');
const nums = (...values: number[]) => values.map(n => tr(String(n), String(n)));

function item(conceptId: string, suffix: string, phase: Phase, code: string, prompt: Localized, choices: Localized[], answer: number, explanation: Localized, wrongReason?: Localized): Question {
  const diagnostic = phase === 'diagnostic';
  const reasonAnswer = answer % 2;
  return {
    id: conceptId + '-v2-' + suffix, conceptId, phase, code, prompt, choices, answer, explanation,
    ...(diagnostic && wrongReason ? {
      reasons: reasonAnswer === 0 ? [explanation, wrongReason, unknown] : [wrongReason, explanation, unknown],
      reasonAnswer,
    } : {}),
  };
}
const top = tr('What is the top value?', 'اوپر کی ویلیو کیا ہے؟');
const front = tr('What is the front value?', 'سامنے کی ویلیو کیا ہے؟');
const size = tr('How many items remain?', 'کتنے عناصر باقی ہیں؟');
const count = tr('What value is returned?', 'کون سی ویلیو واپس ہوگی؟');
export const extraQuestions: readonly Question[] = [
  item('stacks','d1','diagnostic','s.push(4); s.push(9);',top,nums(4,9,13),1,stack,queue),
  item('stacks','d2','diagnostic','s.push(3); s.push(7); s.pop();',top,nums(3,7,10),0,stack,queue),
  item('stacks','p1','practice','s.push(2); s.push(5); s.push(8);\ns.pop(); s.push(6);',top,nums(2,5,6),2,stack),
  item('stacks','p2','practice','s.push(1); s.push(4); s.pop();\ns.push(7); s.pop();',size,nums(0,1,2),1,tr('Three pushes minus two pops leaves one item.', 'تین push میں سے دو pop کے بعد ایک عنصر باقی ہے۔')),
  item('stacks','r1','review','s.push(10); s.push(20); s.push(30);\ns.pop();',top,nums(20,10,30),0,stack),
  item('stacks','r2','review','s.push(12); s.push(15);\ns.top(); s.top();',size,nums(0,1,2),2,tr('Reading top does not remove any item.', 'top پڑھنے سے کوئی عنصر نہیں ہٹتا۔')),
  item('queues','d1','diagnostic','q.push(2); q.push(6);',front,nums(6,2,8),1,queue,stack),
  item('queues','d2','diagnostic','q.push(4); q.push(9); q.pop();',front,nums(9,4,13),0,queue,stack),
  item('queues','p1','practice','q.push(3); q.push(8); q.pop();\nq.push(5);',front,nums(5,3,8),2,queue),
  item('queues','p2','practice','q.push(1); q.push(2); q.push(3);\nq.pop(); q.pop();',size,nums(0,1,2),1,tr('Three enqueues minus two dequeues leaves one item.', 'تین enqueue میں سے دو dequeue کے بعد ایک عنصر باقی ہے۔')),
  item('queues','r1','review','q.push(11); q.push(22); q.push(33);\nq.pop();',front,nums(22,33,11),0,queue),
  item('queues','r2','review','q.push(5); q.push(7);\nq.front(); q.front();',size,nums(0,1,2),2,tr('Reading front does not remove any item.', 'front پڑھنے سے کوئی عنصر نہیں ہٹتا۔')),
  item('recursion','d1','diagnostic','int f(int n) {\n  if (n == 0) return 1;\n  return n * f(n-1);\n}\nf(0);',count,nums(0,1,2),1,base,tr('A base case must call the function again.', 'بیس کیس کو فنکشن دوبارہ کال کرنا چاہیے۔')),
  item('recursion','d2','diagnostic','int f(int n) {\n  if (n == 0) return 0;\n  return 1 + f(n-1);\n}\nf(2);',count,nums(2,1,3),0,tr('Two calls add one each, and the base case returns zero.', 'دو کالز ایک ایک شامل کرتی ہیں اور بیس کیس صفر واپس کرتا ہے۔'),tr('Only the first call adds one.', 'صرف پہلی کال ایک شامل کرتی ہے۔')),
  item('recursion','p1','practice','int f(int n) {\n  if (n == 0) return 1;\n  return n * f(n-1);\n}\nf(4);',count,nums(4,10,24),2,tr('4 × 3 × 2 × 1 × 1 = 24.', '4 × 3 × 2 × 1 × 1 = 24۔')),
  item('recursion','p2','practice','void f(int n) {\n  if (n == 0) return;\n  f(n-1);\n  print(n);\n}\nf(3);',tr('What is printed, in order?', 'کس ترتیب سے پرنٹ ہوگا؟'),[tr('3, 2, 1','3، 2، 1'),tr('1, 2, 3','1، 2، 3'),tr('0, 1, 2','0، 1، 2')],1,unwind),
  item('recursion','r1','review','int f(int n) {\n  if (n == 0) return 0;\n  return n + f(n-1);\n}\nf(4);',count,nums(10,4,24),0,tr('4 + 3 + 2 + 1 + 0 = 10.', '4 + 3 + 2 + 1 + 0 = 10۔')),
  item('recursion','r2','review','void f(int n) {\n  if (n == 0) return;\n  print(n);\n  f(n-1);\n}\nf(2);',tr('What is printed, in order?', 'کس ترتیب سے پرنٹ ہوگا؟'),[tr('1, 2','1، 2'),tr('2, 1, 0','2، 1، 0'),tr('2, 1','2، 1')],2,tr('Printing happens before the recursive call; zero is the base case and prints nothing.', 'پرنٹ ریکَرسیو کال سے پہلے ہوتا ہے؛ صفر بیس کیس ہے اور کچھ پرنٹ نہیں کرتا۔')),
];
