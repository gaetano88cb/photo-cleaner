# Photo Cleaner

An iPhone app for cleaning up your photo library one swipe at a time. Swipe right to keep a photo, swipe left to mark it for deletion, then review everything you marked and delete it in one go.

Built with **React Native**, **Expo** and **TypeScript**.

> Status: early development. The swipe screen works; browsing by month and the review screen are next.

## Features

- Swipe through your library: right to keep, left to delete, up to skip (or use the buttons)
- A colored frame and stamp on the photo, and the matching button lighting up, show which choice you're about to make
- Skipped photos stay unmarked and come back after the rest
- Undo, up to the last 100 choices (skips included)
- Your choices are saved on the phone, so photos you've already sorted are skipped next time

## Planned

- Browse by month, and filter photos, videos and screenshots
- Review screen to unmark anything before deleting all marked photos at once (deleted photos go to the iOS "Recently Deleted" album)

## Tech stack

- [Expo](https://expo.dev) SDK 58 with [Expo Router](https://docs.expo.dev/router/introduction/)
- React Native 0.88, React 19, TypeScript (strict)
- `expo-media-library` (new `Query`/`Asset` API), Reanimated 4 and Gesture Handler 3 for the swipe
- ESLint (`eslint-config-expo`) and Prettier
- Jest (`jest-expo`) unit tests
- GitHub Actions CI: type check, lint, format check and tests on every push

## Getting started

Requirements: macOS, [Node.js 22 LTS](https://nodejs.org), and an iPhone.

```bash
npm install
npm start
```

Then scan the QR code with the iPhone camera to open the app in [Expo Go](https://apps.apple.com/app/expo-go/id982107779).

Full photo library access (needed for deleting) will need a development build, which is built locally with Xcode:

```bash
npx expo run:ios --device
```

## Scripts

| Command             | What it does                             |
| ------------------- | ---------------------------------------- |
| `npm start`         | Start the Expo dev server                |
| `npm run typecheck` | Type check with `tsc`                    |
| `npm run lint`      | Lint with ESLint                         |
| `npm run format`    | Format all files with Prettier           |
| `npm test`          | Run unit tests                           |
| `npm run check`     | Type check, lint, format check and tests |

## License

MIT
