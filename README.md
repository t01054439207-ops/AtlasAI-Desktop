# AtlasAI Desktop v1.0.2 - Windows cache fix

## Changes
- Moves Electron user data, session data, and Chromium disk cache to explicit writable folders.
- Uses `AtlasAI-Desktop` under Windows AppData and `AtlasAI-Desktop-Session` under the system temp folder.
- Keeps remote site content isolated (`nodeIntegration: false`, `contextIsolation: true`, `sandbox: true`).
- Keeps Google Apps Script navigation inside the Electron app.

## Run
```powershell
npm install
npm start
```

## Build Windows installer
```powershell
npm run dist:win
```
Installer is created in `release`.

## macOS
Run `npm run dist:mac` on macOS (or use a macOS CI runner). Windows cannot directly build a native macOS installer.

If the same cache error continues, close all AtlasAI Desktop processes and try again. Check that Windows Defender or folder permissions are not blocking the `%TEMP%` and `%APPDATA%` folders.
