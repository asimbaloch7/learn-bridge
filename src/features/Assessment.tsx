import { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { questionsFor } from '../domain/engine';
import type { Confidence, Language, Phase, Response } from '../domain/types';
import { Button, Code, Heading, Options, Progress } from '../ui/components';
import { copy } from '../ui/strings';
import { S } from '../ui/theme';
export function Assessment({target,phase,language,onFinish,onCancel}:{target:string;phase:Phase;language:Language;onFinish:(responses:Response[])=>Promise<void>;onCancel:()=>void}) {
  const t=copy(language), bank=questionsFor(target,phase);
  const [responses,setResponses]=useState<Response[]>([]), [answer,setAnswer]=useState<number|null>(null), [reason,setReason]=useState<number|null>(null), [confidence,setConfidence]=useState<number|null>(null), [busy,setBusy]=useState(false), [error,setError]=useState(false);
  const lock=useRef(false), q=bank[responses.length];
  const confidenceKeys:Confidence[]=['guess','unsure','sure'];
  if(!q) return <Text style={S.body}>{t('No questions available.','سوالات دستیاب نہیں۔')}</Text>;
  const complete=answer!==null && (phase!=='diagnostic'||(reason!==null&&confidence!==null));
  async function next(){
    if(!q||!complete||answer===null||lock.current)return;
    const all=[...responses,{questionId:q.id,answer,reason:phase==='diagnostic'?reason:null,confidence:phase==='diagnostic'&&confidence!==null?confidenceKeys[confidence]??null:null}];
    if(all.length<bank.length){setResponses(all);setAnswer(null);setReason(null);setConfidence(null);return;}
    lock.current=true;setBusy(true);setError(false);
    try{await onFinish(all);}catch{setError(true);}finally{lock.current=false;setBusy(false);}
  }
  return <View style={{gap:16}}><Button label={t('Cancel assessment','اسیسمنٹ منسوخ کریں')} variant="secondary" onPress={onCancel} disabled={busy}/><Text style={S.eyebrow}>{phase==='diagnostic'?t('DIAGNOSTIC','تشخیصی اسیسمنٹ'):phase==='review'?t('RETENTION REVIEW','یادداشت کا جائزہ'):t('INDEPENDENT PRACTICE','آزادانہ مشق')} · {responses.length+1}/{bank.length}</Text><Progress current={responses.length+1} total={bank.length}/><Heading title={t('Think it through.','سوچ کر جواب دیں۔')} subtitle={t('Answer independently. Feedback comes after submission.','خود جواب دیں۔ فیڈبیک جمع کرنے کے بعد ملے گا۔')}/><Code value={q.code}/><Text style={S.h2}>{q.prompt[language]}</Text><Options items={q.choices.map(x=>x[language])} value={answer} onChange={setAnswer}/>{phase==='diagnostic'&&q.reasons&&<><Text style={S.h3}>{t('Why?','کیوں؟')}</Text><Options items={q.reasons.map(x=>x[language])} value={reason} onChange={setReason}/><Text style={S.h3}>{t('How confident are you?','آپ کو کتنا یقین ہے؟')}</Text><Options items={[t('Guessing','اندازہ'),t('Somewhat sure','کچھ یقین'),t('Very sure','پورا یقین')]} value={confidence} onChange={setConfidence}/></>}{error&&<Text accessibilityRole="alert" style={S.body}>{t('Could not save. Please retry.','محفوظ نہیں ہوا۔ دوبارہ کوشش کریں۔')}</Text>}<Button label={busy?t('Saving…','محفوظ ہو رہا ہے…'):responses.length+1===bank.length?t('Submit assessment','اسیسمنٹ جمع کریں'):t('Next question','اگلا سوال')} onPress={()=>{void next();}} disabled={!complete||busy}/></View>;
}
