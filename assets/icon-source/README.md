# App icon sources

Vector sources for the app icon. The PNGs in `assets/` are rendered from them:

| Source                     | Output                                    |
| -------------------------- | ----------------------------------------- |
| `icon-source.svg`          | `icon.png` (1024), `favicon.png` (48)     |
| `android-background.svg`   | `android-icon-background.png` (512)       |
| `android-foreground.svg`   | `android-icon-foreground.png` (512)       |
| `android-monochrome.svg`   | `android-icon-monochrome.png` (432)       |
| `splash.svg`               | `splash-icon.png` (1024)                  |

`icon.png` must stay opaque (iOS rejects icons with transparency). The Android foreground and monochrome layers keep the artwork inside the central 66% safe zone.
