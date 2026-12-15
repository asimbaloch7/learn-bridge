import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { CloudBackupStore, type CloudAccount, type CloudBackup } from '../data/cloudBackup';
import type { LearningStore } from '../data/store';
import type { LearningBackup } from '../domain/backup';
import type { Language } from '../domain/types';
import { Button, Card } from '../ui/components';
import { S } from '../ui/theme';
import { copy } from '../ui/strings';

type Pending = { kind: 'save'; remote: CloudBackup | null; payload: LearningBackup }
  | { kind: 'restore' | 'delete'; remote: CloudBackup };

export function CloudPanel({ account, store, language, hasProfile, onRestore, onLockChange }: {
  account: CloudAccount;
  store: LearningStore;
  language: Language;
  hasProfile: boolean;
  onRestore: () => Promise<void>;
  onLockChange: (locked: boolean) => void;
}) {
  const t = copy(language);
  const [busy,setBusy] = useState(false);
  const [notice,setNotice] = useState('');
  const [pending,setPending] = useState<Pending | null>(null);
  const [remote,setRemote] = useState<CloudBackup | null | undefined>(undefined);
  const lock = useRef(false);
  const cloud = new CloudBackupStore(account);

  async function run(work: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true; onLockChange(true); setBusy(true); setNotice('');
    try { await work(); }
    catch { setPending(null); setNotice(t('Operation failed. Check your connection or reload the cloud backup. No local data is removed by a failed restore.', 'عمل ناکام ہوا۔ انٹرنیٹ چیک کریں یا کلاؤڈ بیک اپ دوبارہ لوڈ کریں۔ ناکام بحالی مقامی ڈیٹا حذف نہیں کرتی۔')); }
    finally { lock.current = false; setBusy(false); }
  }
  const inspect = () => run(async () => {setRemote(await cloud.read());});
  const prepare = (kind: Pending['kind']) => run(async () => {
    const existing = await cloud.read(); setRemote(existing);
    if (kind === 'save') {
      const payload = await store.exportBackup();
      setPending({kind,remote:existing,payload});
    } else if (existing) setPending({kind,remote:existing});
    else setNotice(t('No cloud backup exists yet.', 'ابھی کوئی کلاؤڈ بیک اپ نہیں۔'));
  });
  const confirm = () => run(async () => {
    if (!pending) return;
    if (pending.kind === 'save') {
      await cloud.save(pending.payload,pending.remote?.revision??null);
      setNotice(t('Cloud backup saved.','کلاؤڈ بیک اپ محفوظ ہوگیا۔'));
      setRemote(undefined);
    } else if (pending.kind === 'restore') {
      await store.restoreBackup(pending.remote.payload);
      setNotice(t('Learning records restored.','تعلیمی ریکارڈ بحال ہوگیا۔'));
      await onRestore();
    } else {
      await cloud.remove(pending.remote.revision);
      setRemote(null);
      setNotice(t('Cloud backup deleted. Local data was kept.','کلاؤڈ بیک اپ حذف ہوا۔ مقامی ڈیٹا محفوظ ہے۔'));
    }
    setPending(null);
  });
  const unavailable = busy || pending !== null;
  useEffect(() => { onLockChange(unavailable); return () => onLockChange(false); }, [unavailable, onLockChange]);
  return <Card>
    <Text style={S.eyebrow}>{t('YOUR ACCOUNT','آپ کا اکاؤنٹ')}</Text>
    <Text style={S.h3}>{account.email || t('Signed in','سائن ان')}</Text>
    <Text style={S.muted}>{t('Learning records are saved on this device. Create a cloud backup to recover them on another device. Automatic syncing is not enabled.', 'ریکارڈ اس ڈیوائس پر محفوظ ہے۔ دوسری ڈیوائس پر بحالی کے لیے کلاؤڈ بیک اپ بنائیں۔ خودکار سنک فعال نہیں ہے۔')}</Text>
    {remote === null && <Text style={S.small}>{t('No cloud backup','کلاؤڈ بیک اپ نہیں')}</Text>}
    {!!remote && <Text style={S.small}>{t('Cloud backup','کلاؤڈ بیک اپ')}: {new Date(remote.updatedAt).toLocaleString()} · {remote.payload.attempts.length} {t('assessments','اسیسمنٹس')}</Text>}
    {!!notice && <Text accessibilityLiveRegion="polite" style={S.body}>{notice}</Text>}
    {pending && <View style={S.callout}>
      <Text style={S.h3}>{pending.kind === 'save' ? t('Save device records to cloud?','ڈیوائس ریکارڈ کلاؤڈ میں محفوظ کریں؟') : pending.kind === 'restore' ? t('Replace this account’s device records?','اس اکاؤنٹ کا مقامی ریکارڈ تبدیل کریں؟') : t('Delete cloud backup?','کلاؤڈ بیک اپ حذف کریں؟')}</Text>
      <Text style={S.body}>{pending.kind === 'save' ? t('This saves the current snapshot and replaces any existing cloud backup. Other devices are not merged.', 'یہ موجودہ ریکارڈ محفوظ اور پرانا بیک اپ تبدیل کرتا ہے۔ دوسرے ریکارڈ ضم نہیں ہوتے۔') : pending.kind === 'restore' ? t('This replaces local records for this account with the selected backup. Unsaved local changes will be lost.', 'یہ مقامی ریکارڈ منتخب بیک اپ سے تبدیل کرتا ہے۔ غیر محفوظ تبدیلیاں ضائع ہوں گی۔') : t('This removes the cloud backup only, not your account or device records.', 'صرف کلاؤڈ بیک اپ حذف ہوگا، اکاؤنٹ اور مقامی ریکارڈ نہیں۔')}</Text>
      <Text style={S.small}>{pending.kind === 'save' ? t('Device assessments','ڈیوائس اسیسمنٹس')+': '+pending.payload.attempts.length+' · '+t('Existing cloud assessments','پرانے کلاؤڈ اسیسمنٹس')+': '+(pending.remote?.payload.attempts.length??0) : t('Selected backup assessments','منتخب بیک اپ اسیسمنٹس')+': '+pending.remote.payload.attempts.length}</Text>
      <Button label={t('Confirm','تصدیق کریں')} disabled={busy} onPress={()=>{void confirm();}}/>
      <Button label={t('Cancel','منسوخ')} variant="secondary" disabled={busy} onPress={()=>setPending(null)}/>
    </View>}
    <Button label={t('Check cloud backup','کلاؤڈ بیک اپ چیک کریں')} variant="secondary" disabled={unavailable} onPress={()=>{void inspect();}}/>
    <Button label={t('Back up learning records','تعلیمی ریکارڈ کا بیک اپ')} disabled={unavailable||!hasProfile} onPress={()=>{void prepare('save');}}/>
    <Button label={t('Restore cloud backup','کلاؤڈ بیک اپ بحال کریں')} variant="secondary" disabled={unavailable} onPress={()=>{void prepare('restore');}}/>
    <Button label={t('Delete cloud backup','کلاؤڈ بیک اپ حذف کریں')} variant="secondary" disabled={unavailable} onPress={()=>{void prepare('delete');}}/>
    <Button label={t('Sign out','سائن آؤٹ')} variant="secondary" disabled={unavailable} onPress={()=>{void run(account.signOut);}}/>
  </Card>;
}
