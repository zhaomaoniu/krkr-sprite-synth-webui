# Electron Setup Guide

To enable full local file system access with real directory reading, you can package this web UI as an Electron application.

## Quick Electron Setup

### 1. Install Electron Dependencies

```bash
npm install -D electron
npm install -D @types/electron
```

### 2. Create Main Electron Process

Create `electron-main.js`:

```javascript
const { app, BrowserWindow, dialog, ipcMain } = require('electron');
const path = require('path');

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'electron-preload.js'),
      webSecurity: false // Allows loading local files
    }
  });

  // Load the built app or dev server
  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools(); // Open dev tools in development
  } else {
    mainWindow.loadFile('dist/index.html');
  }
}

// IPC handlers
ipcMain.handle('show-directory-dialog', async () => {
  const result = await dialog.showOpenDialog({
    properties: ['openDirectory']
  });
  
  if (!result.canceled && result.filePaths.length > 0) {
    return result.filePaths[0];
  }
  
  return null;
});

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
```

### 3. Update package.json

Add these scripts to your `package.json`:

```json
{
  "main": "electron-main.js",
  "scripts": {
    "electron": "electron .",
    "electron-dev": "concurrently \"npm run dev\" \"wait-on http://localhost:5173 && electron .\"",
    "electron-build": "npm run build && electron-builder",
    "dist": "npm run build && electron-builder --publish=never"
  },
  "devDependencies": {
    "concurrently": "^7.6.0",
    "wait-on": "^7.0.1",
    "electron-builder": "^24.6.4"
  }
}
```

### 4. Build Configuration

Create `electron-builder.yml`:

```yaml
appId: com.yourname.krkr-sprite-synth-webui
productName: Kirikiri Sprite Synthesizer
directories:
  output: dist-electron
files:
  - dist/**/*
  - electron-main.js
  - electron-preload.js
  - package.json
mac:
  category: public.app-category.graphics-design
win:
  target: nsis
linux:
  target: AppImage
```

## Usage

### Development Mode
```bash
npm run electron-dev
```
This will start the Vite dev server and Electron simultaneously.

### Production Build
```bash
npm run electron-build
```
This creates a native app with full file system access.

## Features Enabled

With Electron setup, you get:

✅ **Real Directory Reading** - Actually reads your assets folder contents
✅ **Native File Dialogs** - Browse button opens system folder picker  
✅ **Local File Access** - Direct access to images via file:// protocol
✅ **Better Performance** - No artificial file name generation
✅ **Cross-Platform** - Works on Windows, macOS, Linux

## Alternative: Tauri

For a smaller binary size, you can also use Tauri instead of Electron:

```bash
npm install -D @tauri-apps/cli
npx tauri init
```

Tauri provides similar file system APIs with better performance and smaller bundle size.

