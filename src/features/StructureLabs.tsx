import { useState } from 'react';
import { Text, View } from 'react-native';
import { capacity, factorialTrace, initialSequence, sequenceStep } from '../domain/learningTools';
import type { SequenceKind } from '../domain/learningTools';
import type { Language } from '../domain/types';
import { Button, Card, Options, Progress } from '../ui/components';
import { copy } from '../ui/strings';
import { C, S } from '../ui/theme';

export function SequenceLab({ kind, language }: { kind: SequenceKind; language: Language }) {
  const [state, setState] = useState(initialSequence);
  const t = copy(language);
  const stack = kind === 'stack';
  const step = (action: 'add' | 'remove' | 'reset') => setState(previous => sequenceStep(previous, kind, action));
  const active = stack ? state.items.length - 1 : 0;
  return (
    <Card>
      <Text style={S.eyebrow}>{t('VISUAL LAB', 'بصری مشق')} · {stack ? 'LIFO' : 'FIFO'}</Text>
      <Text style={S.h3}>{stack ? t('Last in, first out', 'آخری اندر، پہلا باہر') : t('First in, first out', 'پہلا اندر، پہلا باہر')}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {state.items.map((value, index) => (
          <Card key={index} style={{ backgroundColor: index === active ? C.soft : C.white, padding: 10 }}>
            <Text style={S.h3}>{value}</Text>
            {index === active && <Text style={S.small}>{stack ? 'TOP' : 'FRONT'}</Text>}
            {!stack && index === state.items.length - 1 && <Text style={S.small}>BACK</Text>}
          </Card>
        ))}
      </View>
      {!state.items.length && <Text style={S.body}>{t('Empty structure', 'خالی ساخت')}</Text>}
      <Text accessibilityLiveRegion="polite" style={S.muted}>{t('Items', 'عناصر')}: {state.items.length} · {t('Next value', 'اگلی ویلیو')}: {state.next}</Text>
      {state.removed !== null && <Text accessibilityLiveRegion="polite" style={S.body}>{t('Removed', 'ہٹایا گیا')}: {state.removed}</Text>}
      <Button label={(stack ? 'Push' : 'Enqueue') + ' ' + state.next} disabled={state.items.length >= capacity} onPress={() => step('add')} />
      <Button label={stack ? 'Pop' : 'Dequeue'} variant="secondary" disabled={!state.items.length} onPress={() => step('remove')} />
      <Button label={t('Reset', 'دوبارہ شروع')} variant="secondary" onPress={() => step('reset')} />
    </Card>
  );
}

export function RecursionLab({ language }: { language: Language }) {
  const t = copy(language);
  const [n, setN] = useState(3);
  const [index, setIndex] = useState(0);
  const steps = factorialTrace(n);
  const current = steps[index];
  if (!current) return null;
  return (
    <Card>
      <Text style={S.eyebrow}>{t('CALL STACK LAB', 'کال اسٹیک کی مشق')}</Text>
      <Text style={S.h3}>{t('Trace factorial', 'factorial ٹریس کریں')}</Text>
      <Options items={['0', '1', '2', '3', '4', '5', '6']} value={n} onChange={value => { setN(value); setIndex(0); }} />
      <Progress current={index + 1} total={steps.length} />
      <Text accessibilityLiveRegion="polite" style={S.body}>{current.phase === 'call' ? 'fact(' + current.n + ')' : 'fact(' + current.n + ') → ' + current.value}</Text>
      <Text style={S.muted}>{current.phase === 'call' ? current.n === 0 ? t('Base case reached.', 'بیس کیس پہنچ گیا۔') : t('A new call is active.', 'نئی کال فعال ہے۔') : t('Return to caller.', 'کالر کو واپس جائیں۔')}</Text>
      {current.frames.map((frame, i) => <Card key={frame} style={{ backgroundColor: i === current.frames.length - 1 ? C.soft : C.white, padding: 10 }}><Text style={S.body}>fact({frame})</Text></Card>)}
      {!current.frames.length && <Text style={S.h2}>{t('Final result', 'آخری نتیجہ')}: {current.value}</Text>}
      <Button label={t('Next step', 'اگلا قدم')} onPress={() => setIndex(i => Math.min(i + 1, steps.length - 1))} disabled={index === steps.length - 1} />
      <Button label={t('Previous step', 'پچھلا قدم')} variant="secondary" onPress={() => setIndex(i => Math.max(i - 1, 0))} disabled={index === 0} />
      <Button label={t('Reset trace', 'دوبارہ شروع')} variant="secondary" onPress={() => setIndex(0)} />
    </Card>
  );
}
