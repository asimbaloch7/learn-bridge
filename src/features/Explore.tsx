import { Text, View, Pressable } from 'react-native';
import { featuredConcepts, labConcepts } from '../domain/labCatalog';
import { concepts, questions } from '../domain/content';
import type { Language } from '../domain/types';
import { Button, Card, Heading } from '../ui/components';
import { copy } from '../ui/strings';
import { C, S } from '../ui/theme';

type OpenTopic = (id: string) => void;

export function NewTopics({ language, onLesson, onLabs }: {
  language: Language;
  onLesson: OpenTopic;
  onLabs: () => void;
}) {
  const t = copy(language);
  return (
    <Card style={{ backgroundColor: C.soft, borderColor: C.primary }}>
      <Text style={S.eyebrow}>{t('NEW IN THIS VERSION', 'اس ورژن میں نیا')}</Text>
      <Text style={S.h2}>{t('Explore new topics', 'نئے موضوعات دیکھیں')}</Text>
      <Text style={S.small}>
        {concepts.length} {t('topics', 'موضوعات')} · {questions.length} {t('questions', 'سوالات')} · {labConcepts().length} {t('labs', 'بصری مشقیں')}
      </Text>
      {featuredConcepts().map(concept => (
        <Pressable
          key={concept.id}
          testID={'featured-' + concept.id}
          accessibilityRole="button"
          accessibilityLabel={t('Open lesson: ', 'سبق کھولیں: ') + concept.title[language]}
          onPress={() => onLesson(concept.id)}
          style={[S.option, { justifyContent: 'space-between' }]}
        >
          <Text style={S.optionText}>{concept.title[language]}</Text>
          <Text style={S.h3}>→</Text>
        </Pressable>
      ))}
      <Button label={t('Explore all visual labs', 'تمام بصری مشقیں دیکھیں')} onPress={onLabs} />
    </Card>
  );
}

export function LabLibrary({ language, onLab, onLesson }: {
  language: Language;
  onLab: OpenTopic;
  onLesson: OpenTopic;
}) {
  const t = copy(language);
  return (
    <>
      <Heading eyebrow={t('HANDS-ON LEARNING', 'عملی تعلیم')} title={t('Visual labs', 'بصری مشقیں')}
        subtitle={t('Experiment with data structures directly. No assessment required.', 'ڈیٹا اسٹرکچرز پر براہ راست تجربہ کریں۔ اسیسمنٹ ضروری نہیں۔')} />
      <Text style={S.muted}>{labConcepts().length} {t('interactive labs available offline', 'آف لائن دستیاب بصری مشقیں')}</Text>
      {labConcepts().map(concept => (
        <Card key={concept.id}>
          <Text style={S.h2}>{concept.title[language]}</Text>
          <View style={{ gap: 8 }}>
            <Button label={t('Open visual lab', 'بصری مشق کھولیں')} onPress={() => onLab(concept.id)} />
            <Button label={t('Read lesson', 'سبق پڑھیں')} variant="secondary" onPress={() => onLesson(concept.id)} />
          </View>
        </Card>
      ))}
    </>
  );
}
