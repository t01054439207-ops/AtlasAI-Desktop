const { app, BrowserWindow, shell, session, Menu, dialog } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

const APP_NAME = 'AtlasAI Desktop';
const START_URL = 'https://script.google.com/macros/s/AKfycbxyNFp6-Y1fPf8XeN8ef3PhlFsP7MrOLE_kHjc6E1asFGfaYYk16DpkwHWATNyL4_XS/exec';

// Use simple, writable cache/session paths to avoid Chromium cache path errors
// caused by inaccessible or non-ASCII Windows profile/temp paths.
const safeDataRoot = path.join(app.getPath('appData'), 'AtlasAI-Desktop');
const safeSessionRoot = path.join(app.getPath('temp'), 'AtlasAI-Desktop-Session');
const safeCacheRoot = path.join(safeSessionRoot, 'Cache');

for (const dir of [safeDataRoot, safeSessionRoot, safeCacheRoot]) {
  fs.mkdirSync(dir, { recursive: true });
}
app.setPath('userData', safeDataRoot);
app.setPath('sessionData', safeSessionRoot);
app.commandLine.appendSwitch('disk-cache-dir', safeCacheRoot);
app.commandLine.appendSwitch('disable-gpu-shader-disk-cache');

function isHttpUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function createWindow({ url = START_URL, width = 1440, height = 920 } = {}) {
  const win = new BrowserWindow({
    width,
    height,
    minWidth: 900,
    minHeight: 620,
    show: false,
    title: APP_NAME,
    backgroundColor: '#111318',
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      partition: 'persist:atlasai-session'
    }
  });

  win.once('ready-to-show', () => win.show());

  win.webContents.setWindowOpenHandler(({ url: targetUrl }) => {
    if (isHttpUrl(targetUrl)) {
      createWindow({ url: targetUrl, width: 1100, height: 800 });
    } else {
      shell.openExternal(targetUrl).catch(() => {});
    }
    return { action: 'deny' };
  });

  win.webContents.on('will-navigate', (event, navigationUrl) => {
    if (!isHttpUrl(navigationUrl)) {
      event.preventDefault();
      if (navigationUrl.startsWith('mailto:')) {
        shell.openExternal(navigationUrl).catch(() => {});
      }
    }
  });

  win.webContents.on('did-fail-load', (_event, errorCode, errorDescription, validatedURL, isMainFrame) => {
    if (isMainFrame && errorCode !== -3) {
      console.error('Page load failed:', errorCode, errorDescription, validatedURL);
    }
  });

  win.loadURL(url).catch(error => {
    dialog.showErrorBox(
      `${APP_NAME} - 연결 오류`,
      `AtlasAI 웹사이트에 연결하지 못했습니다.\n\n인터넷 연결과 웹앱 배포 상태를 확인해 주세요.\n\n${error.message}`
    );
  });

  return win;
}

app.whenReady().then(() => {
  app.setName(APP_NAME);
  const appSession = session.fromPartition('persist:atlasai-session');

  appSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    const allowed = new Set(['notifications', 'clipboard-read', 'clipboard-sanitized-write']);
    callback(allowed.has(permission));
  });

  Menu.setApplicationMenu(null);
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
