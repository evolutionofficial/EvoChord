// Run in CI after `npx cap add android`: puts the app's icons, version and signing into the generated android/ project.
// (android/ is not kept in git; everything it needs from us is here, in capacitor.config.json and in android-res/.)
import { readFileSync, writeFileSync, cpSync, existsSync, rmSync } from 'node:fs';

const cfg = JSON.parse(readFileSync('capacitor.config.json', 'utf8'));
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const ver = (readFileSync('www/app.js', 'utf8').match(/const APP_VER='(\d+)'/) || [])[1];
if (!ver) throw new Error('APP_VER not found in www/app.js');
const base = 'android/app/src/main/res';
if (!existsSync(base)) throw new Error('android/ is missing: run `npx cap add android` first');

// icons and splash backgrounds; the template's vector icon parts would win over our PNGs, so they go
cpSync('android-res/res', base, { recursive: true });
rmSync(base + '/drawable-v24/ic_launcher_foreground.xml', { force: true });
rmSync(base + '/drawable/ic_launcher_background.xml', { force: true });

// version: versionCode follows APP_VER (it goes up with every build), versionName = major.minor.APP_VER
const [maj, min] = pkg.version.split('.');
let g = readFileSync('android/app/build.gradle', 'utf8');
g = g.replace(/versionCode \d+/, 'versionCode ' + ver).replace(/versionName "[^"]*"/, `versionName "${maj}.${min}.${ver}"`);

// signing: only when CI provides the keystore, otherwise the build stays debug-signed
if (process.env.ANDROID_KEYSTORE && !/signingConfigs\s*\{/.test(g)) {
  g = g.replace(/\n(\s*)buildTypes \{/, `
$1signingConfigs {
$1    release {
$1        storeFile file(System.getenv('ANDROID_KEYSTORE'))
$1        storePassword System.getenv('ANDROID_KEYSTORE_PASSWORD')
$1        keyAlias System.getenv('ANDROID_KEY_ALIAS')
$1        keyPassword System.getenv('ANDROID_KEY_PASSWORD')
$1    }
$1}
$1buildTypes {`);
  g = g.replace(/(buildTypes \{\s*release \{\s*\n)/, '$1            signingConfig signingConfigs.release\n');
}
writeFileSync('android/app/build.gradle', g);

// splash: dark background and the app glyph on Android 12+, like the icon
let st = readFileSync(base + '/values/styles.xml', 'utf8');
if (!st.includes('windowSplashScreenBackground'))
  st = st.replace(/(<style name="AppTheme.NoActionBarLaunch"[^>]*>)/, '$1\n        <item name="windowSplashScreenBackground">@color/ic_launcher_background</item>\n        <item name="windowSplashScreenAnimatedIcon">@mipmap/ic_launcher_foreground</item>');
writeFileSync(base + '/values/styles.xml', st);
console.log(`android project ready: ${cfg.appId} version ${maj}.${min}.${ver} (code ${ver})${process.env.ANDROID_KEYSTORE ? ', release-signed' : ', debug-signed'}`);
