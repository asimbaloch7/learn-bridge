import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import appConfig from './app.json';
import { AccountGate } from './src/features/AccountGate';
import { CloudPanel } from './src/features/CloudPanel';
import { cloudClient } from './src/data/cloudClient';
import type { CloudAccount } from './src/data/cloudBackup';
import { accountDatabaseName } from './src/domain/backup';
import { LabLibrary } from './src/features/Explore';
import { ActivityIndicator, Alert, BackHandler, Linking, Pressable, ScrollView, StatusBar, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { SQLiteProvider, useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { LearningStore, migrate } from './src/data/store';
import { conceptById, nextConcept, questionsFor } from './src/domain/engine';
import type { Attempt, Evaluation, Evidence, Language, Phase, Profile as StudentProfile, Response } from './src/domain/types';
import { Assessment } from './src/features/Assessment';
import { Dashboard, KnowledgeMap, Reviews } from './src/features/Dashboard';
import { Lab } from './src/features/Lab';
import { Profile } from './src/features/Profile';
import { Button, Card, Code, Heading } from './src/ui/components';
import { copy } from './src/ui/strings';
import { C, S } from './src/ui/theme';
type Tab='home'|'map'|'labs'|'review'|'profile';
type Screen={kind:'tab';tab:Tab}|{kind:'assessment';target:string;phase:Phase;origin:Tab}|{kind:'lesson';target:string;original:string}|{kind:'lab';target:string}|{kind:'result';target:string;phase:Phase;results:Evaluation[];responses:Response[];original:string};
const home:Screen={kind:'tab',tab:'home'};
const labs:Screen={kind:'tab',tab:'labs'};
const init=(db:SQLiteDatabase)=>migrate(db);
function AppContent({account,openSignIn}:{account:CloudAccount|null;openSignIn:()=>void}){
  const db=useSQLiteContext(), store=useMemo(()=>new LearningStore(db),[db]);
  const [profile,setProfile]=useState<StudentProfile|null>(null),[evidence,setEvidence]=useState<Evidence[]>([]),[attempts,setAttempts]=useState<Attempt[]>([]),[loading,setLoading]=useState(true),[loadError,setLoadError]=useState(false),[screen,setScreen]=useState<Screen>(home),[saving,setSaving]=useState(false),[original,setOriginal]=useState('');
  const [cloudLocked,setCloudLocked]=useState(false);
  const scroll=useRef<ScrollView>(null), savingRef=useRef(false);
  const refresh=useCallback(async()=>{const [p,e,a]=await Promise.all([store.profile(),store.evidence(),store.attempts()]);setProfile(p);setEvidence(e);setAttempts(a);},[store]);
  const load=useCallback(async()=>{setLoading(true);setLoadError(false);try{await refresh();}catch{setLoadError(true);}finally{setLoading(false);}},[refresh]);
  useEffect(()=>{void load();},[load]);
  useEffect(()=>{scroll.current?.scrollTo({y:0,animated:false});},[screen]);
  useEffect(()=>{const sub=BackHandler.addEventListener('hardwareBackPress',()=>{if(savingRef.current||cloudLocked)return true;if(screen.kind==='tab'&&screen.tab==='home')return false;setScreen(screen.kind==='assessment'?{kind:'tab',tab:screen.origin}:screen.kind==='lab'?labs:home);return true;});return()=>sub.remove();},[screen,cloudLocked]);
  const language=profile?.language??'en', t=copy(language);
  const start=(target:string,phase:Phase='diagnostic',origin:Tab='home')=>{if(phase==='diagnostic')setOriginal(target);else if(phase==='review')setOriginal('');setScreen({kind:'assessment',target,phase,origin});};
  const lesson=(target:string,goal=target)=>{setOriginal(goal);setScreen({kind:'lesson',target,original:goal});};
  async function finish(responses:Response[]){if(screen.kind!=='assessment'||savingRef.current)return;savingRef.current=true;setSaving(true);try{const results=await store.record(screen.target,screen.phase,responses);setScreen({kind:'result',target:screen.target,phase:screen.phase,results,responses,original:original||screen.target});try{await refresh();}catch{Alert.alert(t('Progress saved','پیش رفت محفوظ ہوگئی'),t('Reload the app to refresh progress.','پیش رفت دیکھنے کے لیے ایپ دوبارہ کھولیں۔'));}}finally{savingRef.current=false;setSaving(false);}}
  async function saveProfile(name:string,lang:Language){await store.saveProfile(name,lang);await refresh();setScreen(home);}
  const reset=()=>Alert.alert(t('Delete all local data?','تمام مقامی ڈیٹا حذف کریں؟'),t('This cannot be undone.','یہ عمل واپس نہیں ہو سکتا۔'),[{text:t('Cancel','منسوخ'),style:'cancel'},{text:t('Delete','حذف کریں'),style:'destructive',onPress:()=>{void (async()=>{try{await store.reset();await refresh();setScreen(home);}catch{Alert.alert(t('Could not delete data','ڈیٹا حذف نہیں ہوا'));}})();}}]);
  if(loading||loadError)return <SafeAreaView style={[S.root,S.center]}>{loading?<ActivityIndicator color={C.primary}/>:<><Text style={S.body}>Could not load learning records.</Text><Button label="Retry" onPress={()=>{void load();}}/></>}</SafeAreaView>;
  const accountPanel=account?<CloudPanel account={account} store={store} language={language} hasProfile={!!profile} onLockChange={setCloudLocked} onRestore={async()=>{await load();setScreen(home);}}/>:<Card><Text style={S.h3}>{t('Guest learning','مہمان کی تعلیم')}</Text><Text style={S.muted}>{cloudClient?t('Guest records are separate. Sign in to use your private account and cloud backup.','مہمان ریکارڈ الگ ہیں۔ نجی اکاؤنٹ اور بیک اپ کے لیے سائن ان کریں۔'):t('Cloud services are not configured. Learning is local only.','کلاؤڈ سروسز ترتیب نہیں دی گئیں۔ تعلیم مقامی ہے۔')}</Text>{cloudClient&&<Button label={t('Sign in or register','سائن ان یا رجسٹر')} onPress={openSignIn}/>}</Card>;
  let body;
  if(!profile)body=<>{accountPanel}<Profile profile={null} onSave={saveProfile} cloud={!!account} disabled={cloudLocked}/></>;
  else if(screen.kind==='assessment')body=<Assessment key={`${screen.target}-${screen.phase}`} target={screen.target} phase={screen.phase} language={language} onFinish={finish} onCancel={()=>setScreen({kind:'tab',tab:screen.origin})}/>;
  else if(screen.kind==='lab'){
    const c=conceptById(screen.target);
    body=<><Button label={t('Back to labs','بصری مشقوں پر واپس')} variant="secondary" onPress={()=>setScreen(labs)}/><Heading eyebrow={t('VISUAL LAB','بصری مشق')} title={c.title[language]}/><Lab key={c.id} concept={c.id} language={language}/><Button label={t('Read full lesson','مکمل سبق پڑھیں')} variant="secondary" onPress={()=>lesson(c.id)}/><Button label={t('Diagnose this topic','اس موضوع کی تشخیص')} onPress={()=>start(c.id,'diagnostic','labs')}/></>;
  }
  else if(screen.kind==='lesson'){
    const c=conceptById(screen.target);
    body=<><Button label={t('Back home','ہوم پر واپس')} variant="secondary" onPress={()=>setScreen(home)}/><Heading eyebrow={t('RECOVERY LESSON','بنیادی سبق')} title={c.title[language]} subtitle={c.lesson[language]}/><Code value={c.code}/><Lab key={c.id} concept={c.id} language={language}/><Pressable accessibilityRole="link" onPress={()=>{void Linking.openURL(c.source).catch(()=>Alert.alert(t('Source unavailable','ماخذ دستیاب نہیں')));}}><Text style={S.eyebrow}>{t('READ REFERENCE (ONLINE)','حوالہ پڑھیں (آن لائن)')}</Text></Pressable><Button label={t('Practice independently','آزادانہ مشق کریں')} onPress={()=>start(c.id,'practice')}/></>;
  }else if(screen.kind==='result'){
    const diagnostic=screen.phase==='diagnostic',passed=screen.results.every(r=>r.correct===r.total),focus=diagnostic?nextConcept(screen.target,screen.results):screen.target,bank=questionsFor(screen.target,screen.phase);
    body=<><Heading eyebrow={t('YOUR LEARNING EVIDENCE','آپ کی تعلیمی پیش رفت')} title={diagnostic?passed?t('Strong start.','اچھی شروعات۔'):t('We found a clue.','ہمیں ایک اشارہ ملا۔'):passed?t('Understanding demonstrated.','سمجھ ثابت ہوگئی۔'):t('Keep building your foundation.','اپنی بنیاد مضبوط کریں۔')} subtitle={diagnostic?t('These results suggest a learning priority, not a definitive diagnosis.','نتائج ایک تعلیمی ترجیح بتاتے ہیں، حتمی تشخیص نہیں۔'):passed?t('Your next review has been scheduled.','آپ کا اگلا جائزہ مقرر ہو گیا ہے۔'):t('Revisit the lesson before trying again.','دوبارہ کوشش سے پہلے سبق دیکھیں۔')}/>{screen.results.map(r=><Card key={r.conceptId}><Text style={S.h3}>{conceptById(r.conceptId).title[language]}</Text><Text style={S.stat}>{r.correct}/{r.total}</Text>{r.confidentErrors>0&&<Text style={S.muted}>{t('Confident incorrect answers suggest a possible misconception.','یقین کے ساتھ غلط جواب ممکنہ غلط فہمی کا اشارہ ہے۔')}</Text>}</Card>)}<Card><Text style={S.eyebrow}>{t('RECOMMENDED CONCEPT','تجویز کردہ تصور')}</Text><Text style={S.h2}>{conceptById(focus).title[language]}</Text></Card>{bank.map(q=>{const r=screen.responses.find(x=>x.questionId===q.id);const correct=r?.answer===q.answer&&(!diagnostic||r?.reason===q.reasonAnswer);return <Card key={q.id}><Text style={[S.eyebrow,{color:correct?C.success:C.primary}]}>{correct?t('Correct','درست'):t('Needs review','جائزہ ضروری')}</Text><Text style={S.body}>{q.prompt[language]}</Text><Text style={S.muted}>{t('Correct answer','درست جواب')}: {q.choices[q.answer]?.[language]}</Text><Text style={S.body}>{q.explanation[language]}</Text></Card>;})}{diagnostic||!passed?<Button label={t('Open recovery lesson','بنیادی سبق کھولیں')} onPress={()=>lesson(focus,screen.original)}/>:screen.original!==screen.target?<Button label={t('Reassess original topic','اصل موضوع کی دوبارہ تشخیص')} onPress={()=>start(screen.original)}/>:<Button label={t('Return to dashboard','ڈیش بورڈ پر واپس')} onPress={()=>setScreen(home)}/>}</>;
  }else if(screen.tab==='home')body=<Dashboard profile={profile} evidence={evidence} attempts={attempts} onStart={id=>start(id)} onMap={()=>setScreen({kind:'tab',tab:'map'})} onReview={()=>setScreen({kind:'tab',tab:'review'})} onLesson={id=>lesson(id)} onLabs={()=>setScreen(labs)}/>;
  else if(screen.tab==='map')body=<KnowledgeMap language={language} evidence={evidence} onStart={id=>start(id,'diagnostic','map')} onLesson={id=>lesson(id)}/>;
  else if(screen.tab==='labs')body=<LabLibrary language={language} onLab={id=>setScreen({kind:'lab',target:id})} onLesson={id=>lesson(id)}/>;
  else if(screen.tab==='review')body=<Reviews language={language} evidence={evidence} onStart={id=>start(id,'review','review')}/>;
  else body=<>{accountPanel}<Profile profile={profile} onSave={saveProfile} onReset={reset} cloud={!!account} disabled={cloudLocked}/></>;
  const tabs: {id:Tab;label:string;icon:string}[]=[{id:'home',label:t('Home','ہوم'),icon:'⌂'},{id:'map',label:t('Topics','موضوعات'),icon:'◇'},{id:'labs',label:t('Labs','مشقیں'),icon:'▤'},{id:'review',label:t('Review','جائزہ'),icon:'◷'},{id:'profile',label:t('You','آپ'),icon:'○'}];
  return <SafeAreaView style={S.root}><StatusBar barStyle="dark-content"/><View style={{paddingHorizontal:20,paddingTop:12,paddingBottom:4}}><View style={S.row}><View style={S.brandMark}><Text style={{color:C.white,fontSize:22,fontWeight:'800'}}>L</Text></View><View style={{flex:1}}><Text style={S.brand}>LearnBridge</Text><Text testID="release-version" style={S.small}>v{appConfig.expo.version}</Text></View></View></View><ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={S.content}>{body}</ScrollView>{profile&&screen.kind==='tab'&&<View style={S.nav}>{tabs.map(tab=><Pressable key={tab.id} accessibilityRole="tab" accessibilityState={{selected:screen.tab===tab.id,disabled:saving||cloudLocked}} disabled={saving||cloudLocked} onPress={()=>setScreen({kind:'tab',tab:tab.id})} style={[S.navItem,screen.tab===tab.id&&S.navSelected]}><Text style={{fontSize:23,color:screen.tab===tab.id?C.primary:C.muted}}>{tab.icon}</Text><Text style={S.small}>{tab.label}</Text></Pressable>)}</View>}</SafeAreaView>;
}
function LearningRoot({account,openSignIn}:{account:CloudAccount|null;openSignIn:()=>void}){
  const [storageError,setStorageError]=useState(false);
  const [attempt,setAttempt]=useState(0);
  const onStorageError=useCallback((error:Error)=>{
    console.error('LearnBridge storage initialization failed:',error.message);
    setStorageError(true);
  },[]);
  const retry=()=>{setStorageError(false);setAttempt(value=>value+1);};
  return <>{storageError ? <SafeAreaView style={[S.root,S.center]}><Heading title="Could not open learning records" subtitle="Retry opening local storage. Your learning data has not been deleted."/><Button label="Retry" onPress={retry}/></SafeAreaView> : <SQLiteProvider key={attempt} databaseName={accountDatabaseName(account?.uid??null)} onInit={init} onError={onStorageError}><AppContent account={account} openSignIn={openSignIn}/></SQLiteProvider>}</>;
}

export default function App(){return <SafeAreaProvider><AccountGate>{(account,openSignIn)=><LearningRoot key={account?.uid??'guest'} account={account} openSignIn={openSignIn}/>}</AccountGate></SafeAreaProvider>;}
