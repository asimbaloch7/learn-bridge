import 'react-native-url-polyfill/auto';
import * as SecureStore from 'expo-secure-store';
import { createClient, processLock, type SupabaseClient } from '@supabase/supabase-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

// Only accept public client credentials. Never embed a secret/service-role key.
export const cloudClient: SupabaseClient | null =
  url && /^https:\/\/[^/\s]+\/?$/.test(url) && key?.startsWith('sb_publishable_')
    ? createClient(url, key, {
        auth: {
          storage: {
            getItem: (name: string) => SecureStore.getItemAsync(name),
            setItem: (name: string, value: string) => SecureStore.setItemAsync(name, value),
            removeItem: (name: string) => SecureStore.deleteItemAsync(name),
          },
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: false,
          lock: processLock,
        },
      })
    : null;
