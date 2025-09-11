# Kirikiri Sprite Synthesizer Web UI

A comprehensive TypeScript/React implementation for kirikiri sprite synthesis and emoticon generation. Create full character sprites and squared emoticons from Kirikiri visual novel assets entirely in the browser with dual-mode functionality and advanced sharing features.

## ✨ Key Features

### 🎭 **Dual Generation Modes**
- **Full Sprite Mode** - Generate complete character sprites for development/artwork
- **Emoticon Mode** - Create squared emoticons perfect for SNS and messaging apps

### 🚀 **Advanced Emoticon Generator**
- **Step-by-Step Workflow** - Dress/pose → cropping → face selection
- **Smart Cropping Interface** - Visual crop preview with preset options (Face Area, Center Square)
- **Progressive Generation** - Face previews generate individually with robust error handling
- **Real Face Names** - Displays descriptive names from .sinfo files (e.g., "１笑顔１")
- **Instant Selection** - Click any face to immediately generate the final emoticon

### 📤 **Multiple Sharing Options**
- **GIF Export** - Download as platform-friendly GIF format
- **PNG Export** - High-quality PNG downloads
- **Copy to Clipboard** - One-click copying for instant sharing
- **Drag & Drop** - Direct dragging to SNS platforms (Discord, Slack, etc.)

### 💡 **Smart Asset Management**
- **Folder Upload** - Select entire asset folders instead of individual files
- **Automatic Detection** - Finds and processes .sinfo, layer files, and PNG assets
- **Memory Efficient** - Optimized storage without saving large asset data
- **Cross-Platform Support** - Works on macOS, Windows, and Linux

### 🎨 **Enhanced User Experience**
- **Modern Responsive UI** - Built with React, TypeScript, and Tailwind CSS
- **Real-time Preview** - Instant feedback for all operations
- **Error Recovery** - Individual failures don't disrupt batch operations
- **Configuration Persistence** - Save/load settings (excluding assets for performance)
- **Browser-Only** - No backend required, everything runs locally

## Prerequisites

- Node.js 18+ and npm
- Modern web browser with Canvas API support

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start the development server:**
   ```bash
   npm run dev
   ```

3. **Open your browser:**
   Navigate to `http://localhost:5173`

## 🚀 Quick Start Guide

### Asset Requirements

Your Kirikiri asset folder should contain:

**Required Files:**
- **`.sinfo` Files** (`*a.sinfo`, `*b.sinfo`) - Character configuration and face name mappings
- **Layer Files** (`*a.txt`, `*b.txt`, or `*.json`) - Layer structure definitions
- **PNG Assets** - Individual sprite part images (e.g., `character_1234.png`)

**Folder Structure Example:**
```
assets/
├── character_a.sinfo        # Main character config
├── character_b.sinfo        # Alternative config (optional)
├── character_a.txt          # Layer definitions
├── character_b.txt          # Alternative layers (optional)
├── character_1234.png       # Sprite parts
├── character_1235.png
└── ... (more PNG files)
```

### 🎭 Full Sprite Generation Workflow

1. **Select Mode**: Choose "Full Sprite Generation" mode
2. **Upload Assets**: Click to select your asset folder (or use "Select Multiple Files" as fallback)
3. **Process Files**: Click "Process Files & Auto-fill" to parse configurations
4. **Configure**: Select dress, face, and pose from auto-populated dropdowns
5. **Generate**: Click "Generate Sprite" for immediate preview
6. **Download**: Save as PNG for high-quality output

### 😊 Emoticon Generation Workflow

1. **Select Mode**: Switch to "Emoticons Generation" mode
2. **Upload Assets**: Select your asset folder containing character sprites
3. **Step 1 - Select Base**: Choose dress and pose combination
4. **Step 2 - Configure Crop**: 
   - Adjust crop area with visual preview
   - Use preset buttons: "Face Area", "Center Square", or manual adjustment
5. **Step 3 - Choose Face**: 
   - Browse all available face expressions with real names
   - Click any face for instant emoticon generation
