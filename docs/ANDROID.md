# Run LearnBridge on a physical Android phone

The branch is `feature/learnbridge-v1`; version 1.0.1 appears beneath the LearnBridge header, including onboarding. This project uses Expo SDK 55, not SDK 58. Use the matching Android Expo Go client from https://expo.dev/go or a standalone preview APK. A new QR code cannot fix an incompatible Expo Go installation.

## Update safely (Windows PowerShell)

Stop older Metro terminals with Ctrl+C. In the existing repo run:

```powershell
git status
git switch feature/learnbridge-v1
git pull --ff-only origin feature/learnbridge-v1
git log -1 --oneline
npm install
npx expo-doctor
npm run check
npm run phone:lan
```

If Git reports local changes, preserve or stash them before pulling; do not discard data. Install the SDK 55 Expo Go build if needed (uninstalling Expo Go or clearing its app data can delete local learning records). Do not upgrade Expo with an unrelated install. Scan the QR inside Expo Go on Android. On a successful load look for v1.0.1, the New in this version section, and the Labs tab. Use the Topics tab for the searchable catalog; Home has assessment history.

## Network

Keep phone and computer on the same trusted Wi-Fi. Copy the IP and port from Metro's exp:// address and open http://<IP>:8081/status in Chrome on the phone. The response should be packager-status:running. If unreachable check VPN, network isolation and Windows Firewall Node.js access on the private network only. Do not disable the firewall. The launch scripts request port 8081; if another server is using that port, stop the old server first rather than accepting a different port for USB.

Try `npm run phone:tunnel` if LAN is blocked. @expo/ngrok is installed locally for SDK 55. Tunnel uses a public third-party URL, so use it only for development; the package still requires internet and its service may be unavailable.

## USB fallback (no Wi-Fi or tunnel required)

Install Android SDK Platform Tools (https://developer.android.com/tools/releases/platform-tools), add adb to PATH, enable USB debugging in Android Developer options, connect the phone with a data cable and accept the RSA prompt on your own computer.

```powershell
adb devices
adb reverse tcp:8081 tcp:8081
npm run phone:usb
```

In another terminal once Metro is ready (exactly one authorized Android device connected):

```powershell
adb shell am start -a android.intent.action.VIEW -d "exp://127.0.0.1:8081" -p host.exp.exponent
```

This opens the matching installed Expo Go app without scanning a QR. If it fails, check adb devices, SDK compatibility, the Metro log and Expo Go's View error log. Disable USB debugging after testing if no longer needed.

## Standalone APK (no Metro or Expo Go after installation)

The preview EAS profile already produces an Android APK:

```powershell
npx eas-cli@latest login
npx eas-cli@latest build:configure
npx eas-cli@latest build --platform android --profile preview
```

Use your own Expo account and follow its signing setup. Open the build artifact link on the phone, install the APK and launch LearnBridge. This is a separate Android installation and Expo Go learning data does not automatically transfer.

Official references: https://docs.expo.dev/troubleshooting/expo-go-version-mismatch/ ; https://docs.expo.dev/troubleshooting/development-server-connection/ ; https://reactnative.dev/docs/running-on-device ; https://docs.expo.dev/build-reference/apk/
