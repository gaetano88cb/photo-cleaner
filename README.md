# Photo Cleaner

An iPhone app for cleaning up your photo library one swipe at a time. Swipe right to keep a photo, swipe left to mark it for deletion, then review everything you marked and delete it in one go.

Built with **React Native**, **Expo** and **TypeScript**.

> Status: early development. The project is set up; the swipe screen is next.

## Planned features

- Swipe through your library: right to keep, left to delete
- Undo the last swipe
- Skip photos you've already sorted
- Browse by month, and filter photos, videos and screenshots
- Review screen to unmark anything before deleting all marked photos at once (deleted photos go to the iOS "Recently Deleted" album)

## Tech stack

- [Expo](https://expo.dev) SDK 58 with [Expo Router](https://docs.expo.dev/router/introduction/)
- React Native 0.88, React 19, TypeScript (strict)
- ESLint (`eslint-config-expo`) and Prettier
- GitHub Actions CI: type check, lint and format check on every push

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

| Command             | What it does                      |
| ------------------- | --------------------------------- |
| `npm start`         | Start the Expo dev server         |
| `npm run typecheck` | Type check with `tsc`             |
| `npm run lint`      | Lint with ESLint                  |
| `npm run format`    | Format all files with Prettier    |
| `npm run check`     | Type check, lint and format check |

## License

MIT
