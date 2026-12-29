# Android App Integration & Release APK Build Guide

The project uses **Capacitor 7** with the native Android project located in `android/`.

## Prerequisites for Building an APK
1. **Java JDK 17** or **JDK 21** (required by Android Gradle Plugin 8+ / Capacitor 7).
   - Note: JDK 1.8 is too old for Capacitor 7 Gradle builds.
2. **Android Studio** (includes Android SDK, Build-Tools, and Platform-Tools).
3. Set environment variables:
   - `JAVA_HOME` → path to JDK 17/21
   - `ANDROID_HOME` → path to Android SDK (e.g. `C:\Users\admin\AppData\Local\Android\Sdk`)

## Syncing Changes to Android
Whenever you update the React app or `.env`:
```bash
npm run build
npx cap sync android
```
(Or shortcut: `npm run cap:sync`)

## Portrait Orientation & Voice (TTS) Configuration
In `android/app/src/main/AndroidManifest.xml`, ensure:
1. `<activity ... android:screenOrientation="portrait" ...>` locks the app in portrait orientation.
2. `<queries>` includes the TTS service intent for Android 11+ voice discovery:
   ```xml
   <queries>
     <intent>
       <action android:name="android.intent.action.TTS_SERVICE" />
     </intent>
   </queries>
   ```
3. `<uses-permission android:name="android.permission.INTERNET" />` is present (included by default).

## Testing Telugu & English Voice on Android
1. Open **Android Settings → Accessibility / System → Text-to-speech output → Google Speech Services → Install voice data**.
2. Download **Telugu (India)** and **English (India)** voice packs.
3. Open the Tambola app → tap **Voice Settings** → tap **Test Voice — Number 25 (ఇరవై ఐదు)**.
4. If Telugu voice is not installed, the app automatically falls back gracefully without crashing and still displays Telugu text prominently.

## Building Debug APK
```bash
npx cap open android
# Or from CLI inside android/:
cd android
./gradlew assembleDebug
# Output: android/app/build/outputs/apk/debug/app-debug.apk
```

## Building Signed Release APK
1. Generate an upload keystore (keep it secret & out of Git!):
   ```bash
   keytool -genkey -v -keystore tambola-release.keystore -alias tambola -keyalg RSA -keysize 2048 -validity 10000
   ```
2. Open `android/` in Android Studio → **Build → Generate Signed Bundle / APK → APK**.
3. Select `tambola-release.keystore`, enter credentials, select `release` build variant.
4. Signed APK output: `android/app/build/outputs/apk/release/app-release.apk`.
