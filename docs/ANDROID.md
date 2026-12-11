# Android app (APK)

The Android app is the same `www/` files that Cloudflare serves, wrapped with Capacitor. The files travel inside the APK, so the app also opens without internet.
The APK is built by GitHub, not on a computer: **Actions → Android APK → Run workflow**. When it finishes, the APK is under the run's **Artifacts**.
A tag such as `v0.1.10` also attaches it to a GitHub Release.

## What is where
- `capacitor.config.json`: app name and id (the id, `com.evolution.<app>`, must never change once people have installed the app).
- `android-res/`: launcher icons and splash screens, made from `www/icon-512.png` by `python3 tools/android-icons.py`. Run it again only when the icon changes.
- `tools/android-prepare.mjs`: puts icons, version and signing into the generated `android/` folder (not kept in git).
- `.github/workflows/android.yml`: the build.
- Version: `versionCode` follows `APP_VER` in `www/app.js`, so every build is newer than the last.

## Signing
The workflow signs with a key kept in four repository secrets: `ANDROID_KEYSTORE_B64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`.
Without them it makes a debug-signed APK: it installs, but an app signed with a different key cannot be updated over it (uninstall first).
**Keep a copy of the keystore file and its password somewhere safe, outside GitHub.** Without them an installed app can never be updated.

## Check on a real phone
- Install the APK (Android asks to allow installs from the file manager or browser).
- YouTube video inside the app (EvoBeat) and cloud sign-in need the internet; test both once, because a web view is not exactly a browser.
