# Scoundrel desktop

The Scoundrel tracker from [`scoundrel-v2`](../scoundrel-v2), packaged with [Tauri 2](https://v2.tauri.app) as an app for macOS, Windows and Linux. The app shows the same page as the website, so a change to `scoundrel-v2/index.html` reaches both.

## How it works

- `scripts/build-web.mjs` runs before every build. It copies `../scoundrel-v2` into `dist/`, leaving out notes and dotfiles. It also downloads the Google Fonts the page uses and points the page at the local copies, so the app looks the same offline and sends nothing to Google. A local build without a network keeps the web links and prints a warning. In CI that's an error.
- `src-tauri/` holds one window and one plugin. The dialog plugin stands in for `window.confirm()`, which does nothing in the macOS webview, so "New game" still asks before it ends a game. Its version of `confirm()` returns a promise, which is why the page awaits it.
- The page removes its Download box when `window.isTauri` is set.
- `app-icon.svg` is the icon source: the red 悪党 seal on paper, with the kanji stored as outlines.

## Run and build locally

You need Node 18 or later, Rust, and [Tauri's system dependencies](https://v2.tauri.app/start/prerequisites/) for your OS.

```sh
cd scoundrel-desktop
npm ci
npm run dev     # opens a debug build
npm run build   # installers land in src-tauri/target/release/bundle/
```

On a Mac, `npm run build` makes `Scoundrel.app` and a `.dmg` for that Mac's chip. The release uses a universal build, which needs both Rust targets:

```sh
rustup target add aarch64-apple-darwin x86_64-apple-darwin
npm run build -- --target universal-apple-darwin
```

Windows and Linux installers have to be built on those systems. CI does that for you.

## Releases

[`.github/workflows/scoundrel-desktop.yml`](../.github/workflows/scoundrel-desktop.yml) runs when a push to `mainline` changes `scoundrel-v2/index.html`, `scoundrel-v2/fonts/` or this folder. You can also start it from the Actions tab. It builds on macOS, Windows and Linux runners, replaces the files in the [`scoundrel-desktop` release](https://github.com/theroyakash/games/releases/tag/scoundrel-desktop), and moves that tag to the new commit.

The file names stay the same from build to build, so the links in the web app's Download box never break:

| File | Runs on |
| - | - |
| `Scoundrel-macOS-universal.dmg` | macOS 11 or later, Apple silicon and Intel |
| `Scoundrel-Windows-x64-setup.exe` | Windows 10 and 11, 64-bit |
| `Scoundrel-Linux-x86_64.AppImage` | 64-bit Linux |
| `Scoundrel-Linux-amd64.deb` | Debian and Ubuntu |

Each link has the form `https://github.com/theroyakash/games/releases/download/scoundrel-desktop/<file>`. The release also carries `SHA256SUMS.txt`.

To ship a new version number, change `version` in `src-tauri/Cargo.toml`. The release title and notes read it from there.

The builds aren't signed. On first launch macOS asks you to allow the app in System Settings, under Privacy & Security, and Windows SmartScreen needs "More info", then "Run anyway". Signing takes an Apple Developer ID and a Windows code signing certificate. Tauri's guides for [macOS](https://v2.tauri.app/distribute/sign/macos/) and [Windows](https://v2.tauri.app/distribute/sign/windows/) cover the setup.

## Fonts

The app bundles `Die Grotesk C` and `TRJN DaVinci` from `scoundrel-v2/fonts`. Font licences often treat apps separately from websites, so check that yours cover a desktop app. Martian Mono and Shippori Mincho B1 come from Google Fonts under the SIL Open Font License, which allows bundling.

## Icons

To change the icon, edit `app-icon.svg` and run `npx tauri icon app-icon.svg`. Then delete the files it adds that these bundles don't use: `src-tauri/icons/android/`, `src-tauri/icons/ios/`, `64x64.png`, `StoreLogo.png` and the `Square*Logo.png` files.
