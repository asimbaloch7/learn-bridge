# LearnBridge V1

Learn Bridge helps you to fill your knowledge gap that is missing.

Android-first, offline-first Data Structures learning app by Baloch Coder. Development candidate, not a production release.

## Setup

Requires Node.js 22.13+ and npm. React Native 0.83, Expo SDK 55, React 19.2, TypeScript and Expo SQLite. Install dependencies and check compatibility before testing:

```sh
npm install
npx expo install --fix
npx expo-doctor
npm run check
npm run bundle:android
npx expo start --go
```

Use an SDK 55 compatible Expo Go Android client from https://expo.dev/go, or build an APK via EAS (`npx eas-cli@latest login`, `npx eas-cli@latest build:configure`, `npx eas-cli@latest build --platform android --profile preview`). No APK is included. Keep phone and computer on the same network for Expo Go. The Phase 2 revision passed CI; verify the newest revision before release. Generate and review the dependency lockfile after installing.

## Features and architecture

Eight initial C++ concepts, 48 bilingual question variants, local profile, diagnostic answer/reason/confidence, prerequisite recovery, independent assessment, review scheduling, five visual labs, learning history and offline persistence. `src/domain` owns curriculum and pure learning rules; `src/data` owns SQLite migrations and transactional persistence; `src/features` owns screens; `src/ui` owns reusable native components and orange design; `App.tsx` coordinates navigation. `tests` contains Node unit and SQLite integration tests. SQLite is chosen for offline-first operation without a cloud backend. No authentication, AI service, telemetry or cloud sync.

Diagnostic success alone never awards demonstrated status. Independent practice and due reviews require both items correct; review intervals are 1, 3, 7, 14 and 30 days. This provisional policy and the small repeated question bank are not academically validated. No background reminders or partial-attempt persistence. Data is stored on device, not separately encrypted, and can be deleted in settings. Do not store sensitive records.

## Quality gates

`npm test` checks domain and data using strict TypeScript and Node SQLite. Native lint, typecheck, Metro bundling and physical Android testing must pass before merge. See docs/QA.md. No secrets in the repository.

## References

- Expo SDK 55: https://docs.expo.dev/versions/v55.0.0/
- SQLite: https://docs.expo.dev/versions/v55.0.0/sdk/sqlite/
- Expo Go mismatch: https://docs.expo.dev/troubleshooting/expo-go-version-mismatch/
- EAS APKs: https://docs.expo.dev/build-reference/apk/
- Academic content: https://opendsa.org/ and https://en.cppreference.com/
- Research rationale: differentiated prerequisite assessment (Begum et al., 2024); confidence calibration https://doi.org/10.1128/jmbe.00139-21; retrieval practice https://doi.org/10.1007/s10648-021-09595-9; learning guardrails https://doi.org/10.1073/pnas.2422633122. Educational content requires expert review.

## Phase 2

Stacks, queues and recursion include separate diagnostic, practice and review questions, English/Urdu lessons and interactive labs. Search available on Home and Knowledge Map. Assessment history filters saved sessions and shows concept-level scores; independent accuracy uses all practice/review answers, separately from diagnostics. Existing SQLite schema is unchanged. Educational content is authored and still requires expert validation.

## Version 1.0.1: visible features and device launch

Home has direct links to the three new topics; Labs is a dedicated tab with all five interactive simulators. Topics retains the searchable knowledge map. The app version is visible in the header. For clean Metro startup, SDK matching, LAN, tunnel, USB and APK instructions, see [Android device testing](docs/ANDROID.md). Existing SQLite data is retained.

## Cloud foundation (1.1.0)

Real passwordless email accounts and opt-in PostgreSQL backups. Configure a Supabase staging project using [cloud setup](docs/CLOUD_SETUP.md). Guest mode and local SQLite learning remain available. Automatic multi-device synchronization, account deletion, production deployment and live integration testing are not complete. Do not merge or release before staging acceptance.
