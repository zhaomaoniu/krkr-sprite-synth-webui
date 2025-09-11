// Electron preload script for file system access
// This enables the web UI to read local directories when running in Electron

const { contextBridge, ipcRenderer } = require('electron');
const fs = require('fs');
const path = require('path');

contextBridge.exposeInMainWorld('electronAPI', {
  // Read directory contents
  readDirectory: async (dirPath) => {
    try {
      if (!fs.existsSync(dirPath)) {
        throw new Error(`Directory not found: ${dirPath}`);
      }
      
      const files = fs.readdirSync(dirPath);
      return files.filter(file => {
        const fullPath = path.join(dirPath, file);
        return fs.statSync(fullPath).isFile();
      });
    } catch (error) {
      throw new Error(`Failed to read directory: ${error.message}`);
    }
  },
  
  // Check if file exists
  fileExists: (filePath) => {
    return fs.existsSync(filePath);
  },
  
  // Get file stats
  getFileStats: (filePath) => {
    try {
      return fs.statSync(filePath);
    } catch (error) {
      return null;
    }
  },
  
  // Show native directory picker
  showDirectoryDialog: async () => {
    return await ipcRenderer.invoke('show-directory-dialog');
  }
});

// Also expose Node.js path utilities
contextBridge.exposeInMainWorld('pathAPI', {
  join: (...paths) => path.join(...paths),
  dirname: (filePath) => path.dirname(filePath),
  basename: (filePath) => path.basename(filePath),
  extname: (filePath) => path.extname(filePath),
  resolve: (...paths) => path.resolve(...paths)
});

