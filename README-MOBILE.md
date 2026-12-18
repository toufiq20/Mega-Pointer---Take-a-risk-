# Mega Pointer: mobile version

The game is plain HTML/JS, so it runs in any phone browser. Three ways to play, easiest first.

## A) Play from a link on your phone, hosted on your PC (same Wi-Fi)
1. Install Node.js LTS on your PC (https://nodejs.org).
2. Double-click `Host-on-my-PC.bat` (or run `node serve.js`). Allow it through Windows Firewall (Private network).
3. It prints a line like `On your phone: http://192.168.1.23:8080`. Type that into your phone's browser.
4. Rotate your phone to landscape. Tap ⛶ for fullscreen.

Notes: the PC must stay on while people play. Voice chat needs HTTPS, so it will not work with this method. Text chat, online rooms and everything else do.

## B) Get a real link anyone can open (best option, no PC needed)
The `web/` folder is a static site. Upload it to a free host and you get an HTTPS link:
- Netlify Drop (https://app.netlify.com/drop): drag the `web` folder in, done.
- Or GitHub Pages / Cloudflare Pages.

Over HTTPS the game also works offline after the first load, voice chat works, and on Android Chrome you can use menu, "Install app" / "Add to Home screen" for a fullscreen icon.

## C) Build an APK (Android app file)
An APK needs the Android SDK, so it is built on GitHub for free:
1. Create a GitHub repo and upload everything in this folder (including `.github`).
2. Open the repo's Actions tab, run "Build Android APK".
3. After a few minutes, download `mega-pointer-apk` from the run's Artifacts. Unzip it to get `app-debug.apk`.
4. Copy it to your phone and install it (allow "install unknown apps" when asked).

The APK is landscape, fullscreen and asks for microphone permission for voice chat.

## What changed from the PC version
- Added a phone layout: the Players/Settings sidebar is now a ☰ drawer, the bottom panel is bigger on small screens.
- Touch fixes: drag to look around in first-person view, no sticky hover effects, no accidental zoom.
- "Turn your phone sideways" screen in portrait.
- Installable web app (manifest + offline cache).
- Game logic and online multiplayer (PeerJS) are untouched, so phones and PC players can share a room.

Not tested on a real phone from here, so if something looks cramped, tell me the phone and screen size and I'll tune it.
