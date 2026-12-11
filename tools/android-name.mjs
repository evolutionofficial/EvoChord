// Prints the APK file name without extension, e.g. EvoBeat-0.2.113
import { readFileSync } from 'node:fs';
const cfg = JSON.parse(readFileSync('capacitor.config.json', 'utf8'));
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const ver = (readFileSync('www/app.js', 'utf8').match(/const APP_VER='(\d+)'/) || [])[1];
const [maj, min] = pkg.version.split('.');
console.log(`${cfg.appName}-${maj}.${min}.${ver}`);
