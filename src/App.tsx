import { useState } from 'react';
import FileUpload from './components/FileUpload';
import ConfigForm from './components/ConfigForm';
import ConfigurationManager from './components/ConfigurationManager';
import EmoticonsGenerator from './components/EmoticonsGenerator';
import { SpriteSynth } from './lib/SpriteSynth';
import type { FileUploadConfig, SpriteConfig, SavedConfiguration } from './types';

function App() {
  const [fileConfig, setFileConfig] = useState<FileUploadConfig>({});
  const [spriteConfig, setSpriteConfig] = useState<SpriteConfig>({
    dress: '',
    face: '',
    pose: ''
  });
  const [spriteSynth, setSpriteSynth] = useState<SpriteSynth | null>(null);
  const [spriteUrl, setSpriteUrl] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string>('');
  const [availableOptions, setAvailableOptions] = useState<{
    dresses?: string[];
    faces?: string[];
    poses?: string[];
  }>({});
  
  // Mode state for switching between full sprite and emoticons
  const [mode, setMode] = useState<'sprite' | 'emoticon'>('sprite');
  
  // Cleanup function for blob URLs
  const cleanupSpriteUrl = (url: string) => {
    if (url && url.startsWith('blob:')) {
      URL.revokeObjectURL(url);
    }
  };

  // Convert any image to GIF blob for better drag-and-drop compatibility
  const convertToGifBlob = async (imageUrl: string): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        if (!ctx) {
          resolve(imageUrl);
          return;
        }

        canvas.width = img.width;
        canvas.height = img.height;
        
        // Draw the image onto canvas
        ctx.drawImage(img, 0, 0);
        
        // Convert to GIF blob
        canvas.toBlob((blob) => {
          if (blob) {
            const url = URL.createObjectURL(blob);
            resolve(url);
          } else {
            resolve(imageUrl);
          }
        }, 'image/gif');
      };
      img.onerror = () => resolve(imageUrl);
      img.src = imageUrl;
    });
  };
  
  // Configuration data for saving
  const [configData, setConfigData] = useState<{
    aInfoContent?: string;
    bInfoContent?: string;
    aLayersContent?: string;
    bLayersContent?: string;
    characterName?: string;
    assetsData?: {
      folderName: string;
      files: Array<{
        name: string;
        path: string;
        content: string;
      }>;
    };
  }>({});

  const handleFileChange = (field: keyof FileUploadConfig, files: File | File[] | null) => {
    // Convert FileList to Array if needed
    let processedFiles = files;
    if (files && !Array.isArray(files)) {
      processedFiles = files;
    } else if (files && Array.isArray(files)) {
      processedFiles = files;
    }

    setFileConfig(prev => ({
      ...prev,
      [field]: processedFiles
    }));

    // Auto-process files when we have the required files
    setTimeout(() => {
      const updatedConfig = { ...fileConfig, [field]: processedFiles };
      if (updatedConfig.a_info_file && updatedConfig.a_layers_file) {
        processFilesAuto(updatedConfig);
      }
    }, 100); // Small delay to ensure state is updated
  };

  const handleCharacterNameChange = (name: string) => {
    const newConfig = { ...fileConfig, character_name: name };
    setFileConfig(newConfig);
    
    // Auto-process if we have required files
    if (newConfig.a_info_file && newConfig.a_layers_file) {
      setTimeout(() => processFilesAuto(newConfig), 100);
    }
  };

  const handleAssetsChange = (files: File | File[]) => {
    console.log('[DEBUG] handleAssetsChange called with files:', files);
    
    // Ensure we always have an array
    const fileArray = Array.isArray(files) ? files : (files ? [files] : []);
    console.log('[DEBUG] Files count:', fileArray.length);
    console.log('[DEBUG] File names:', fileArray.map(f => f.name));
    console.log('[DEBUG] File types:', fileArray.map(f => f.type));
    console.log('[DEBUG] File paths:', fileArray.map(f => f.webkitRelativePath || 'no path'));
    
    const newConfig = { ...fileConfig, assets_files: fileArray };
    setFileConfig(newConfig);
    
    // Auto-process if we have required files
    if (newConfig.a_info_file && newConfig.a_layers_file) {
      console.log('[DEBUG] Auto-processing with assets files...');
      setTimeout(() => processFilesAuto(newConfig), 100);
    } else {
      console.log('[DEBUG] Cannot auto-process - missing required files:', {
        aInfo: !!newConfig.a_info_file,
        aLayers: !!newConfig.a_layers_file
      });
    }
  };

  const processFilesAuto = async (config: FileUploadConfig) => {
    if (!config.a_info_file || !config.a_layers_file) {
      // Clear previous processing if required files are missing
      setSpriteSynth(null);
      setAvailableOptions({});
      setConfigData({});
      setError('');
      return;
    }

    setIsProcessing(true);
    setError('');

    try {
      // Read file contents
      const aInfoContent = await readFileAsText(config.a_info_file);
      const bInfoContent = config.b_info_file ? await readFileAsText(config.b_info_file) : '';
      const aLayersContent = await readFileAsText(config.a_layers_file);
      const bLayersContent = config.b_layers_file ? await readFileAsText(config.b_layers_file) : '';
      
      // Process assets folder if available
      let assetsData: { folderName: string; files: Array<{ name: string; path: string; content: string; }> } | undefined;
      let assetsMap: Map<string, string> | undefined;
      
      console.log('[DEBUG] Processing assets files:', config.assets_files?.length || 0, 'files');
      
      if (config.assets_files && config.assets_files.length > 0) {
        assetsMap = new Map();
        const files: Array<{ name: string; path: string; content: string; }> = [];
        
        // Get folder name from first file's path
        const folderName = config.assets_files[0].webkitRelativePath?.split('/')[0] || 'assets';
        console.log('[DEBUG] Folder name:', folderName);
        
        for (const file of config.assets_files) {
          console.log('[DEBUG] Processing file:', file.name, 'Type:', file.type, 'Path:', file.webkitRelativePath);
          if (file.type.startsWith('image/')) {
            const content = await readFileAsBase64(file);
            const dataUrl = `data:${file.type};base64,${content}`;
            assetsMap.set(file.name, dataUrl);
            console.log('[DEBUG] Added to assetsMap:', file.name);
            
            files.push({
              name: file.name,
              path: file.webkitRelativePath || file.name,
              content: content
            });
          } else {
            console.log('[DEBUG] Skipping non-image file:', file.name, file.type);
          }
        }
        
        assetsData = { folderName, files };
        console.log('[DEBUG] Final assetsMap size:', assetsMap.size);
        console.log('[DEBUG] assetsData:', assetsData);
      } else {
        console.log('[DEBUG] No assets files to process');
      }
      
      // Store configuration data
      setConfigData({
        aInfoContent,
        bInfoContent: bInfoContent || undefined,
        aLayersContent,
        bLayersContent: bLayersContent || undefined,
        characterName: config.character_name,
        assetsData
      });

      // Initialize SpriteSynth with assets map
      const synth = new SpriteSynth(
        aInfoContent,
        bInfoContent,
        aLayersContent,
        bLayersContent,
        assetsMap, // Pass the Map instead of path string
        config.character_name
      );

      setSpriteSynth(synth);
      
      // Get available options
      const options = synth.getAvailableOptions();
      setAvailableOptions(options);
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Processing failed');
    }

    setIsProcessing(false);
  };

  const generateSprite = async (config?: SpriteConfig, isEmoticon: boolean = false, cropSettings?: { x: number; y: number; width: number; height: number }, existingPreview?: string) => {
    if (!spriteSynth) {
      setError('Please process files first');
      return;
    }

    const finalConfig = config || spriteConfig;
    if (!finalConfig.dress || !finalConfig.face || !finalConfig.pose) {
      setError('Please fill in all configuration fields');
      return;
    }

    setIsGenerating(true);
    setError('');
    setSpriteUrl('');

    try {
      if (existingPreview) {
        // Use the existing preview but convert to GIF for better drag-and-drop
        console.log('✅ Using existing preview, converting to GIF for SNS compatibility');
        // Cleanup previous URL before setting new one
        cleanupSpriteUrl(spriteUrl);
        
        if (isEmoticon) {
          // Convert existing preview to GIF blob for better drag-and-drop to SNS
          const gifUrl = await convertToGifBlob(existingPreview);
          setSpriteUrl(gifUrl);
        } else {
          setSpriteUrl(existingPreview);
        }
      } else {
        // Generate new sprite
        const dataUrl = await spriteSynth.draw(finalConfig);
        
        if (isEmoticon) {
          // Convert to squared emoticon with optional cropping
          const squaredDataUrl = await createSquaredEmoticon(dataUrl, cropSettings);
          // Cleanup previous URL before setting new one
          cleanupSpriteUrl(spriteUrl);
          setSpriteUrl(squaredDataUrl);
        } else {
          // Cleanup previous URL before setting new one
          cleanupSpriteUrl(spriteUrl);
          setSpriteUrl(dataUrl);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Generation failed');
    }

    setIsGenerating(false);
  };

  const createSquaredEmoticon = async (imageDataUrl: string, cropSettings?: { x: number; y: number; width: number; height: number }): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        if (!ctx) {
          resolve(imageDataUrl);
          return;
        }

        if (cropSettings) {
          // Use crop settings to extract specific area
          const { x, y, width, height } = cropSettings;
          
          // Ensure crop area is within image bounds
          const cropX = Math.max(0, Math.min(x, img.width - 1));
          const cropY = Math.max(0, Math.min(y, img.height - 1));
          const cropWidth = Math.min(width, img.width - cropX);
          const cropHeight = Math.min(height, img.height - cropY);
          
          // Create square canvas using the larger crop dimension
          const size = Math.max(cropWidth, cropHeight);
          canvas.width = size;
          canvas.height = size;

          // Fill with transparent background
          ctx.clearRect(0, 0, size, size);

          // Center the cropped area in the square
          const offsetX = (size - cropWidth) / 2;
          const offsetY = (size - cropHeight) / 2;
          
          // Draw the cropped portion
          ctx.drawImage(
            img,
            cropX, cropY, cropWidth, cropHeight,  // Source rectangle
            offsetX, offsetY, cropWidth, cropHeight  // Destination rectangle
          );
        } else {
          // Default behavior - center entire image in square
          const size = Math.max(img.width, img.height);
          canvas.width = size;
          canvas.height = size;

          // Fill with transparent background
          ctx.clearRect(0, 0, size, size);

          // Center the image in the square
          const offsetX = (size - img.width) / 2;
          const offsetY = (size - img.height) / 2;
          
          ctx.drawImage(img, offsetX, offsetY);
        }
        
        // Convert to GIF format for better SNS drag-and-drop compatibility
        canvas.toBlob((blob) => {
          if (blob) {
            const url = URL.createObjectURL(blob);
            resolve(url);
          } else {
            // Fallback to PNG data URL if GIF conversion fails
            resolve(canvas.toDataURL('image/png'));
          }
        }, 'image/gif');
      };
      img.src = imageDataUrl;
    });
  };

  const downloadSprite = (format: 'png' | 'gif' = 'png') => {
    if (spriteUrl) {
      if (format === 'gif') {
        downloadAsGif();
      } else {
        const link = document.createElement('a');
        link.href = spriteUrl;
        const filename = mode === 'emoticon' 
          ? `emoticon_${spriteConfig.face || 'unknown'}.png`
          : `sprite_${spriteConfig.dress}_${spriteConfig.face}_${spriteConfig.pose}.png`;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    }
  };

  const downloadAsGif = async () => {
    if (!spriteUrl) return;

    try {
      // Create a canvas and draw the image
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();
      
      img.onload = () => {
        canvas.width = img.width;
        canvas.height = img.height;
        
        if (!ctx) return;
        
        // Draw the image onto canvas
        ctx.drawImage(img, 0, 0);
        
        // Convert to blob and download
        canvas.toBlob((blob) => {
          if (blob) {
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            
            const filename = mode === 'emoticon' 
              ? `emoticon_${spriteConfig.face || 'unknown'}.gif`
              : `sprite_${spriteConfig.dress}_${spriteConfig.face}_${spriteConfig.pose}.gif`;
            
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
          }
        }, 'image/gif');
      };
      
      img.src = spriteUrl;
    } catch (error) {
      console.error('Failed to convert to GIF:', error);
    }
  };

  const copyToClipboard = async () => {
    if (!spriteUrl) return;

    try {
      // Convert data URL to blob
      const response = await fetch(spriteUrl);
      const blob = await response.blob();
      
      // Copy to clipboard
      await navigator.clipboard.write([
        new ClipboardItem({
          [blob.type]: blob
        })
      ]);
      
      // Show success feedback
      alert('✅ Emoticon copied to clipboard!');
    } catch (error) {
      console.error('Failed to copy to clipboard:', error);
      alert('❌ Failed to copy to clipboard. Please use the download button instead.');
    }
  };

  const handleDragStart = async (e: React.DragEvent<HTMLImageElement>) => {
    if (!spriteUrl) return;

    try {
      // Set up drag data for better compatibility with various platforms
      const filename = mode === 'emoticon' 
        ? `emoticon_${spriteConfig.face || 'unknown'}.gif`
        : `sprite_${spriteConfig.dress}_${spriteConfig.face}_${spriteConfig.pose}.gif`;
      
      const dt = e.dataTransfer;
      if (dt) {
        dt.effectAllowed = 'copy';
        
        // Set multiple data types for maximum compatibility
        dt.setData('text/uri-list', spriteUrl);
        dt.setData('text/plain', spriteUrl);
        dt.setData('DownloadURL', `image/gif:${filename}:${spriteUrl}`);
        
        // For some applications that expect specific formats
        dt.setData('application/x-moz-file', spriteUrl);
      }
      
      console.log('🎯 Drag started for:', filename, 'URL:', spriteUrl);
    } catch (error) {
      console.error('Failed to prepare drag data:', error);
    }
  };

  const readFileAsText = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(new Error(`Failed to read file: ${file.name}`));
      
      // Detect encoding - try UTF-16 LE first, then UTF-8
      if (file.name.toLowerCase().includes('info') || file.name.endsWith('.txt')) {
        try {
          const testReader = new FileReader();
          testReader.onload = () => {
            const content = testReader.result as string;
            // If content starts with BOM or contains typical info file patterns, use UTF-16 LE
            if (content.startsWith('\ufeff') || content.includes('dress\t') || content.includes('face\t')) {
              reader.readAsText(file, 'utf-16le');
            } else {
              reader.readAsText(file, 'utf-8');
            }
          };
          testReader.readAsText(file, 'utf-16le');
        } catch {
          reader.readAsText(file, 'utf-8');
        }
      } else {
        reader.readAsText(file, 'utf-8');
      }
    });
  };

  const readFileAsBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        // Remove the data URL prefix to get just the base64 content
        const base64 = result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = () => reject(new Error(`Failed to read file: ${file.name}`));
      reader.readAsDataURL(file);
    });
  };

  // Create a File object from text content (for loading saved configurations)
  const createFileFromContent = (content: string, filename: string, type: string = 'text/plain'): File => {
    const blob = new Blob([content], { type });
    return new File([blob], filename, { type });
  };

  const handleLoadConfiguration = async (config: SavedConfiguration) => {
    try {
      setIsProcessing(true);
      setError('');

      // Create File objects from saved content
      const aInfoFile = createFileFromContent(config.aInfoContent, 'a_info.txt');
      const aLayersFile = createFileFromContent(config.aLayersContent, 
        config.aLayersContent.trim().startsWith('[') || config.aLayersContent.trim().startsWith('{') 
          ? 'a_layers.json' 
          : 'a_layers.txt'
      );
      
      const bInfoFile = config.bInfoContent ? createFileFromContent(config.bInfoContent, 'b_info.txt') : undefined;
      const bLayersFile = config.bLayersContent ? createFileFromContent(config.bLayersContent,
        config.bLayersContent.trim().startsWith('[') || config.bLayersContent.trim().startsWith('{') 
          ? 'b_layers.json' 
          : 'b_layers.txt'
      ) : undefined;

      // Assets are not saved in configurations to avoid storage limits
      let assetsFiles: File[] | undefined;

      // Update file config
      const newConfig = {
        a_info_file: aInfoFile,
        b_info_file: bInfoFile,
        a_layers_file: aLayersFile,
        b_layers_file: bLayersFile,
        assets_files: assetsFiles, // Load saved assets files
        character_name: config.characterName
      };
      setFileConfig(newConfig);

      // Store configuration data (without assets)
      setConfigData({
        aInfoContent: config.aInfoContent,
        bInfoContent: config.bInfoContent,
        aLayersContent: config.aLayersContent,
        bLayersContent: config.bLayersContent,
        characterName: config.characterName
        // assetsData: not saved in configurations
      });

      // Auto-process the loaded configuration
      setTimeout(() => {
        processFilesAuto(newConfig);
      }, 100);

      // Clear any previous sprite
      setSpriteUrl('');
      
      // Show success message
      setError(''); // Clear any previous errors
      alert(`Configuration "${config.name}" loaded successfully! Please select your assets folder to generate sprites.`);
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load configuration');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSaveConfiguration = () => {
    // Optional: Show a success toast or update UI state
    console.log('Configuration saved successfully');
  };

  const isFilesProcessed = !!spriteSynth;

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-4 mb-4">
            <h1 className="text-4xl font-bold text-gray-900">
              Kirikiri Sprite Synthesizer
            </h1>
            <ConfigurationManager
              onLoadConfiguration={handleLoadConfiguration}
              onSaveConfiguration={handleSaveConfiguration}
              currentConfigData={configData}
            />
          </div>
          
          {/* Mode Switcher */}
          <div className="flex justify-center mb-6">
            <div className="bg-gray-100 rounded-lg p-1 flex">
              <button
                onClick={() => setMode('sprite')}
                className={`px-6 py-2 rounded-md text-sm font-medium transition-all ${
                  mode === 'sprite'
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                🖼️ Full Sprite
              </button>
              <button
                onClick={() => setMode('emoticon')}
                className={`px-6 py-2 rounded-md text-sm font-medium transition-all ${
                  mode === 'emoticon'
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                😊 Emoticons
              </button>
            </div>
          </div>
          
          <p className="text-gray-600 max-w-2xl mx-auto">
            {mode === 'sprite' 
              ? 'Generate character sprites from Kirikiri visual novel assets. Upload your configuration files and assets to create custom character sprites.'
              : 'Generate squared emoticon images from character faces. Perfect for SNS and messaging apps.'
            }
          </p>
        </div>

        {/* Error Display */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-400 rounded-md">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-red-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm text-red-700">{error}</p>
              </div>
            </div>
          </div>
        )}

        {mode === 'sprite' ? (
          // Full Sprite Generation Mode
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column - File Uploads */}
            <div className="lg:col-span-1">
            <div className="bg-white p-5 rounded-xl shadow-lg border border-gray-200">
              <div className="flex items-center mb-4">
                <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center mr-3">
                  <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                </div>
                <h2 className="text-xl font-semibold text-gray-900">File Upload</h2>
              </div>
              
              <div className="space-y-4">
                <div className="bg-gray-50 p-3 rounded-lg">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Character Name
                  </label>
                  <input
                    type="text"
                    value={fileConfig.character_name || ''}
                    onChange={(e) => handleCharacterNameChange(e.target.value)}
                    placeholder="Enter character name (optional)"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                  <p className="text-xs text-gray-500 mt-1">Helps identify correct asset files</p>
                </div>

                <div className="border-t pt-4">
                  <h3 className="text-sm font-medium text-gray-900 mb-3">Configuration Files</h3>
                  <div className="space-y-3">
                    <FileUpload
                      label="A Info File"
                      accept=".txt"
                      required
                      onChange={(file) => handleFileChange('a_info_file', file)}
                      description="Main configuration file (required)"
                      currentFiles={fileConfig.a_info_file}
                    />

                    <FileUpload
                      label="A Layers File"
                      accept=".txt,.json"
                      required
                      onChange={(file) => handleFileChange('a_layers_file', file)}
                      description="Layer structure definition (required)"
                      currentFiles={fileConfig.a_layers_file}
                    />

                    <FileUpload
                      label="B Info File"
                      accept=".txt"
                      onChange={(file) => handleFileChange('b_info_file', file)}
                      description="Additional configuration file (optional)"
                      currentFiles={fileConfig.b_info_file}
                    />

                    <FileUpload
                      label="B Layers File"
                      accept=".txt,.json"
                      onChange={(file) => handleFileChange('b_layers_file', file)}
                      description="Additional layer structure (optional)"
                      currentFiles={fileConfig.b_layers_file}
                    />
                  </div>
                </div>

                <div className="border-t pt-4">
                  <h3 className="text-sm font-medium text-gray-900 mb-3">Assets</h3>
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                    <FileUpload
                      label="Assets Folder"
                      directory
                      onChange={(files) => handleAssetsChange(files as File[])}
                      description="Select the folder containing your sprite PNG files"
                      currentFiles={fileConfig.assets_files}
                    />
                    
                    <div className="mt-3 pt-3 border-t border-yellow-300">
                      <FileUpload
                        label="Alternative: Select Multiple Files"
                        accept="image/png,image/jpg,image/jpeg"
                        multiple
                        onChange={(files) => handleAssetsChange(files as File[])}
                        description="If folder selection doesn't work, select all PNG files individually"
                        currentFiles={fileConfig.assets_files}
                      />
                    </div>
                    
                    <p className="text-xs text-blue-600 mt-2">
                      💡 Tip: Use folder selection if possible, or select all PNG files individually
                    </p>
                  </div>
                </div>
              </div>

              {/* Auto-processing status */}
              {isProcessing && (
                <div className="border-t pt-4 mt-4">
                  <div className="flex items-center justify-center py-3 text-blue-600">
                    <div className="w-5 h-5 mr-3 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                    <span className="text-sm font-medium">Processing files automatically...</span>
                  </div>
                </div>
              )}

              {isFilesProcessed && !isProcessing && (
                <div className="border-t pt-4 mt-4">
                  <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                    <p className="text-sm text-green-700 text-center flex items-center justify-center">
                      <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      Files processed successfully
                    </p>
                  </div>
                </div>
              )}

              {!isFilesProcessed && !isProcessing && fileConfig.a_info_file && fileConfig.a_layers_file && (
                <div className="border-t pt-4 mt-4">
                  <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-sm text-blue-700 text-center flex items-center justify-center">
                      <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      Files will be processed automatically
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Middle Column - Sprite Configuration */}
          <div className="lg:col-span-1">
            {isFilesProcessed ? (
              <div className="bg-white p-5 rounded-xl shadow-lg border border-gray-200">
                <div className="flex items-center mb-4">
                  <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center mr-3">
                    <svg className="w-4 h-4 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  </div>
                  <h2 className="text-xl font-semibold text-gray-900">Sprite Config</h2>
                </div>
                
                <ConfigForm
                  onConfigChange={setSpriteConfig}
                  onGenerate={() => generateSprite()}
                  isGenerating={isGenerating}
                  availableOptions={availableOptions}
                />
              </div>
            ) : (
              <div className="bg-white p-5 rounded-xl shadow-lg border border-gray-200">
                <div className="flex items-center mb-4">
                  <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center mr-3">
                    <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  </div>
                  <h2 className="text-xl font-semibold text-gray-900">Sprite Config</h2>
                </div>
                
                <div className="text-center py-12">
                  <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
                    <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Files Required</h3>
                    <p className="text-gray-600">Upload your configuration files to unlock sprite generation options</p>
                </div>
              </div>
            )}
          </div>

          {/* Right Column - Image Preview */}
          <div className="lg:col-span-1">
            <div className="bg-white p-5 rounded-xl shadow-lg border border-gray-200">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center">
                  <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center mr-3">
                    <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <h2 className="text-xl font-semibold text-gray-900">Preview</h2>
                </div>
                {spriteUrl && (
                  <button
                    onClick={() => downloadSprite('png')}
                    className="px-3 py-1.5 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 transition-colors flex items-center"
                  >
                    <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    Download PNG
                  </button>
                )}
              </div>
              
              <div className="border-2 border-dashed border-gray-300 rounded-lg min-h-96 flex items-center justify-center bg-gray-50 relative overflow-hidden">
                {isGenerating ? (
                  <div className="text-center">
                    <div className="w-12 h-12 mx-auto mb-4 border-4 border-green-600 border-t-transparent rounded-full animate-spin"></div>
                    <h3 className="font-medium text-gray-900 mb-2">Generating Sprite</h3>
                    <p className="text-gray-600">Creating your character sprite...</p>
                  </div>
                ) : error && isFilesProcessed ? (
                  <div className="text-center text-red-600 p-8">
                    <div className="w-12 h-12 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5C3.312 18.333 4.274 20 5.814 20z" />
                      </svg>
                    </div>
                    <h3 className="text-lg font-medium mb-2">Generation Error</h3>
                    <p className="text-sm">{error}</p>
                  </div>
                ) : spriteUrl ? (
                  <div className="max-w-full max-h-full overflow-auto p-4">
                    <img
                      src={spriteUrl}
                      alt="Generated sprite"
                      className="max-w-full h-auto rounded-lg shadow-sm mx-auto"
                      style={{ imageRendering: 'pixelated' }}
                    />
                  </div>
                ) : (
                  <div className="text-center text-gray-500 p-8">
                    <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
                      <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No Sprite Generated</h3>
                    <p className="text-gray-600">Upload files and configure settings to generate your sprite</p>
                  </div>
                )}
              </div>

              {spriteUrl && (
                <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-start">
                    <svg className="w-5 h-5 text-green-600 mr-2 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
      <div>
                      <p className="text-sm font-medium text-green-800">Sprite Generated Successfully!</p>
                      <p className="text-xs text-green-700 mt-1">Right-click to save, or use the download button above.</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
          </div>
        ) : (
          // Emoticons Generation Mode
          <div className="max-w-4xl mx-auto">
            {/* File Uploads Section (shared) */}
            <div className="mb-8 bg-white p-5 rounded-xl shadow-lg border border-gray-200">
              <div className="flex items-center mb-4">
                <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center mr-3">
                  <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                </div>
                <h2 className="text-xl font-semibold text-gray-900">Setup Files</h2>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <div className="bg-gray-50 p-3 rounded-lg mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Character Name
                    </label>
                    <input
                      type="text"
                      value={fileConfig.character_name || ''}
                      onChange={(e) => handleCharacterNameChange(e.target.value)}
                      placeholder="Enter character name (optional)"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                    <p className="text-xs text-gray-500 mt-1">Helps identify correct asset files</p>
                  </div>

                  <div className="space-y-3">
                    <FileUpload
                      label="A Info File"
                      accept=".txt"
                      required
                      onChange={(file) => handleFileChange('a_info_file', file)}
                      description="Main configuration file (required)"
                      currentFiles={fileConfig.a_info_file}
                    />

                    <FileUpload
                      label="A Layers File"
                      accept=".txt,.json"
                      required
                      onChange={(file) => handleFileChange('a_layers_file', file)}
                      description="Layer structure definition (required)"
                      currentFiles={fileConfig.a_layers_file}
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <FileUpload
                    label="Assets Folder"
                    directory
                    onChange={(files) => handleAssetsChange(files as File[])}
                    description="Select the folder containing your sprite PNG files"
                    currentFiles={fileConfig.assets_files}
                  />
                  
                  <div className="mt-3 pt-3 border-t border-yellow-300">
                    <FileUpload
                      label="Alternative: Select Multiple Files"
                      accept="image/png,image/jpg,image/jpeg"
                      multiple
                      onChange={(files) => handleAssetsChange(files as File[])}
                      description="If folder selection doesn't work, select all PNG files individually"
                      currentFiles={fileConfig.assets_files}
                    />
                  </div>
                </div>
              </div>

              {/* Processing Status */}
              {isProcessing && (
                <div className="border-t pt-4 mt-4">
                  <div className="flex items-center justify-center py-3 text-blue-600">
                    <div className="w-5 h-5 mr-3 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                    <span className="text-sm font-medium">Processing files automatically...</span>
                  </div>
                </div>
              )}

              {isFilesProcessed && !isProcessing && (
                <div className="border-t pt-4 mt-4">
                  <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                    <p className="text-sm text-green-700 text-center flex items-center justify-center">
                      <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      Files processed successfully - Ready to generate emoticons!
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Emoticons Generator */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <EmoticonsGenerator
                  spriteSynth={spriteSynth}
                  availableOptions={availableOptions}
                  isGenerating={isGenerating}
                  onGenerate={generateSprite}
                />
              </div>

              {/* Preview Column */}
              <div className="lg:col-span-1">
                <div className="bg-white p-5 rounded-xl shadow-lg border border-gray-200">
                  <div className="flex items-center mb-4">
                    <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center mr-3">
                      <span className="text-lg">😊</span>
                    </div>
                    <h2 className="text-xl font-semibold text-gray-900">Emoticon Preview</h2>
                  </div>
                  
                  <div className="border-2 border-dashed border-gray-300 rounded-lg min-h-96 flex items-center justify-center bg-gray-50 relative overflow-hidden">
                    {isGenerating ? (
                      <div className="text-center">
                        <div className="w-12 h-12 mx-auto mb-4 border-4 border-green-600 border-t-transparent rounded-full animate-spin"></div>
                        <h3 className="font-medium text-gray-900 mb-2">Generating Emoticon</h3>
                        <p className="text-gray-600">Creating your squared emoticon...</p>
                      </div>
                    ) : error && isFilesProcessed ? (
                      <div className="text-center text-red-600 p-8">
                        <div className="w-12 h-12 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
                          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5C3.312 18.333 4.274 20 5.814 20z" />
                          </svg>
                        </div>
                        <h3 className="text-lg font-medium mb-2">Generation Error</h3>
                        <p className="text-sm">{error}</p>
                      </div>
                    ) : spriteUrl ? (
                      <div className="max-w-full max-h-full overflow-auto p-4 flex flex-col items-center">
                        <img
                          src={spriteUrl}
                          alt="Generated emoticon"
                          className="max-w-full h-auto rounded-lg shadow-sm mb-4 cursor-grab active:cursor-grabbing transition-all hover:shadow-lg hover:scale-105"
                          style={{ imageRendering: 'pixelated' }}
                          draggable={true}
                          onDragStart={handleDragStart}
                          onDragEnd={() => console.log('🎯 Drag ended')}
                          title="Drag this image to your SNS app or messaging platform"
                        />
                        <div className="flex gap-2 mt-2">
                          <button
                            onClick={() => downloadSprite('png')}
                            className="px-3 py-1.5 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 transition-colors flex items-center"
                          >
                            <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            PNG
                          </button>
                          {mode === 'emoticon' && (
                            <>
                              <button
                                onClick={() => downloadSprite('gif')}
                                className="px-3 py-1.5 bg-purple-600 text-white text-sm rounded-lg hover:bg-purple-700 transition-colors flex items-center"
                              >
                                <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 4V2C7 1.45 7.45 1 8 1H16C16.55 1 17 1.45 17 2V4H20C20.55 4 21 4.45 21 5S20.55 6 20 6H4C3.45 6 3 5.55 3 5S3.45 4 4 4H7ZM19 8V19C19 20.1 18.1 21 17 21H7C5.9 21 5 20.1 5 19V8H19ZM9 10V19H11V10H9ZM13 10V19H15V10H13Z" />
                                </svg>
                                GIF
                              </button>
                              <button
                                onClick={copyToClipboard}
                                className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors flex items-center"
                              >
                                <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                </svg>
                                Copy
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="text-center text-gray-500 p-8">
                        <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
                          <span className="text-2xl">😊</span>
                        </div>
                        <h3 className="text-lg font-medium text-gray-900 mb-2">No Emoticon Generated</h3>
                        <p className="text-gray-600">Select face expression and generate your emoticon</p>
                      </div>
                    )}
                  </div>

                  {spriteUrl && (
                    <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                      <div className="flex items-start">
                        <svg className="w-5 h-5 text-green-600 mr-2 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        <div>
                          <p className="text-sm font-medium text-green-800">Emoticon Generated Successfully!</p>
                          <p className="text-xs text-green-700 mt-1">
                            💡 <strong>Sharing Tips:</strong><br/>
                            • Try dragging the image directly to your SNS app<br/>
                            • Use "Copy" button then paste in chat apps<br/>
                            • Download as GIF for universal compatibility
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="mt-12 text-center text-gray-500 text-sm">
          <p>
            Built with React, TypeScript, and Tailwind CSS. 
            Pure client-side implementation - no backend required!
          </p>
        </div>
      </div>
    </div>
  );
}

export default App;
