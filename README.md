# Photo Cleaner

An iPhone (and Mac) app for cleaning up your photo library one swipe at a time. Swipe right to keep, left to mark for deletion, up to skip. When you're done, review everything you marked and delete it in one go.

Built with **React Native**, **Expo** and **TypeScript**.

<!--
  Screenshots and demo: add files to docs/ and uncomment.
  <p align="center">
    <img src="docs/demo.gif" width="280" alt="Swiping through photos" />
    <img src="docs/review.png" width="280" alt="Review screen" />
  </p>
-->

## Features

- **Dashboard:** opens on your progress: how much is sorted, how many photos are kept, marked for deletion, skipped or not seen yet, and what's left per type. Tap any number to see those photos
- **Swipe to sort:** right to keep, left to delete, up to skip, or use the buttons
- **Clear feedback:** while you drag, the photo gets a tinted veil, a colored frame and a KEEP / DELETE / SKIP stamp, and the matching button lights up. Tapping a button plays the same animation
- **Undo** for the last 100 choices, skips included
- **Resume anytime:** choices are saved on the phone, so sorted items are skipped next time and skipped ones come back after the rest
- **Photos, videos and screenshots:** videos play muted on the card
- **Browse your choices:** grids of kept and skipped photos, where a tap marks one for deletion
- **Filters:** by type and by month, with how many items are left to sort in each month
- **Safe deletion:** nothing is deleted while swiping. The review screen shows everything marked, lets you keep anything you changed your mind about, then deletes the rest at once. iOS asks to confirm, and items stay in Recently Deleted for 30 days
- **Keyboard shortcuts:** → keep, ← delete, ↑ skip, ⌘Z undo, on Mac or with a keyboard on iPhone and iPad (a small local Expo module in Swift, `modules/keyboard-shortcuts`)
- **Speaks your language:** English and Italian, following the phone's language (or the one picked for the app in Settings). Numbers, month names and plurals follow the locale too
- **Private:** everything happens on the device. No accounts, no network calls

## Tech stack

