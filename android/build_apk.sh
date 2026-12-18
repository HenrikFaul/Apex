#!/usr/bin/env bash
# APEX Motorsport — APK build Gradle nélkül:
# aapt2 (erőforrás+manifest+assets) -> javac -> d8 (dex) -> zipalign -> apksigner.
#
# Használat:  ./build_apk.sh
# A játék forrása alapból: ../apex-motorsport/  (GAME_SRC környezeti változóval felülírható)
# Ha ott még nincs index.html, egyértelműen jelölt TESZT-oldallal épít.
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
GAME_SRC="${GAME_SRC:-$PROJECT_DIR/../apex-motorsport}"
TOOLCHAIN="${TOOLCHAIN:-$HOME/workspace/android-toolchain}"
export JAVA_HOME="${JAVA_HOME:-$TOOLCHAIN/jdk17}"
export ANDROID_HOME="${ANDROID_HOME:-$TOOLCHAIN/android-sdk}"
export PATH="$JAVA_HOME/bin:$PATH"

BT="$ANDROID_HOME/build-tools/34.0.0"
ANDROID_JAR="$ANDROID_HOME/platforms/android-34/android.jar"
BUILD_DIR="$PROJECT_DIR/build"
OUT_DIR="$PROJECT_DIR/out"
APK_OUT="$OUT_DIR/apex-motorsport.apk"
KEYSTORE="$PROJECT_DIR/debug.keystore"

for tool in "$BT/aapt2" "$BT/d8" "$BT/zipalign" "$BT/apksigner" "$ANDROID_JAR" "$JAVA_HOME/bin/javac"; do
  if [ ! -e "$tool" ]; then
    echo "HIBA: hiányzik: $tool" >&2
    echo "Toolchain telepítés: lásd README.md (Temurin JDK 17 + Android SDK 34)." >&2
    exit 1
  fi
done

echo "== APEX Motorsport APK build =="
echo "Játék forrása: $GAME_SRC"

# --- 1. Játék bemásolása assets/game alá -----------------------------------
rm -rf "$PROJECT_DIR/assets/game"
mkdir -p "$PROJECT_DIR/assets/game"
if [ -f "$GAME_SRC/index.html" ]; then
  cp -R --no-preserve=ownership "$GAME_SRC/." "$PROJECT_DIR/assets/game/"
  echo "Tartalom: VALÓDI JÁTÉK ($(du -sh "$PROJECT_DIR/assets/game" | cut -f1))"
else
  cp -R --no-preserve=ownership "$PROJECT_DIR/placeholder/." "$PROJECT_DIR/assets/game/"
  echo "Tartalom: TESZT-OLDAL (a játék index.html-je még nem készült el: $GAME_SRC/index.html)"
fi

# --- 2. Ikonok (ha hiányoznak) ----------------------------------------------
if [ ! -f "$PROJECT_DIR/res/mipmap-xxxhdpi/ic_launcher.png" ]; then
  python3 "$PROJECT_DIR/tools/make_icons.py"
fi

# --- 3. Erőforrások fordítása + APK linkelése -------------------------------
rm -rf "$BUILD_DIR"
mkdir -p "$BUILD_DIR/classes" "$BUILD_DIR/dex" "$OUT_DIR"

"$BT/aapt2" compile --dir "$PROJECT_DIR/res" -o "$BUILD_DIR/compiled_res.zip"

"$BT/aapt2" link \
  -o "$BUILD_DIR/unsigned.apk" \
  -I "$ANDROID_JAR" \
  --manifest "$PROJECT_DIR/AndroidManifest.xml" \
  -A "$PROJECT_DIR/assets" \
  --min-sdk-version 26 \
  --target-sdk-version 34 \
  --version-code 1 \
  --version-name 1.0 \
  "$BUILD_DIR/compiled_res.zip"

# --- 4. Java fordítás + dex --------------------------------------------------
find "$PROJECT_DIR/src" -name '*.java' > "$BUILD_DIR/sources.txt"
javac -source 8 -target 8 -encoding UTF-8 \
  -bootclasspath "$ANDROID_JAR" \
  -d "$BUILD_DIR/classes" \
  @"$BUILD_DIR/sources.txt"

# shellcheck disable=SC2046
"$BT/d8" --lib "$ANDROID_JAR" --min-api 26 \
  --output "$BUILD_DIR/dex" \
  $(find "$BUILD_DIR/classes" -name '*.class')

# classes.dex beillesztése az APK-ba (zip gyökerébe)
python3 - "$BUILD_DIR/unsigned.apk" "$BUILD_DIR/dex/classes.dex" <<'PY'
import sys, zipfile
apk, dex = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(apk, "a", zipfile.ZIP_DEFLATED) as z:
    z.write(dex, "classes.dex")
print("classes.dex hozzáadva")
PY

# --- 5. Igazítás + aláírás (debug kulcs) -------------------------------------
"$BT/zipalign" -f -p 4 "$BUILD_DIR/unsigned.apk" "$BUILD_DIR/aligned.apk"

if [ ! -f "$KEYSTORE" ]; then
  echo "Debug kulcstár generálása: $KEYSTORE"
  keytool -genkeypair -v \
    -keystore "$KEYSTORE" -storepass android -keypass android \
    -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=Android Debug,O=APEX Motorsport,C=HU" >/dev/null
fi

"$BT/apksigner" sign \
  --ks "$KEYSTORE" --ks-pass pass:android --key-pass pass:android \
  --ks-key-alias androiddebugkey \
  --v4-signing-enabled false \
  --out "$APK_OUT" \
  "$BUILD_DIR/aligned.apk"

# --- 6. Ellenőrzés + összegzés ------------------------------------------------
"$BT/apksigner" verify --verbose "$APK_OUT" > "$BUILD_DIR/verify.txt"
head -5 "$BUILD_DIR/verify.txt"
echo
"$BT/aapt2" dump badging "$APK_OUT" > "$BUILD_DIR/badging.txt"
head -6 "$BUILD_DIR/badging.txt"
echo
echo "APK:      $APK_OUT"
echo "Méret:    $(du -h "$APK_OUT" | cut -f1) ($(stat -c%s "$APK_OUT") bájt)"
echo "SHA-256:  $(sha256sum "$APK_OUT" | cut -d' ' -f1)"
