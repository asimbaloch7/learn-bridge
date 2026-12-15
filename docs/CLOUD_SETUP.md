# LearnBridge cloud setup (staging first)

This branch introduces real Supabase Auth and PostgreSQL backups. It is **not deployed** until you create and configure a Supabase project. Without configuration, the app explicitly remains in guest mode. Existing guest SQLite records are preserved in learnbridge.db; each authenticated UID gets a separate SQLite file. Guest records are not automatically transferred.

## Required project setup
1. Create a staging project at https://supabase.com/dashboard. Choose an available region near target users. Keep the database password private.
2. Apply `supabase/migrations/202612150001_learning_backups.sql` once in SQL Editor (or via CLI migrations). Do not enable unrestricted policies.
3. Authentication: enable Email and new user signup. Configure both Confirm signup and Magic Link email templates to contain the code rather than only a link. Example email body: `<p>Your LearnBridge code is {{ .Token }}.</p>`. Set an appropriate expiry and rate limit. For external student addresses configure a verified custom SMTP sender; default mail service is for limited testing.
4. From Project Settings/API Keys, copy the project URL and **publishable** key (sb_publishable_). Copy .env.example to .env.local and set these values. Do not paste a secret key, service_role key, DB password, JWT secret, or SMTP credentials into mobile code or GitHub.
5. npm install, npx expo install --check, npm run check, npm run bundle:android, npm run phone:lan. Restart Metro after editing env. Use the matching SDK 55 Expo Go, or EAS preview APK with the same public env values.

## Persistence model
The SQLite learning engine is unchanged. Cloud stores a validated, bounded, versioned recovery snapshot per user in PostgreSQL. Explicit backups and restores are available from You and during account onboarding. Server compare-and-swap uses random revisions and enforces authenticated ownership. Restore validates the entire snapshot and recomputes evidence from attempts, then replaces the local account database in one transaction. It never automatically overwrites data or merges devices. A backup supports at most 1,500 attempts and 500,000 JSON characters (server maximum 2 MB); the app refuses oversize data rather than dropping records. The authenticated client owns its own educational records, not a trusted examination grade. Account sign-out does not erase the per-account local database. Local data is not encrypted; tokens use SecureStore.

## Staging acceptance (required before merge/release)
Run the transactional [database security smoke test](../supabase/tests/learning_backups_smoke.sql) as project owner on staging after applying the migration; it rolls back its synthetic records. It checks grants, ownership, stale revision protection and payload rejection. Do not run on production.
- Test email delivery, invalid/expired codes, signup, sign-in, session persistence and sign-out on Android.
- Test two different accounts and guest separation, including a device restart and an offline learning session.
- Back up account A; log in on a second device, restore with confirmation, compare profile, attempts and review dates.
- Try stale revision updates/deletes from two devices: must fail, reload before retrying.
- With account B, try to read A's row and call save/delete with A's UID. Must return no row or reject. Anonymous access and direct table writes must fail.
- Interrupt network and force failed restore; local data must remain. Test over-limit payload rejection.
- Test secure token persistence on Samsung; verify native build and SDK compatibility.
- Before public release: implement self-service account deletion (including local cache cleanup), privacy policy, data retention and security review, production email configuration, reproducible lockfile, and real Android tests. Automatic record-level sync and migration of guest progress into an account are future work. No AI or analytics services are required for this stage.

References: https://supabase.com/docs/guides/auth/quickstarts/react-native ; https://supabase.com/docs/guides/auth/auth-email-passwordless ; https://supabase.com/docs/guides/database/postgres/row-level-security ; https://docs.expo.dev/versions/v55.0.0/sdk/securestore/
