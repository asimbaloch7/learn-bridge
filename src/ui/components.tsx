import type { PropsWithChildren } from 'react';
import { Pressable, Text, View, type ViewStyle } from 'react-native';
import { C, S } from './theme';
export function Button({label,onPress,disabled=false,variant='primary'}:{label:string;onPress:()=>void;disabled?:boolean;variant?:'primary'|'secondary'|'accent'}) {
  return <Pressable accessibilityRole="button" accessibilityState={{disabled}} disabled={disabled} onPress={onPress} style={({pressed})=>[S.button,variant==='secondary'&&S.secondary,variant==='accent'&&S.accent,disabled&&S.disabled,pressed&&!disabled&&{opacity:.85}]}><Text style={[S.buttonText,variant!=='primary'&&{color:C.ink}]}>{label}</Text></Pressable>;
}
export function Card({children,style}:PropsWithChildren<{style?:ViewStyle}>) {return <View style={[S.card,style]}>{children}</View>;}
export function Heading({title,subtitle,eyebrow}:{title:string;subtitle?:string;eyebrow?:string}) {return <View style={{gap:6}}>{eyebrow&&<Text style={S.eyebrow}>{eyebrow}</Text>}<Text accessibilityRole="header" style={S.h1}>{title}</Text>{subtitle&&<Text style={S.muted}>{subtitle}</Text>}</View>;}
export function Options({items,value,onChange}:{items:readonly string[];value:number|null;onChange:(n:number)=>void}) {return <View style={{gap:8}}>{items.map((item,i)=><Pressable key={i} accessibilityRole="radio" accessibilityState={{checked:value===i}} onPress={()=>onChange(i)} style={[S.option,value===i&&S.selected]}><View style={S.circle}>{value===i&&<View style={S.dot}/>}</View><Text style={S.optionText}>{item}</Text></Pressable>)}</View>;}
export function Progress({current,total}:{current:number;total:number}) {return <View accessibilityRole="progressbar" accessibilityValue={{min:0,max:total,now:current}} style={S.track}><View style={[S.fill,{width:`${current/total*100}%`}]}/></View>;}
export function Code({value}:{value:string}) {return <View style={S.code}><Text selectable style={S.codeText}>{value}</Text></View>;}