| Area          | Choice                                                                                                            |
| ------------- | ----------------------------------------------------------------------------------------------------------------- |
| Framework     | [Expo](https://expo.dev) SDK 58, React Native 0.88, React 19, TypeScript (strict)                                 |
| Navigation    | [Expo Router](https://docs.expo.dev/router/introduction/) (file-based, `src/app`)                                 |
| Photo library | `expo-media-library` with its new `Query` / `Asset` API                                                           |
| Images, video | `expo-image` (loads `ph://` assets at display size), `expo-video`                                                 |
| Gestures      | Gesture Handler 3 (`usePanGesture`) and Reanimated 4 shared values, running on the UI thread                      |
| Storage       | AsyncStorage                                                                                                      |
| Languages     | `expo-localization` plus a small typed dictionary (`src/i18n`), `Intl` for numbers, dates and plurals             |
| Quality       | ESLint (`eslint-config-expo`, React Compiler rules), Prettier, Jest, React Native Testing Library, GitHub Actions |

## Architecture

The app is split in two layers, so the sorting logic can be reused by other apps (a Mac version is being explored) and tested without a phone.

```
src/app, src/components,     React Native UI: screens, gestures, React state
src/hooks, src/state
      │
      ├──► src/core          Plain TypeScript: every sorting rule, and the ports it needs
      │       ▲
      │       │ implements
      └──► src/platform      Expo adapters: expo-media-library, AsyncStorage
```

- **`src/core`** holds every rule about sorting a library: keep / delete / skip / undo (`marksReducer`), the order photos are shown in, filters by type and month, dashboard stats, saving marks, and checking which items a delete really removed. It is plain TypeScript with no React, React Native or Expo import. Its public API is `src/core/index.ts`.
- **Ports** (`src/core/ports.ts`) are the two things the core needs from a platform: a `PhotoLibrary` (load items, request a delete, check an item exists) and a `KeyValueStore`. The core receives them as arguments, so it never knows which phone, OS or storage it runs on.
- **`src/platform`** implements the ports for the iPhone app with `expo-media-library` and AsyncStorage, and wires them together in `src/platform/index.ts`. A Mac app would replace only this folder and the UI.
- **The boundary is enforced, not just a convention.** An ESLint rule fails the build if anything in `src/core` imports a package or app code, or if app code reaches into core files instead of its public API. `npm run typecheck:core` type checks the core on its own with only the standard ES2022 library, so even a stray `console`, `process` or `document` is an error.
- **Tests use fakes, not mocks.** `src/core/testing/fakes.ts` has in-memory versions of both ports, so the core is tested end to end (for example a delete where Photos keeps some items, or the user cancels) without any native module.

**Why a folder and not a separate package?** A workspace package (`packages/core`) would give the same separation, but also its own `package.json`, build step and Metro workspace setup, for a single consumer. A folder with an enforced boundary shows the same design with none of that overhead, and moving it into a package later is a mechanical change once a second app exists.

### Inside the iPhone app

- **The swipe runs on the UI thread.** The card's position lives in Reanimated shared values updated by the pan gesture. The card also writes how close each action is (0 to 1) into shared values the buttons read, so the frame, veil, stamp and buttons stay in sync without React re-renders.
- **Loading is cheap.** The library is read once with `Query.exeForMetadata()`, which returns ids, dates, media types and subtypes without touching files. Images are drawn by `expo-image` straight from Photos at the size they're shown.
- **Deletion is verified.** Photos can accept a delete request and still keep some items. After deleting, the core checks which items are really gone and only clears those. Anything left stays marked, and the user sees a message.

```
src/
├── core/                Platform-free logic (see above), with its tests
├── platform/            Expo implementations of the core's ports
├── app/                 Screens (Expo Router): dashboard, swipe, filters, review
├── components/          SwipeCard, ActionBar, MediaView, ...
├── hooks/               useLibrary (permissions + loading), useMarks (reducer + saving)
├── state/               LibraryContext shared by all screens
├── i18n/                Texts in every language, and the translator that follows the device language
└── theme/               Colors and fonts
```

## Languages

The app follows the phone's language: iOS gives the list of preferred languages, and the first one the app has wins (someone who prefers French, then Italian, gets Italian). With none, it uses English. On iOS each app can also have its own language, in **Settings → Photo Cleaner → Language**.

- **Texts** live in `src/i18n/messages/`, one file per language. English (`en.ts`) is the source and the fallback.
- **Type safe.** Every language has the type of the English file, so a missing or extra key is a compile error. `t('swipe.progress', { sorted, total })` only takes keys that exist and asks for exactly the `{placeholders}` the text uses (read from the English text with template literal types).
- **Plurals** are objects such as `{ one: 'Delete {count} item', other: 'Delete {count} items' }`, picked by `count` with `Intl.PluralRules`, so languages with more forms (Polish `few` and `many`) just add them.
- **Numbers and months** are formatted with `Intl` for the device locale (`1,200` in English, `34.000` in Italian, `Marzo 2026`).
- **The core has no text.** `src/core` returns data (a media type, a month key like `2026-03`); `src/i18n/labels.ts` turns it into words.
- **Native texts:** the Photos permission prompt is translated through `locales/<code>.json` (Info.plist strings), and the Mac keyboard shortcut titles come from the same dictionary.
- **Tests** check that every language has the same keys and placeholders as English and every plural form its grammar needs.

To add a language, for example German:

1. Copy `src/i18n/messages/en.ts` to `de.ts`, translate it, and add it to `MESSAGES` in `src/i18n/messages.ts`.
2. Add `locales/de.json` with the permission text, and `"de"` to `locales` and to `supportedLocales` (the `expo-localization` plugin) in `app.json`.
3. Run `npm test`, then rebuild the app (the permission text is native).

## Getting started

Requirements: a Mac with [Xcode](https://apps.apple.com/app/xcode/id497799835) (open it once to accept the license and install the iOS platform), [Node.js 22 LTS](https://nodejs.org), and an iPhone. A free Apple account is enough: no paid developer program needed.

```bash
git clone https://github.com/gaetano88cb/photo-cleaner.git
cd photo-cleaner
npm install
```

`npm install` also applies the small fixes in `patches/` (via `patch-package`).

### Try it in development

```bash
npx expo start --tunnel ngrok
```

Scan the QR code with the iPhone camera to open the app in [Expo Go](https://apps.apple.com/app/expo-go/id982107779). Code changes show up as soon as you save. Everything works in Expo Go except the keyboard shortcuts (a custom native module) and the app icon; a build (below) has both.

## Building the app

Two scripts build a standalone Release app, with the JavaScript bundled in, so no dev server is needed to run it.

| Command                                      | What it builds                                                  |
| -------------------------------------------- | --------------------------------------------------------------- |
| `npm run build:ios` (`scripts/build-ios.sh`) | iPhone app, installed on the iPhone connected by cable          |
| `npm run build:mac` (`scripts/build-mac.sh`) | Mac app (Mac Catalyst), installed in `/Applications` and opened |

The native project in `ios/` is generated, never edited by hand (it is in `.gitignore`). iPhone and Mac use the same `ios/` folder with different settings, so **each script regenerates it** with `npx expo prebuild --clean` before building. You can run them one after the other in any order.

### iPhone

1. Connect the iPhone with a cable, unlock it and tap "Trust This Computer".
2. On the iPhone, turn on **Settings → Privacy & Security → Developer Mode** (it restarts).
3. Build and install:

   ```bash
   npm run build:ios                      # pick the iPhone from a list
   npm run build:ios -- "iPhone 16"       # or name it (device name or UDID)
   ```

   The first time, choose your personal team when asked.

4. The first time it opens, iOS blocks the app: go to **Settings → General → VPN & Device Management**, tap your Apple account and trust it.

With a free Apple account the signature lasts **7 days**. When the app stops opening, run `npm run build:ios` again: your choices are kept.

What the script runs:

```bash
npx expo prebuild -p ios --clean
npx expo run:ios --device --configuration Release
```

### Mac (Mac Catalyst, experimental)

The same codebase builds as a native Mac app. A config plugin (`plugins/withMacCatalyst.js`) turns Catalyst on only when `MAC_CATALYST=1` is set, so the iPhone build is unchanged. It enables the Catalyst destination with ad-hoc signing ("Sign to Run Locally", no Apple account needed), raises pod deployment targets for Xcode 27 and builds React Native from source, so the first build takes a while.

```bash
npm run build:mac                  # build, install in /Applications and open
npm run build:mac -- --no-install  # build only, the app stays in ios/build
```

The first time, macOS asks for access to Photos. What the script runs:

```bash
MAC_CATALYST=1 npx expo prebuild -p ios --clean
xcodebuild -workspace ios/PhotoCleaner.xcworkspace -scheme PhotoCleaner \
  -configuration Release -destination 'platform=macOS,arch=arm64,variant=Mac Catalyst' \
  -derivedDataPath ios/build build
APP=ios/build/Build/Products/Release-maccatalyst/PhotoCleaner.app
# Re-sign the prebuilt frameworks (signed by Expo and Meta) ad hoc, and the app without
# library validation, or macOS refuses to load them and the app quits at launch.
find "$APP/Contents/Frameworks" -depth -name '*.framework' -exec codesign --force --sign - {} \;
codesign --force --sign - --entitlements scripts/mac-local.entitlements "$APP"
cp -R "$APP" /Applications/
```

You can also open `ios/PhotoCleaner.xcworkspace` in Xcode after the prebuild step and run on "My Mac (Mac Catalyst)".

### Debug builds

Both scripts take `CONFIGURATION=Debug` (for example `CONFIGURATION=Debug npm run build:mac`). A Debug app loads its JavaScript from the dev server, so keep `npx expo start` running.

## Scripts

| Command             | What it does                               |
| ------------------- | ------------------------------------------ |
| `npm start`         | Start the Expo dev server                  |
| `npm run build:ios` | Build and install the iPhone app           |
| `npm run build:mac` | Build and install the Mac app              |
| `npm test`          | Run the tests                              |
| `npm run typecheck` | Type check the app and the core on its own |
| `npm run lint`      | Lint with ESLint                           |
| `npm run format`    | Format all files with Prettier             |
| `npm run check`     | Type check, lint, format check and tests   |

## Tests

- **Core:** the marks reducer, queue order, dashboard stats, filters, month grouping, saving marks and verified deletion, all against in-memory fakes
- **Platform:** media type detection from `expo-media-library` metadata and the image cache settings
- **Hooks:** `useMarks` saving to and restoring from storage
- **Languages:** the same keys, placeholders and plural forms in every language, picking the device language, plurals, number and month formatting
- **Components:** the action buttons, the dashboard's stats and links, and the review screen's keep / delete flow, including when Photos doesn't delete everything and when the user cancels

## License

MIT
