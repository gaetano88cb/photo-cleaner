#!/usr/bin/env bash
#
# Builds Photo Cleaner as a Mac app (Mac Catalyst) and installs it in /Applications.
#
#   ./scripts/build-mac.sh                    Release build, installed in /Applications and opened
#   ./scripts/build-mac.sh --no-install       Release build only, left in ios/build
#   CONFIGURATION=Debug ./scripts/build-mac.sh   Debug build (needs `npx expo start` running)
#
# The iPhone and Mac builds share the ios/ folder, so this always regenerates it for Mac first.
# The app is signed ad hoc ("Sign to Run Locally"), so no Apple developer account is needed.
set -euo pipefail

cd "$(dirname "$0")/.."

CONFIGURATION="${CONFIGURATION:-Release}"
INSTALL=1
for arg in "$@"; do
  case "$arg" in
    --no-install) INSTALL=0 ;;
    *)
      echo "error: unknown option $arg" >&2
      exit 1
      ;;
  esac
done

if [[ "$(uname)" != "Darwin" ]] || ! command -v xcodebuild >/dev/null; then
  echo "error: building for Mac needs a Mac with Xcode installed." >&2
  exit 1
fi

if [[ ! -d node_modules ]]; then
  echo "==> Installing dependencies"
  npm install
fi

echo "==> Generating the Mac Catalyst project (ios/)"
MAC_CATALYST=1 npx expo prebuild -p ios --clean

echo "==> Building ($CONFIGURATION). The first build takes a while: React Native builds from source."
xcodebuild \
  -workspace ios/PhotoCleaner.xcworkspace \
  -scheme PhotoCleaner \
  -configuration "$CONFIGURATION" \
  -destination "platform=macOS,arch=$(uname -m),variant=Mac Catalyst" \
  -derivedDataPath ios/build \
  -quiet \
  build

APP="ios/build/Build/Products/$CONFIGURATION-maccatalyst/PhotoCleaner.app"
if [[ ! -d "$APP" ]]; then
  echo "error: the build finished but $APP is missing." >&2
  exit 1
fi

# Some frameworks come prebuilt and signed by their vendor (ExpoModulesJSI by Expo, Hermes by
# Meta), while the app is signed ad hoc. Xcode also turns on the hardened runtime, which forces
# library validation: macOS then refuses to load those frameworks ("different Team IDs") and the
# app quits at launch. So: sign every embedded framework ad hoc, then sign the app without the
# hardened runtime and with library validation off. Fine for an app that only runs on this Mac;
# a notarized app for other people would need a Developer ID certificate instead.
echo "==> Signing the app and its frameworks for this Mac"
while IFS= read -r -d '' framework; do
  codesign --force --sign - --timestamp=none "$framework"
done < <(find "$APP/Contents/Frameworks" -depth \( -name '*.framework' -o -name '*.dylib' \) -print0)
codesign --force --sign - --timestamp=none --entitlements scripts/mac-local.entitlements "$APP"
codesign --verify --deep --strict "$APP"

if [[ "$INSTALL" -eq 0 ]]; then
  echo "==> Done. The app is in $APP"
  exit 0
fi

echo "==> Installing in /Applications"
# Quit the old copy first, so it can be replaced.
pkill -x PhotoCleaner 2>/dev/null || true
rm -rf /Applications/PhotoCleaner.app
ditto "$APP" /Applications/PhotoCleaner.app

echo "==> Done. Opening Photo Cleaner."
open /Applications/PhotoCleaner.app
