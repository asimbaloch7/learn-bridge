import type { SupabaseClient } from '@supabase/supabase-js';
import { validateBackup, type LearningBackup } from '../domain/backup';

export interface CloudBackup {
  revision: string;
  updatedAt: string;
  payload: LearningBackup;
}
export interface CloudAccount {
  uid: string;
  email: string;
  client: SupabaseClient;
  signOut: () => Promise<void>;
}

export class CloudBackupStore {
  constructor(private readonly account: CloudAccount) {}
  async read(): Promise<CloudBackup | null> {
    const { data, error } = await this.account.client.from('learning_backups')
      .select('revision,updated_at,payload').eq('user_id', this.account.uid).maybeSingle();
    if (error) throw error;
    if (!data) return null;
    if (typeof data.revision !== 'string' || typeof data.updated_at !== 'string') throw new Error('Invalid cloud backup metadata');
    const validated = validateBackup(data.payload);
    return {
      revision: data.revision, updatedAt: data.updated_at,
      payload: { schemaVersion: 1, profile: validated.profile, attempts: validated.attempts },
    };
  }
  async save(payload: LearningBackup, expectedRevision: string | null): Promise<void> {
    validateBackup(payload);
    const { error } = await this.account.client.rpc('save_learning_backup', {
      p_payload: payload, p_expected_revision: expectedRevision, p_expected_user: this.account.uid,
    });
    if (error) throw error;
  }
  async remove(expectedRevision: string): Promise<void> {
    const { error } = await this.account.client.rpc('delete_learning_backup', {
      p_expected_revision: expectedRevision, p_expected_user: this.account.uid,
    });
    if (error) throw error;
  }
}
