#!/usr/bin/env bash
#
# Builds Photo Cleaner for iPhone and installs it on a phone connected by cable.
#
#   ./scripts/build-ios.sh                    Release build, pick the iPhone from a list
#   ./scripts/build-ios.sh "iPhone 16"        Release build on that device (name or UDID)
#   CONFIGURATION=Debug ./scripts/build-ios.sh   Debug build (needs `npx expo start` running)
#
# The iPhone and Mac builds share the ios/ folder, so this always regenerates it for iPhone
# first. A free Apple account signs the app for 7 days: run this again when it stops opening.
set -euo pipefail

cd "$(dirname "$0")/.."

CONFIGURATION="${CONFIGURATION:-Release}"

if [[ "$(uname)" != "Darwin" ]] || ! command -v xcodebuild >/dev/null; then
  echo "error: building for iPhone needs a Mac with Xcode installed." >&2
  exit 1
fi

if [[ ! -d node_modules ]]; then
  echo "==> Installing dependencies"
  npm install
fi

echo "==> Generating the iPhone project (ios/)"
# Without MAC_CATALYST, the config plugin leaves the project exactly as a normal iPhone app.
env -u MAC_CATALYST npx expo prebuild -p ios --clean

if [[ $# -gt 0 ]]; then
  device_args=(--device "$1")
else
  device_args=(--device)
fi

echo "==> Building ($CONFIGURATION) and installing on the iPhone"
npx expo run:ios "${device_args[@]}" --configuration "$CONFIGURATION"

echo "==> Done. Photo Cleaner is on the iPhone."
