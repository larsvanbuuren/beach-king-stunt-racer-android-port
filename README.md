# Beach King Stunt Racer: Android web app

An installable, offline web app for playing *Beach King Stunt Racer* (Davilex Games) on Android phones and handhelds. The US edition, *Bikini Beach Stunt Racer*, is included as a choice.

This is an unofficial fan project. It is an app shell around the [browser port by NostalgiaRealm](https://github.com/NostalgiaRealm/Beach-King-Stunt-Racer), not a native Android port.

**This repository contains no game files and no code from the port.** You supply the official release zip yourself. The app unpacks it into your browser's local storage, and nothing is uploaded.

## Install and play

There is no APK to download. Chrome installs the app straight from its web page.

### 1. Install the app

1. On your Android device, open **[the app](https://larsvanbuuren.github.io/beach-king-stunt-racer-android-port/)** in an up-to-date version of Chrome.
2. Open Chrome's menu (the three dots at the top right).
3. Tap **Add to Home screen** or **Install app**. The name depends on your Chrome version. If Chrome then offers a choice, pick **Install** and not a shortcut.
4. Wait for the installation to finish, close the Chrome tab and open **Beach King** from your home screen or app list.

The app is installed correctly when it opens without an address bar.

### 2. Add the game

1. Download the [Windows zip of version 1.0.4](https://github.com/NostalgiaRealm/Beach-King-Stunt-Racer/releases/download/v1.0.4/beach-king-stunt-racer-a2-1.0.4-windows-x64.zip) (577 MB) on the same device. The app also links to it. Do not extract it.
2. In the app, tap **Choose the zip** and select the file, usually in **Downloads**.
3. Keep the screen open until the app says it is done. You can then delete the zip.

### 3. Play

Pick an edition and press **Play**, or A or B on a controller. From now on the game works offline.

Keep about 1.8 GB free during setup. The installed game uses about 615 MB. The app's own menu is in English, or in Dutch on devices set to Dutch. The game offers English, Dutch, German and French.

If you play in a browser tab instead, the cogwheel in the game switches to full screen. Chrome then shows its own message, which [can stay on screen](https://issuetracker.google.com/issues/553126935). Swipe it sideways to dismiss it. The installed app does not need this.

## Controls

Touch controls and controllers both work. The on-screen controls disappear when you use a controller and return when you touch the screen.

| Retroid button | Driving | Menus |
| --- | --- | --- |
| R2 / L2 | Accelerate / brake and reverse | |
| Left stick or D-pad | Steer, spin in the air | Move |
| Right stick | Flip or roll in the air | |
| B (bottom) | Hold, then release to jump | Select |
| A (right) | Reset the buggy | Back |
| Y (left) or Start | Pause | Back |
| X (top) | Map | |
| R1 + right stick | Super stunt | |
| L1 | Handbrake | |
| L3 | Leave a quarter pipe | |
| R3 | Show or hide the controls | Show or hide the controls |
| Select | Graphics and vibration | Graphics and vibration |

On an Xbox controller, A and B are swapped, and so are X and Y. For touch and keyboard, see the port's [full list of controls](https://github.com/NostalgiaRealm/Beach-King-Stunt-Racer/blob/main/docs/browser-controls.md).

## Saves

Save in the game through **Options → Savegames → Save**. Saves stay in your browser, so clearing Chrome's site data deletes them along with the game files. Use the export button in the app to make a backup.

## Status

Tested in desktop Chromium: importing the zip, starting offline, driving in Harbour with a simulated controller, and exporting and importing saves. Played on a Retroid Pocket 6, including saving in the game. Other Android devices are largely untested.

## Hosting your own copy

Serve this folder from any static HTTPS site. There is no build step. Increase `VERSION` in `sw.js` whenever you change an app file.
