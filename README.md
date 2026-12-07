# Satania Archive for Android TV

**The Light and The Darkness**

Watch or listen to the meditations of the Satania Archive on your TV, with nothing but the remote control.

**[⬇ Download the latest version](https://github.com/sataniarch/satania-tv/releases/latest)** (look for `satania-archive-tv.apk`)

---

## What is this?

Satania Archive is a free app for Android TV, Google TV and Android TV boxes. It gives you the whole collection of Satania's meditations, mantras and chants in one place. Pick one with the remote, press OK, and it plays. You can watch it as a video or just listen to it with the screen dark, for example before sleep.

All recordings are streamed from the [Internet Archive](https://archive.org/details/satania_archive). The app has no account, no ads and no tracking. Your favorites and your place in each meditation stay on your own TV.

## What you can do

- **Browse everything.** Home shows what is new and your featured playlists. Archive lists every meditation. Playlists group them by theme.
- **Video or audio.** Switch at any time. In audio mode the picture is replaced by a calm screen that dims after a minute, and the sound keeps playing while you use the menus.
- **Pick up where you stopped.** Every meditation remembers its position, and "Continue listening" is the first row on Home.
- **Favorites and history.** Hold OK on any meditation and choose "Add to favorites". Find them again in Library.
- **Search.** Type with the on-screen keyboard, or with a USB keyboard if you have one.
- **Sleep timer.** Stop after 15, 30, 45 minutes, 1 hour, 90 minutes, or at the end of the meditation. The sound fades out gently.
- **Your speed.** Play from 0.5x to 2x.
- **After a meditation ends.** Play the next one, repeat this one, or stop.
- **New meditations appear by themselves.** The app checks for new recordings and marks them NEW. You do not need to update the app for that.
- **Gentle on old TVs.** Calm mode turns off animations. Screen margins fix pictures that are cut at the edges.

## What you need

- A TV or box with **Android 7.0 or newer** (Android TV, Google TV and most Android TV boxes). It also installs on a phone or tablet.
- An **internet connection** to play the meditations. Browsing works without it, because a copy of the catalog is built in.
- The system component **Android System WebView**, which almost every device already has. If the app tells you it is too old, update it in Google Play.

## How to install

The app is not in an app store, so you install the APK file yourself. It takes about two minutes.

**Easiest: with Send files to TV on your TV and phone**
1. Install **Send files to TV** (by Yablio) on your TV and on your phone. A phone is easiest to use.
2. Download `satania-archive-tv.apk` from the [Releases page](https://github.com/sataniarch/satania-tv/releases/latest) on your phone.
3. Open **Send files to TV** on both devices. On the TV, choose **Receive**; on the phone, choose **Send**.
4. On the phone, select the downloaded APK and wait until it finds your TV.
5. Tap the name of your TV and wait for the transfer to finish.
6. On the TV, select the received APK with the remote, press OK, choose **Open**, then **Install**. When asked, allow **Send files to TV** to install unknown apps.

**With a USB stick**
1. Download `satania-archive-tv.apk` from the [Releases page](https://github.com/sataniarch/satania-tv/releases/latest) on a computer or phone and copy it to a USB stick.
2. Plug the stick into the TV and open the file with a file manager app.
3. Allow installing from unknown sources when the TV asks, then press **Install**.

**From a computer with ADB**
```
adb connect <your-tv-ip>
adb install satania-archive-tv.apk
```

Menu names differ between TVs. If installation is blocked, look for **Settings → Security → Unknown sources** (sometimes called "Install unknown apps") and allow it for the app you used.

### Updating

Download the new `satania-archive-tv.apk` from the Releases page and install it over the old one. Your favorites and progress are kept. If the TV says the app "conflicts with an existing package", you have an old test version installed: uninstall it once and install again.

## Remote control

| Where | ◀ ▶ | ▲ ▼ | OK | Back |
|---|---|---|---|---|
| Browsing | move; ◀ at the left edge opens the menu | move | play or open; **hold OK** for more actions | go back, then to the menu, then exit |
| Playing, controls hidden | skip 10 seconds (hold to go faster) | show the controls | play / pause | leave the player |
| Playing, controls shown | move between buttons, or scrub the bar | bar ↔ buttons | press the button | hide the controls |

The play/pause, next, previous, fast-forward, rewind and stop keys of your remote work everywhere. When you leave the player the video pauses, and audio keeps playing: find it under **Now playing** in the menu.

At the top level, press Back twice to close the app.

## Settings

| Setting | What it does |
|---|---|
| Playback | Video or Audio only |
| When a meditation ends | Play next, Repeat this one, or Stop after this |
| Calm mode | Turns animations off. Auto switches it on for TVs with little memory |
| Screen margins | Moves everything away from the edges, for TVs that crop the picture |
| Check for new meditations | Looks for new recordings right now |
| Remote guide | A short reminder of the buttons |
| Remote test | Shows which button the TV really sends. Useful if a remote behaves oddly |
| About the archive | Who we are, and QR codes for our channels |
| Clear favorites and history | Removes everything saved on this TV |

## If something goes wrong

- **"Cannot reach the archive".** The very first start could not load the catalog. Check the internet connection and choose **Try again**.
- **"Playback problem".** The recording could not be loaded from the Internet Archive. Check the connection and press **Try again**, or choose **Play audio instead**: the audio files are much lighter than the video.
- **The app says the WebView is too old.** Open Google Play on the TV, search for *Android System WebView* and update it.
- **A button does nothing, or a long press behaves strangely.** Open **Settings → Remote test**, press the button, and send us a photo of the screen.
- **The picture is cut off at the edges.** Raise **Screen margins** in Settings.
- **The app is slow on an old box.** Turn **Calm mode** on.

Found a bug or have an idea? [Open an issue](https://github.com/sataniarch/satania-tv/issues) and tell us your TV model and what happened.

---

## About

*The same notes you see on the About screen inside the app.*

**Satania Archive** is an independent, fan-run collection of Satania's meditations — voice, breath, and silence, addressed at once to the light and to the darkness within. We do not create these recordings. We preserve them.

The archive is maintained by anonymous keepers from the community. We are not affiliated with the original creator and do not speak on their behalf — we simply guard what could have been lost.

> An archive of Satania's meditations. The original channel has been blocked by YouTube. We preserve the legacy. Ave Satanas!

## Our other resources

| Where | Link |
|---|---|
| YouTube | https://www.youtube.com/@The_Satania_Archive/ |
| Telegram | https://t.me/The_Satania_Archive |
| Rumble | https://rumble.com/c/c-7938906 |
| Telegram Archive | https://t.me/The_Satania_Archive_Meditations |
| Internet Archive | https://archive.org/details/satania_archive |
| Website | https://sataniarch.github.io/ |
| Proton Email | thesatania@proton.me |

---

<details>
<summary><b>For developers</b></summary>

The app is a thin Android shell (one full-screen WebView) around a web interface written in plain JavaScript. The catalog is read from the website's GitHub Pages (`https://sataniarch.github.io/`) and the media come from the Internet Archive.

```
web/        the interface (JS, CSS, fonts, offline catalog snapshot in web/seed)
android/    the Android Studio project (Java shell, resources, Gradle)
tools/      scripts that redraw the icons, TV banner and loading screen
build.mjs   bundles web/ for the browser preview and for the Android app
```

**Try the interface in a desktop browser**
```
npm install
npm run preview        # writes dist/satania-tv-preview.html, open it in Chrome
```
Arrows = remote arrows, Enter = OK (hold = more), Esc or Backspace = Back, Tab = menu.

**Change the interface and rebuild the app**
```
npm run android:assets
```
This writes the bundled interface into `android/app/src/main/assets/www`, which is committed so the project builds in Android Studio without Node. Then open the `android/` folder in Android Studio and run `app`.

**Release build**
Copy nothing secret into the repository. Put your signing details in `android/keystore.properties` (ignored by git):
```
SIGNING_KEYSTORE=C:/path/to/release.jks
SIGNING_STORE_PASSWORD=...
SIGNING_KEY_ALIAS=...
SIGNING_KEY_PASSWORD=...
```
then run `./gradlew :app:assembleRelease` in `android/`. Without these details the release APK is left unsigned. Each release changes the version in `package.json` and in `android/app/build.gradle.kts` (`versionName` and `versionCode`), and adds a section to `CHANGELOG.md`.

**Catalog rules**
The catalog files are `meditations.json`, `webarchive.json` and `durations.json` on the website. Thumbnails are `assets/thumbs/NNN.webp`, where NNN is the position in `meditations.json`, so the order must never change: only add new entries at the end. Entries without an Internet Archive link are hidden in the app until links are added.

**Compatibility**
The interface is built for old TV WebViews (Chrome 61 and newer): JavaScript targets ES2017, and the CSS avoids flex `gap`, `inset`, `aspect-ratio`, `clamp()`, `:focus-visible` and `backdrop-filter`.

**Credits**
Fonts Forum, EB Garamond and JetBrains Mono are used under the SIL Open Font License. QR codes are made with [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT).

</details>

---

## License

Satania Archive for Android TV is free software under the **GNU General Public License v3.0 or later** (see [LICENSE](LICENSE) and [NOTICE](NOTICE)). In short: you may use, study, change and share the app, but everyone who passes it on, or passes on a version based on it, must give the same freedoms to others. That means publishing the source code under the same license and crediting Satania Archive as the original author.

1. **What the license covers.** Only the code of the app. The meditations and other recordings are not ours: we do not create them, they belong to their owners and are streamed from the Internet Archive. The fonts and other third-party parts keep their own licenses, listed in [NOTICE](NOTICE).
2. **Name and logo.** The name "Satania Archive" and the logo are not licensed. A version made by someone else must use a different name and logo and must not pass itself off as the official app. You may say that it is based on this project.
3. **Making your own version.** Whether you use the Fork button or copy the code, keep the `LICENSE` and `NOTICE` files, mark your changes, and publish your source code under the same license. If your app has an About screen, add the line: *Based on Satania Archive for Android TV by Satania Archive, https://github.com/sataniarch/satania-tv*.

Questions, permissions and anything else about the project: **thesatania@proton.me**

---

Maintained by Satania Archive
