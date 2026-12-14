# QA and release checklist

The original local V1 archive passed 12 domain/SQLite tests. Native dependencies could not be installed in the original execution environment. The feature branch is a development candidate; verify the remote source with CI and on an Android phone before merge.

- Install dependencies, generate and review package-lock.json; run Expo compatibility checks.
- Run lint, native typecheck, regression tests and Android Metro export.
- Build/install APK or test with matching Expo Go SDK.
- Test English and Urdu onboarding, restart/persistence, prerequisite diagnosis, lesson labs, independent practice failure/success, review scheduling, airplane mode, back navigation, accessibility and local deletion.
- Subject-expert review of translations, prerequisites and question bank before educational claims.

Known limitations: small repeated bank, provisional learning rules, no cloud accounts or sync, no language-barrier classifier, no reminders, no saved partial attempts, no native performance benchmarks. No lockfile yet. CI initially uses npm install to surface dependency issues; switch to npm ci once the lockfile is reviewed and committed.

## Phase 2 regression checklist

- Verify stack LIFO and queue FIFO at capacity and empty states; reset restores the starting values.
- Trace factorial for 0, 3 and 6, including backward navigation and call unwinding.
- Search in English/Urdu, clear a query, and check an empty result.
- Complete a new topic assessment, reopen the app, filter history and inspect concept results. Compare accuracy against actual saved independent answers.
- Verify earlier concept evidence and review dates remain unchanged after updating.
