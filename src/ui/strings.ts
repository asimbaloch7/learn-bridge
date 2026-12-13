import type { Language } from '../domain/types';
export const copy = (language:Language) => (en:string,ur:string) => language==='ur'?ur:en;
