# Configuration Management Guide

The Kirikiri Sprite Synthesizer now includes a powerful configuration management system that saves your file configurations to browser localStorage, so you never have to re-upload the same files again!

## 🎯 How It Works

The system saves the **content** of your configuration files (not just file references), so your configurations persist even after closing the browser.

## 🚀 Getting Started

### 1. **Save a Configuration**

1. Upload your files normally (A Info, A Layers, optionally B Info/B Layers, and assets)
2. Click **"Process Files"** to load them
3. Click the **"Configurations"** button next to the main title
4. Switch to the **"Save Configuration"** tab
5. Enter a name and optional description
6. Click **"Save Configuration"**

### 2. **Load a Configuration**

1. Click the **"Configurations"** button
2. In the **"Load Configuration"** tab, you'll see all saved configs
3. Click **"Load"** on any configuration
4. Your files will be automatically loaded (you'll still need to re-upload asset images)

## ✨ Features

### 📁 **Configuration Management**
- **Save unlimited configurations** with names and descriptions
- **Search configurations** by name or description
- **View metadata**: creation date, character name, asset count
- **Load configurations instantly** without re-uploading

### 💾 **Import/Export**
- **Export all configurations** to a JSON file for backup
- **Import configurations** from JSON files
- **Share configurations** with other users

### 🔍 **Smart File Detection**
- Automatically detects JSON vs text format for layer files
- Preserves character names and settings
- Shows preview of what will be saved

### 🗄️ **Storage Management**
- Uses browser localStorage (typically 5-10MB available)
- Configurations persist across browser sessions
- Easy to clear all configurations if needed

## 📝 **What Gets Saved**

Each configuration stores:
- ✅ **A Info file content** (required)
- ✅ **A Layers file content** (required)
- ✅ **B Info file content** (optional)
- ✅ **B Layers file content** (optional)
- ✅ **Character name**
- ✅ **Asset file names** (for reference)
- ✅ **Creation and update timestamps**

**Note:** Asset images are NOT saved (due to size limitations), so you'll need to re-upload them each time.

## 🎮 **Typical Workflow**

### First Time Setup
1. Upload all your files (info, layers, assets)
2. Process files and test sprite generation
3. Save the configuration with a descriptive name

### Daily Usage
1. Open the app
2. Load your saved configuration
3. Upload just the asset images
4. Start generating sprites immediately!

## 💡 **Pro Tips**

### 📋 **Naming Conventions**
- Use descriptive names: `"Character - Outfit Set 1"`
- Include version info: `"MainChar v2.0 - All Outfits"`
- Add game references: `"Senren Banka - Yoshino Complete"`

### 🏷️ **Descriptions**
- Note what's included: `"All casual outfits + expressions 1-10"`
- Add context: `"Updated with new summer dress variations"`
- Include file counts: `"Contains 45 asset images"`

### 📦 **Organization**
- Create separate configs for different characters
- Version your configurations as you add new content
- Export regularly for backup

### 🔄 **Asset Management**
Keep your asset folders organized on disk so you can quickly drag-and-drop them when loading configurations.

## ⚠️ **Important Notes**

1. **Browser Storage**: Configurations are stored in your browser's localStorage. Clearing browser data will delete them!

2. **Asset Re-upload**: You'll always need to re-upload asset images when loading a configuration (they're too large to store in localStorage).

3. **File Encoding**: The system automatically handles UTF-16 LE encoding for info files and UTF-8 for others.

4. **Storage Limits**: Each browser has localStorage limits (usually 5-10MB). Export configurations regularly as backup.

## 🔧 **Troubleshooting**

### "Configuration not loading"
- Make sure you're using the same browser
- Check if browser storage was cleared
- Try importing from a backup export file

### "Save button disabled"
- Ensure A Info and A Layers files are loaded
- Process the files first before saving

### "Storage full"
- Export and delete old configurations
- Each config stores the full text content of files

## 🌟 **Advanced Usage**

### Team Collaboration
1. One person sets up the configuration
2. Export to JSON file
3. Share the JSON file with team members
4. Team imports the configuration
5. Everyone uploads their own asset folders

### Multiple Projects
- Use clear naming: `"[ProjectName] Character - Config"`
- Export project-specific configurations
- Keep separate asset folders per project

---

Happy sprite generating! 🎨✨
