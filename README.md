# Photo Cleaner

An iPhone app for cleaning up your photo library one swipe at a time. Swipe right to keep a photo, swipe left to mark it for deletion, then review everything you marked and delete it in one go.

Built with **React Native**, **Expo** and **TypeScript**.

> Status: sorting, filters and review with batch delete work. Polish (more tests, demo GIF) is next.

## Features

- Swipe through your library: right to keep, left to delete, up to skip (or use the buttons)
- A colored frame and stamp on the photo, and the matching button lighting up, show which choice you're about to make
- Skipped photos stay unmarked and come back after the rest
- Undo, up to the last 100 choices (skips included)
- Your choices are saved on the phone, so photos you've already sorted are skipped next time
- Photos, videos (playing muted on the card) and screenshots
- Filter by type and by month, with how many items are left to sort in each month
- Review screen: tap to keep anything you changed your mind about, then delete everything marked in one go. iOS asks to confirm, and deleted items stay in "Recently Deleted" for 30 days

## Tech stack

- [Expo](https://expo.dev) SDK 58 with [Expo Router](https://docs.expo.dev/router/introduction/)
- React Native 0.88, React 19, TypeScript (strict)
- `expo-media-library` (new `Query`/`Asset` API), `expo-image` (`ph://` thumbnails), `expo-video`, Reanimated 4 and Gesture Handler 3 for the swipe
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
