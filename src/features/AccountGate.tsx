import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, AppState, ScrollView, Text, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Session, SupabaseClient } from '@supabase/supabase-js';
import { cloudClient } from '../data/cloudClient';
import type { CloudAccount } from '../data/cloudBackup';
import { Button, Card, Heading } from '../ui/components';
import { C, S } from '../ui/theme';

type GateProps = { children: (account: CloudAccount | null, openSignIn: () => void) => ReactNode };
export function AccountGate({ children }: GateProps) {
  // No credentials means explicitly local-only, not fake authentication.
  if (!cloudClient) return <>{children(null, () => {})}</>;
  return <ConfiguredGate client={cloudClient}>{children}</ConfiguredGate>;
}
function ConfiguredGate({ client, children }: GateProps & { client: SupabaseClient }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [guest, setGuest] = useState(false);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    let receivedEvent = false;
    const { data: { subscription } } = client.auth.onAuthStateChange((event, current) => {
      if (!active) return;
      receivedEvent = true;
      setSession(current);
      if (event === 'SIGNED_IN' && current) setGuest(false);
      setFailed(false);
      setReady(true);
    });
    void client.auth.getSession().then(({ data, error }) => {
      if (!active || receivedEvent) return;
      if (error) setFailed(true);
      else setSession(data.session);
      setReady(true);
    }).catch(() => { if (active && !receivedEvent) { setFailed(true); setReady(true); } });
    if (AppState.currentState === 'active') client.auth.startAutoRefresh();
    const listener = AppState.addEventListener('change', state => {
      if (state === 'active') client.auth.startAutoRefresh();
      else client.auth.stopAutoRefresh();
    });
    return () => { active = false; subscription.unsubscribe(); listener.remove(); client.auth.stopAutoRefresh(); };
  }, [client, retry]);
  const signOut = useCallback(async () => {
    const { error } = await client.auth.signOut({ scope: 'local' });
    if (error) throw error;
    setSession(null); setGuest(false);
  }, [client]);
  if (guest && !session) return <>{children(null, () => setGuest(false))}</>;
  if (!ready) return <SafeAreaView style={[S.root, S.center]}><ActivityIndicator color={C.primary}/><Text style={S.body}>Opening your account…</Text></SafeAreaView>;
  if (failed) return <SafeAreaView style={[S.root, S.center]}><Heading title="Could not open your account" subtitle="Your local learning records have not been deleted."/><Button label="Retry" onPress={() => { setReady(false); setFailed(false); setRetry(v => v + 1); }}/><Button label="Continue as guest" variant="secondary" onPress={() => setGuest(true)}/></SafeAreaView>;
  if (session) return <>{children({uid: session.user.id, email: session.user.email ?? '', client, signOut}, () => {})}</>;
  return <SignIn client={client} onGuest={() => setGuest(true)}/>;
}

function SignIn({ client, onGuest }: { client: SupabaseClient; onGuest: () => void }) {
  const [email,setEmail] = useState('');
  const [sentTo,setSentTo] = useState('');
  const [code,setCode] = useState('');
  const [busy,setBusy] = useState(false);
  const [notice,setNotice] = useState('');
  const lock = useRef(false);
  const normalized = email.trim().toLowerCase();
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized);
  async function submit(resend = false) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setNotice('');
    try {
      if (!sentTo || resend) {
        const destination = sentTo || normalized;
        const {error} = await client.auth.signInWithOtp({email: destination, options:{shouldCreateUser:true}});
        if (error) throw error;
        setSentTo(destination); setCode('');
        setNotice('Check your email for the verification code.');
      } else {
        const {data,error} = await client.auth.verifyOtp({email:sentTo,token:code.trim(),type:'email'});
        if (error || !data.session) throw error ?? new Error('Missing session');
      }
    } catch {
      setNotice(sentTo && !resend ? 'Could not verify this code. Check it or request a new one.' : 'Could not send a code. Check your connection and try again later.');
    } finally { lock.current = false; setBusy(false); }
  }
  return <SafeAreaView style={S.root}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={S.content}>
    <Heading eyebrow="LEARNBRIDGE" title="Your learning, anywhere." subtitle="Sign in or create a student account using a one-time email code."/>
    <Card>
      <Text style={S.h3}>{sentTo ? 'Verification code' : 'Email address'}</Text>
      {sentTo ? <>
        <Text style={S.muted}>Code sent to {sentTo}</Text>
        <TextInput style={S.input} accessibilityLabel="Email verification code" value={code} onChangeText={setCode}
          keyboardType="number-pad" autoComplete="one-time-code" maxLength={10} editable={!busy} placeholder="Enter code" placeholderTextColor={C.muted}/>
      </> : <TextInput style={S.input} accessibilityLabel="Email address" value={email} onChangeText={setEmail}
        keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" maxLength={254} editable={!busy} placeholder="student@example.com" placeholderTextColor={C.muted}/>}
      {!!notice && <Text accessibilityLiveRegion="polite" style={S.muted}>{notice}</Text>}
      <Button label={busy?'Please wait…':sentTo?'Verify and sign in':'Send verification code'} disabled={busy || (sentTo ? !/^\d{6,10}$/.test(code.trim()) : !emailValid)} onPress={() => {void submit();}}/>
      {!!sentTo && <>
        <Button label="Resend code" variant="secondary" disabled={busy} onPress={() => {void submit(true);}}/>
        <Button label="Use another email" variant="secondary" disabled={busy} onPress={() => {setSentTo('');setCode('');setNotice('');}}/>
      </>}
    </Card>
    <Button label="Continue as guest" variant="secondary" disabled={busy} onPress={onGuest}/>
    <Text style={S.muted}>Guest learning stays in a separate local database. Account records are private to that account. Backups are opt-in.</Text>
  </ScrollView></SafeAreaView>;
}
