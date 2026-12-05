#!/usr/bin/env bash
# Build a test APK directly with the Android SDK, without Gradle.
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
sdk="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
: "${sdk:?Set ANDROID_HOME or ANDROID_SDK_ROOT}"
bt="$sdk/build-tools/35.0.0"
platform="$sdk/platforms/android-36/android.jar"
src="$root/app/src/main"
work="$root/build/native"
mkdir -p "$work"
rm -rf "$work/generated" "$work/classes" "$work/dex"
mkdir -p "$work"/{generated,classes,dex,tmp}
export TMPDIR="$work/tmp"

sed 's/<manifest xmlns:android=/<manifest package="de.pkwtransportnrw.tracker" xmlns:android=/' \
  "$src/AndroidManifest.xml" > "$work/AndroidManifest.xml"
"$bt/aapt2" compile --dir "$src/res" -o "$work/compiled.zip"
"$bt/aapt2" link -I "$platform" --manifest "$work/AndroidManifest.xml" \
  --min-sdk-version 26 --target-sdk-version 36 --version-code 1 --version-name 0.1.0 \
  --java "$work/generated" -o "$work/resources.apk" "$work/compiled.zip"
find "$src/java" "$work/generated" -name '*.java' -print > "$work/sources.txt"
javac --release 17 -encoding UTF-8 -classpath "$platform" \
  -d "$work/classes" @"$work/sources.txt"
jar cf "$work/classes.jar" -C "$work/classes" .
"$bt/d8" --min-api 26 --lib "$platform" --output "$work/dex" "$work/classes.jar"
cp "$work/resources.apk" "$work/unsigned.apk"
zip -j -q "$work/unsigned.apk" "$work/dex/classes.dex"
"$bt/zipalign" -f -p 4 "$work/unsigned.apk" "$work/aligned.apk"

if [[ ! -f "$work/debug.keystore" ]]; then
  keytool -genkeypair -keystore "$work/debug.keystore" -storepass android \
    -alias androiddebugkey -keypass android -dname 'CN=Android Debug,O=Android,C=US' \
    -keyalg RSA -keysize 2048 -validity 10000
fi

apk="$work/PKW-Transport-Tracker-v0.1.0-debug.apk"
"$bt/apksigner" sign --ks "$work/debug.keystore" --ks-key-alias androiddebugkey \
  --ks-pass pass:android --key-pass pass:android --out "$apk" "$work/aligned.apk"
"$bt/apksigner" verify --verbose "$apk"
"$bt/zipalign" -c -p 4 "$apk"
echo "Test APK: $apk"
