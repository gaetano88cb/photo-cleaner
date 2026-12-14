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
└── theme/               Colors and fonts
```

## Getting started

Requirements: macOS with Xcode, [Node.js 22 LTS](https://nodejs.org), an iPhone with [Expo Go](https://apps.apple.com/app/expo-go/id982107779).

```bash
npm install
npx expo start --tunnel ngrok
```

Scan the QR code with the iPhone camera. To install it as a standalone app with Xcode:

```bash
npx expo run:ios --device
```

### Mac (experimental)

The same codebase builds as a native Mac Catalyst app. A config plugin (`plugins/withMacCatalyst.js`) turns it on only when asked, so the iPhone build is unchanged. It enables the Catalyst destination with ad-hoc signing, raises pod deployment targets for Xcode 27 and builds React Native from source. Two small Catalyst fixes for react-native-screens and Reanimated live in `patches/` and are applied by `npm install`.

```bash
MAC_CATALYST=1 npx expo prebuild -p ios --clean
xcodebuild -workspace ios/PhotoCleaner.xcworkspace -scheme PhotoCleaner \
  -configuration Debug -destination 'platform=macOS,variant=Mac Catalyst' \
  -derivedDataPath ios/build build
npx expo start   # keep running, then in another terminal:
open ios/build/Build/Products/Debug-maccatalyst/PhotoCleaner.app
```

Or open `ios/PhotoCleaner.xcworkspace` in Xcode and run on "My Mac (Mac Catalyst)". The app is signed ad-hoc, so no Apple developer account is needed.

## Scripts

| Command             | What it does                               |
| ------------------- | ------------------------------------------ |
| `npm start`         | Start the Expo dev server                  |
| `npm test`          | Run the tests                              |
| `npm run typecheck` | Type check the app and the core on its own |
| `npm run lint`      | Lint with ESLint                           |
| `npm run format`    | Format all files with Prettier             |
| `npm run check`     | Type check, lint, format check and tests   |

## Tests

- **Core:** the marks reducer, queue order, dashboard stats, filters, month grouping, saving marks and verified deletion, all against in-memory fakes
- **Platform:** media type detection from `expo-media-library` metadata and the image cache settings
- **Hooks:** `useMarks` saving to and restoring from storage
- **Components:** the action buttons, the dashboard's stats and links, and the review screen's keep / delete flow, including when Photos doesn't delete everything and when the user cancels

## License

MIT
