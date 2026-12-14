import type { Concept, Localized, Phase, Question } from './types';
import { extraConcepts, extraQuestions } from './extraCurriculum';
export const tr = (en: string, ur: string): Localized => ({ en, ur });
const cpp = 'https://en.cppreference.com/w/cpp/language/';
export const concepts: readonly Concept[] = [
  { id: 'values', title: tr('Values and variables','ویلیوز اور متغیرات'), prerequisites: [], lesson: tr('An int assignment copies a value. Changing the copy does not change the original variable. Trace both values after each statement.','int کی اسائنمنٹ ویلیو کی نقل بناتی ہے۔ نقل بدلنے سے اصل متغیر نہیں بدلتا۔ ہر سطر کے بعد دونوں ویلیوز دیکھیں۔'), code: 'int a = 5;\nint b = a;\nb = 9;\n// a = 5, b = 9', source: cpp+'operator_assignment' },
  { id: 'functions', title: tr('Functions and loops','فنکشنز اور لوپس'), prerequisites: ['values'], lesson: tr('A value parameter is a copy. A loop checks its condition before each iteration. Trace the parameter and loop counter independently.','ویلیو پیرامیٹر ایک نقل ہے۔ لوپ ہر تکرار سے پہلے شرط چیک کرتا ہے۔ پیرامیٹر اور کاؤنٹر کی الگ الگ ویلیوز دیکھیں۔'), code: 'int sum = 0;\nfor (int i = 0; i < 3; ++i)\n  sum += i;\n// sum = 3', source: cpp+'for' },
  { id: 'pointers', title: tr('Memory and pointers','میموری اور پوائنٹرز'), prerequisites: ['values'], lesson: tr('A pointer stores an address. &x obtains the address of x; *p accesses the object at the address in p. Assigning through *p changes that object, not the pointer address.','پوائنٹر ایک ایڈریس رکھتا ہے۔ &x سے x کا ایڈریس ملتا ہے اور *p اس ایڈریس پر موجود آبجیکٹ تک رسائی دیتا ہے۔ *p کو ویلیو دینے سے اصل آبجیکٹ بدلتا ہے، ایڈریس نہیں۔'), code: 'int x = 10;\nint* p = &x;\n*p = 20;\n// x = 20', source: cpp+'pointer' },
  { id: 'arrays', title: tr('Arrays and indexing','ایریز اور انڈیکسنگ'), prerequisites: ['values','functions'], lesson: tr('An array of n elements has valid indices from 0 through n-1. A loop with i < n visits all n elements. An out-of-bounds access is undefined behavior in C++.','n عناصر والی ایرے کے درست انڈیکس 0 سے n-1 تک ہیں۔ i < n والا لوپ تمام عناصر دیکھتا ہے۔ C++ میں حد سے باہر رسائی غیر متعین رویہ ہے۔'), code: 'int a[3] = {2,4,6};\nfor (int i=0; i<3; ++i)\n  a[i] += 1;\n// {3,5,7}', source: cpp+'array' },
  { id: 'lists', title: tr('Linked lists','لنکڈ لسٹس'), prerequisites: ['pointers','functions'], lesson: tr('A singly linked list contains data nodes and next pointers. Start at head, visit the current node, then follow next. nullptr marks the end and is not a data node.','سنگلی لنکڈ لسٹ میں ڈیٹا نوڈ اور next پوائنٹر ہوتا ہے۔ head سے شروع کریں، موجودہ نوڈ دیکھیں، پھر next پر جائیں۔ nullptr اختتام ہے، ڈیٹا نوڈ نہیں۔'), code: 'struct Node { int data; Node* next; };\nfor (Node* p = head; p != nullptr; p = p->next)\n  visit(p->data);', source: 'https://opendsa.org/' },
  ...extraConcepts,
];
const number = (n: number) => tr(String(n), String(n));
const unknown = tr('I am not sure','مجھے یقین نہیں');
const qs: Question[] = [];
function add(id: string, conceptId: string, phase: Phase, code: string, prompt: Localized, choices: readonly Localized[], answer: number, explanation: Localized, reasons?: readonly Localized[], reasonAnswer?: number) {
  qs.push({id, conceptId, phase, code, prompt, choices, answer, explanation, ...(reasons ? {reasons, reasonAnswer} : {})});
}
// Distinct authored examples for diagnosis, independent practice, and delayed review.
const valuePrompt = tr('What is the value of a?','a کی ویلیو کیا ہے؟');
const copy = tr('Assigning an int copies its value.','int اسائنمنٹ سے ویلیو کی نقل بنتی ہے۔');
const alias = tr('Both names refer to the same int.','دونوں نام ایک ہی int کی طرف اشارہ کرتے ہیں۔');
const pointerReason = tr('Writing through the pointer changes the original object.','پوائنٹر کے ذریعے لکھنے سے اصل آبجیکٹ بدلتا ہے۔');
const pointerCopy = tr('The pointer keeps a separate copy of the value.','پوائنٹر ویلیو کی الگ نقل رکھتا ہے۔');
const loopReason = tr('The condition is checked before each iteration.','ہر تکرار سے پہلے شرط چیک ہوتی ہے۔');
const loopWrong = tr('The loop also runs when the condition is false.','شرط غلط ہونے پر بھی لوپ چلتا ہے۔');
const indexReason = tr('Index 0 is the first element.','انڈیکس 0 پہلا عنصر ہے۔');
const indexWrong = tr('Index 1 is the first element.','انڈیکس 1 پہلا عنصر ہے۔');
const nextReason = tr('Follow next until nullptr; nullptr is not a data node.','next کو nullptr تک فالو کریں؛ nullptr ڈیٹا نوڈ نہیں ہے۔');
const nextWrong = tr('nullptr is counted as a node.','nullptr کو بھی نوڈ شمار کیا جاتا ہے۔');
const variants: readonly [Phase, number, number, number, number][] = [
  ['diagnostic', 3, 8, 4, 2], ['diagnostic', 6, 9, 3, 3],
  ['practice', 7, 12, 5, 4], ['practice', 2, 10, 6, 2],
  ['review', 11, 15, 7, 6], ['review', 4, 13, 8, 5],
];
variants.forEach(([phase, a, b, count, nodes], i) => {
  const order = i % 2;
  const opts = (correct: number, wrong: number) => order ? [number(wrong),number(correct),number(correct+wrong)] : [number(correct),number(wrong),number(correct+wrong)];
  const diag = phase === 'diagnostic';
  const reasons = (right: Localized, wrong: Localized) => diag ? (order ? [wrong,right,unknown] : [right,wrong,unknown]) : undefined;
  const reasonKey = diag ? order : undefined;
  add(`values-${i}`, 'values', phase, `int a = ${a};\nint b = a;\nb = ${b};`, valuePrompt, opts(a,b), order, copy, reasons(copy,alias), reasonKey);
  add(`functions-${i}`, 'functions', phase, `int visits = 0;\nfor (int i = 0; i < ${count}; ++i)\n  ++visits;`, tr('What is visits after the loop?','لوپ کے بعد visits کی ویلیو کیا ہے؟'), opts(count,count+1), order, loopReason, reasons(loopReason,loopWrong), reasonKey);
  add(`pointers-${i}`, 'pointers', phase, `int a = ${a};\nint* p = &a;\n*p = ${b};`, valuePrompt, opts(b,a), order, pointerReason, reasons(pointerReason,pointerCopy), reasonKey);
  add(`arrays-${i}`, 'arrays', phase, `int a[3] = {${a}, ${b}, ${a+b}};`, tr('What is a[0]?','a[0] کی ویلیو کیا ہے؟'), opts(a,b), order, indexReason, reasons(indexReason,indexWrong), reasonKey);
  add(`lists-${i}`, 'lists', phase, 'head → '+Array.from({length:nodes},(_,j)=>`[${a+j}]`).join(' → ')+' → nullptr', tr('How many data nodes are visited?','کتنے ڈیٹا نوڈ دیکھے جائیں گے؟'), opts(nodes,nodes+1), order, nextReason, reasons(nextReason,nextWrong), reasonKey);
});
export const questions: readonly Question[] = [...qs, ...extraQuestions];
