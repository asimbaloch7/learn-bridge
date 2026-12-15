import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import type { Language, Profile as StudentProfile } from '../domain/types';
import { Button, Card, Heading, Options } from '../ui/components';
import { copy } from '../ui/strings';
import { S } from '../ui/theme';
export function Profile({profile,onSave,onReset,cloud=false,disabled=false}:{profile:StudentProfile|null;cloud?:boolean;disabled?:boolean;onSave:(name:string,language:Language)=>Promise<void>;onReset?:()=>void}) {
  const [name,setName]=useState(profile?.name??''),[language,setLanguage]=useState<Language>(profile?.language??'en'),[busy,setBusy]=useState(false),[error,setError]=useState(false);
  const t=copy(language);
  async function save(){if(busy||disabled)return;setBusy(true);setError(false);try{await onSave(name,language);}catch{setError(true);}finally{setBusy(false);}}
  return <View style={{gap:16}}><Heading eyebrow="LEARNBRIDGE" title={profile?t('Your space','آپ کی جگہ'):t('Make learning yours.','اپنا سیکھنے کا سفر شروع کریں۔')} subtitle={cloud?t('Your learning records stay on this device until you back them up.','بیک اپ تک تعلیمی ریکارڈ اسی ڈیوائس پر محفوظ ہے۔'):t('Guest learning records stay on this device.','مہمان کا تعلیمی ریکارڈ اسی ڈیوائس پر محفوظ ہے۔')}/><Card><Text style={S.h3}>{t('Preferred name','پسندیدہ نام')}</Text><TextInput accessibilityLabel={t('Preferred name','پسندیدہ نام')} style={S.input} value={name} onChangeText={setName} maxLength={60} editable={!busy&&!disabled} placeholder={t('Your name or nickname','آپ کا نام')} placeholderTextColor="#6B625B"/><Text style={S.h3}>{t('Learning language','سیکھنے کی زبان')}</Text><Options items={['English','اردو']} value={language==='en'?0:1} onChange={i=>{if(!disabled&&!busy)setLanguage(i===0?'en':'ur');}}/>{error&&<Text accessibilityRole="alert" style={S.body}>{t('Could not save your profile.','پروفائل محفوظ نہیں ہوا۔')}</Text>}<Button label={busy?t('Saving…','محفوظ ہو رہا ہے…'):profile?t('Save preferences','ترجیحات محفوظ کریں'):t('Start learning','سیکھنا شروع کریں')} onPress={()=>{void save();}} disabled={!name.trim()||busy||disabled}/></Card>{profile&&onReset&&<Button label={t('Delete local learning data','مقامی تعلیمی ڈیٹا حذف کریں')} variant="secondary" onPress={onReset} disabled={busy||disabled}/>}</View>;
}