6. **Share**: Use multiple sharing options:
   - **Drag & Drop**: Directly to Discord, Slack, or other SNS
   - **Copy**: One-click clipboard copying for instant pasting
   - **Download**: Save as GIF (recommended) or PNG

### 💡 Pro Tips

- **macOS Users**: Use Safari or Chrome for best folder selection support
- **Large Collections**: Face previews generate progressively - failed ones are clearly marked
- **Sharing**: GIF format works best for SNS platform recognition
- **Performance**: Assets aren't saved in browser storage for optimal speed
- **Cropping**: "Face Area" preset works great for most character types

## 📁 Project Structure

```
src/
├── components/              # React components
│   ├── FileUpload.tsx       # Smart folder/file upload with drag & drop
│   ├── ConfigForm.tsx       # Configuration form for full sprites
│   ├── ConfigurationManager.tsx  # Save/load configuration settings
│   ├── EmoticonsGenerator.tsx     # Step-by-step emoticon creator
│   └── PreviewArea.tsx      # Sprite preview (legacy component)
├── lib/                     # Core sprite synthesis logic
│   ├── SpriteSynth.ts       # Main sprite synthesis orchestrator
│   ├── parser.ts            # .sinfo and layer file parsers
│   ├── drawer.ts            # Canvas-based sprite composition engine
│   └── configManager.ts    # localStorage configuration persistence
├── services/                # Service layer (placeholder for future features)
├── types.ts                 # TypeScript interfaces and type definitions
├── App.tsx                  # Main application with dual-mode interface
├── index.css               # Tailwind CSS imports and custom styles
└── main.tsx                # Application entry point
```

### 🔧 Key Components

- **App.tsx** - Dual-mode interface controller with GIF conversion and sharing features
- **EmoticonsGenerator.tsx** - Complete emoticon workflow with progressive generation
- **FileUpload.tsx** - Cross-platform folder selection with fallback file picker
- **SpriteSynth.ts** - Core synthesis engine with memory-efficient asset handling
- **drawer.ts** - Advanced canvas compositing with proper layer blending
- **parser.ts** - Robust parsing for .sinfo files with character name extraction

## 🔧 Advanced Technical Implementation

This application provides comprehensive sprite synthesis with modern web technologies:

### 📄 **Enhanced File Processing**
- **`.sinfo` Parsing**: Complete character configuration with descriptive face name extraction
- **Multi-format Support**: Handles both tab-delimited (`.txt`) and JSON layer definitions
- **Folder Processing**: Batch processes entire asset directories with intelligent file matching
- **Memory Optimization**: Efficient in-memory asset mapping without localStorage bloat

### 🎨 **Advanced Canvas Rendering**
- **Layer Composition**: Proper alpha blending and source-over composition
- **Hierarchical Management**: Complex layer structures with visibility controls
- **Smart Cropping**: Automatic empty space removal with custom crop area support
- **Format Conversion**: Real-time PNG to GIF conversion for platform compatibility

### 🚀 **Progressive Generation Engine**
- **Batch Processing**: Sequential face preview generation with individual error handling
- **Memory Management**: Automatic blob URL cleanup to prevent memory leaks
- **Error Recovery**: Graceful handling of missing assets or parsing failures
- **Performance Optimization**: Efficient existing preview reuse to avoid redundant generation

### 📤 **Modern Sharing Infrastructure**
- **Multiple Data Formats**: Cross-platform drag-and-drop with comprehensive format support
- **Clipboard Integration**: Native clipboard API for seamless copying
- **Blob URL Management**: Efficient temporary URL creation and cleanup
- **Platform Detection**: Optimized sharing methods for different applications

## Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build locally
- `npm run lint` - Run ESLint

### Technology Stack

- **React 19** - UI framework
- **TypeScript** - Type safety
- **Vite** - Build tool and dev server
- **Tailwind CSS** - Utility-first CSS framework
- **PostCSS** - CSS processing

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Make your changes and commit: `git commit -am 'Add feature'`
4. Push to the branch: `git push origin feature-name`
5. Create a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🌐 Browser Compatibility

