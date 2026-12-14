import { useState } from 'react';
import { labKindFor } from '../domain/labCatalog';
import { SequenceLab, RecursionLab } from './StructureLabs';
import { Text, View } from 'react-native';
import type { Language } from '../domain/types';
import { Button, Card, Code } from '../ui/components';
import { C, S } from '../ui/theme';
import { copy } from '../ui/strings';
export function Lab({concept,language}:{concept:string;language:Language}) {
  const [value,setValue]=useState(10),[nodes,setNodes]=useState([10,20,30]),[nextValue,setNextValue]=useState(40);
  const t=copy(language), kind=labKindFor(concept);
  if(kind==='pointer')return <Card><Text style={S.eyebrow}>{t('VISUAL LAB','بصری مشق')}</Text><View style={S.row}><Card style={{flex:1,backgroundColor:C.soft}}><Text style={S.muted}>p</Text><Text style={S.h2}>&amp;x</Text></Card><Text style={S.h2}>→</Text><Card style={{flex:1}}><Text style={S.muted}>x</Text><Text style={S.stat}>{value}</Text></Card></View><Code value={`int* p = &x;\n*p = ${value};`}/><Button label="*p += 5" onPress={()=>setValue(v=>v+5)} disabled={value>=100}/><Button label={t('Reset','دوبارہ شروع')} variant="secondary" onPress={()=>setValue(10)}/><Text style={S.muted}>{t('The address stays the same while x changes.','ایڈریس وہی رہتا ہے جبکہ x بدلتا ہے۔')}</Text></Card>;
  if(kind==='list')return <Card><Text style={S.eyebrow}>{t('VISUAL LAB','بصری مشق')}</Text><View style={{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:6}}><Text style={S.body}>head →</Text>{nodes.map((n,i)=><View key={i} style={S.row}><View style={{borderRadius:8,padding:8,backgroundColor:C.soft}}><Text style={S.h3}>{n}</Text></View><Text style={S.body}>→</Text></View>)}<Text style={S.body}>nullptr</Text></View><Text style={S.muted}>{t('Data nodes','ڈیٹا نوڈز')}: {nodes.length}</Text><Button label={t('Append node','نوڈ شامل کریں')} disabled={nodes.length>=6} onPress={()=>{setNodes(v=>[...v,nextValue]);setNextValue(v=>v+10);}}/><Button label={t('Remove head','پہلا نوڈ ہٹائیں')} variant="secondary" disabled={!nodes.length} onPress={()=>setNodes(v=>v.slice(1))}/><Button label={t('Reset','دوبارہ شروع')} variant="secondary" onPress={()=>{setNodes([10,20,30]);setNextValue(40);}}/></Card>;
  if(kind==='stack'||kind==='queue')return <SequenceLab kind={kind} language={language}/>;
  if(kind==='recursion')return <RecursionLab language={language}/>;
  return null;
}
