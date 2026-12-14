import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { conceptById } from '../domain/engine';
import { searchConcepts, summarizeAttempts } from '../domain/learningTools';
import type { Attempt, Language, Phase } from '../domain/types';
import { Button, Card } from '../ui/components';
import { copy } from '../ui/strings';
import { S } from '../ui/theme';

export function TopicSearch({ query, onChange, language }: { query: string; onChange: (value: string) => void; language: Language }) {
  const t = copy(language);
  return (
    <View style={{ gap: 8 }}>
      <TextInput style={S.input} value={query} onChangeText={onChange} accessibilityLabel={t('Search topics', 'موضوعات تلاش کریں')} placeholder={t('Search topics…', 'موضوعات تلاش کریں…')} placeholderTextColor="#6B625B" autoCorrect={false} />
      {!!query && <Button label={t('Clear search', 'تلاش صاف کریں')} variant="secondary" onPress={() => onChange('')} />}
      {!searchConcepts(query, language).length && <Text style={S.muted}>{t('No matching topics.', 'کوئی متعلقہ موضوع نہیں ملا۔')}</Text>}
    </View>
  );
}

export function AssessmentHistory({ attempts, language }: { attempts: Attempt[]; language: Language }) {
  const t = copy(language);
  const [expanded, setExpanded] = useState(false);
  const [filter, setFilter] = useState<Phase | 'all'>('all');
  const [limit, setLimit] = useState(5);
  const [selected, setSelected] = useState<number | null>(null);
  const independent = summarizeAttempts(attempts, ['practice', 'review']);
  const diagnostic = summarizeAttempts(attempts, ['diagnostic']);
  const phaseLabels: Record<Phase, string> = { diagnostic: t('Diagnostic', 'تشخیص'), practice: t('Practice', 'مشق'), review: t('Review', 'جائزہ') };
  const filters: (Phase | 'all')[] = ['all', 'diagnostic', 'practice', 'review'];
  const filtered = attempts.filter(a => filter === 'all' || a.phase === filter);
  return (
    <Card>
      <Text style={S.h3}>{t('Assessment history', 'اسیسمنٹ کی تاریخ')}</Text>
      <Text style={S.body}>{attempts.length} {t('completed assessments', 'مکمل اسیسمنٹس')}</Text>
      <Text style={S.h3}>{t('Independent accuracy', 'آزادانہ جوابات کی درستگی')}: {independent.accuracy === null ? '—' : independent.accuracy + '%'}</Text>
      <Text style={S.muted}>{independent.correct}/{independent.total} · {t('Practice and review responses', 'مشق اور جائزے کے جوابات')}</Text>
      <Text style={S.muted}>{t('Diagnostic score', 'تشخیصی اسکور')}: {diagnostic.correct}/{diagnostic.total}</Text>
      <Text style={S.small}>{t('Scores include all saved attempts, not just the latest result.', 'اسکور تمام محفوظ کوششوں پر مبنی ہیں۔')}</Text>
      <Button label={expanded ? t('Hide history', 'تاریخ چھپائیں') : t('View history', 'تاریخ دیکھیں')} variant="secondary" onPress={() => setExpanded(v => !v)} />
      {expanded && <>
        <View style={{ gap: 6 }}>
          {filters.map(value => <Button key={value} label={value === 'all' ? t('All assessments', 'تمام اسیسمنٹس') : phaseLabels[value]} variant={filter === value ? 'primary' : 'secondary'} onPress={() => { setFilter(value); setLimit(5); setSelected(null); }} />)}
        </View>
        {!filtered.length && <Text style={S.muted}>{t('No saved assessments in this category.', 'اس زمرے میں کوئی محفوظ اسیسمنٹ نہیں۔')}</Text>}
        {filtered.slice(0, limit).map(attempt => {
          const score = summarizeAttempts([attempt], [attempt.phase]);
          return (
            <Card key={attempt.id}>
              <Text style={S.h3}>{conceptById(attempt.targetId).title[language]}</Text>
              <Text style={S.small}>{phaseLabels[attempt.phase]} · {new Date(attempt.createdAt).toLocaleString(language === 'ur' ? 'ur-PK' : 'en-PK')}</Text>
              <Text style={S.body}>{score.correct}/{score.total}</Text>
              <Button label={selected === attempt.id ? t('Hide details', 'تفصیل چھپائیں') : t('Concept results', 'تصورات کے نتائج')} variant="secondary" onPress={() => setSelected(old => old === attempt.id ? null : attempt.id)} />
              {selected === attempt.id && attempt.evaluations.map(result => (
                <View key={result.conceptId} style={S.callout}>
                  <Text style={S.body}>{conceptById(result.conceptId).title[language]} · {result.correct}/{result.total}</Text>
                  {result.confidentErrors > 0 && <Text style={S.small}>{t('Confident incorrect answers', 'یقین کے ساتھ غلط جوابات')}: {result.confidentErrors}</Text>}
                </View>
              ))}
            </Card>
          );
        })}
        {filtered.length > limit && <Button label={t('Show more', 'مزید دیکھیں')} variant="secondary" onPress={() => setLimit(v => v + 5)} />}
      </>}
    </Card>
  );
}