### Recommended Browsers
- **Chrome/Chromium 90+** - Full feature support including folder selection
- **Firefox 88+** - Complete functionality with excellent performance  
- **Safari 14+** - Optimal for macOS users with native folder support
- **Edge 90+** - Full compatibility on Windows

### Required Browser Features
- **Canvas API** - For sprite composition and rendering
- **Blob URLs** - For efficient image handling and sharing
- **File API** - For reading uploaded assets and configurations
- **Clipboard API** - For one-click copying functionality (HTTPS required)

## 📚 Related Projects

- **[krkr-sprite-synth](https://github.com/zhaomaoniu/krkr-sprite-synth)** - The original Python library that inspired this implementation

## 🏗️ System Architecture

This application features a modern, modular architecture designed for performance and extensibility:

### 🧠 **Core Engine Classes**

- **`SpriteSynth`**: Main orchestrator managing asset maps, configuration parsing, and generation coordination
- **`InfoParser`**: Advanced `.sinfo` file processor with face name extraction and character mapping
- **`SpriteDrawer`**: High-performance Canvas API compositor with proper alpha blending and layer management
- **`ConfigManager`**: Persistent configuration storage with localStorage optimization and quota management

### 🎭 **UI Component Hierarchy**

- **`App.tsx`**: Dual-mode controller with intelligent state management and GIF conversion pipeline
- **`EmoticonsGenerator.tsx`**: Sophisticated step-by-step workflow with progressive generation and error recovery
- **`ConfigForm.tsx`**: Auto-populating configuration interface with real-time validation
- **`FileUpload.tsx`**: Cross-platform asset upload with folder selection and drag-and-drop fallbacks

### 🔄 **Data Flow Architecture**

```
Asset Folder → FileUpload → SpriteSynth → {
  ├── Full Sprite Mode → ConfigForm → Canvas Rendering → PNG Output
  └── Emoticon Mode → EmoticonsGenerator → {
      ├── Step 1: Base Selection
      ├── Step 2: Crop Configuration
      ├── Step 3: Face Generation → GIF Conversion → Multiple Sharing Options
  }
}
```

### 🛡️ **Error Handling & Performance**

- **Granular Error Recovery**: Individual face generation failures don't disrupt batch operations
- **Memory Management**: Automatic blob URL cleanup and efficient asset mapping
- **Progressive Loading**: Face previews generate sequentially with real-time feedback
- **Platform Compatibility**: Multiple sharing formats for universal SNS support

**100% Browser-Based** - No server dependencies, complete offline functionality!

## 🎯 Use Cases

### 👨‍💻 **For Developers**
- **Asset Management**: Efficiently preview and organize character sprites during development
- **Quality Assurance**: Quickly test different dress/face/pose combinations
- **Asset Validation**: Verify layer compositions and identify missing components

### 📱 **For Content Creators & Fans**
- **Social Media**: Create custom emoticons for Discord servers, Slack workspaces
- **Streaming**: Generate reaction images for Twitch/YouTube chat
- **Fan Communities**: Share character expressions in forums and social platforms
- **Personal Use**: Create avatars and profile pictures from favorite characters

### 🎮 **For Visual Novel Enthusiasts**
- **Character Analysis**: Explore all possible character expressions and outfits
- **Screenshot Collection**: Generate high-quality character images for collections
- **Fan Art Reference**: Use generated sprites as reference for fan artwork

## 🙏 Acknowledgments

- **Visual Novel Community**: Built for developers and fans using the Kirikiri engine
- **Game Inspiration**: Tested with assets from *Limelight Lemonade Jam*
- **Open Source Community**: Powered by amazing tools like React, TypeScript, and Tailwind CSS
- **Original Project**: Special thanks to the [krkr-sprite-synth Python library](https://github.com/zhaomaoniu/krkr-sprite-synth) for implementation reference
- **Contributors**: Thank you to everyone who provided feedback and testing during development
