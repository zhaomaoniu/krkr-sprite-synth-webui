import React, { useState, useEffect, useRef } from 'react';
import type { SpriteConfig } from '../types';
import { SpriteSynth } from '../lib/SpriteSynth';

interface EmoticonsGeneratorProps {
  spriteSynth: SpriteSynth | null;
  availableOptions: {
    dresses?: string[];
    faces?: string[];
    poses?: string[];
  };
  isGenerating: boolean;
  onGenerate: (config: SpriteConfig, isEmoticon: boolean, cropSettings?: CropSettings, existingPreview?: string) => void;
}

interface FaceNameMap {
  [faceId: string]: string;
}

interface CropSettings {
  x: number;
  y: number;
  width: number;
  height: number;
}

type Step = 'select' | 'crop' | 'faces';

const EmoticonsGenerator: React.FC<EmoticonsGeneratorProps> = ({
  spriteSynth,
  availableOptions,
  isGenerating,
  onGenerate
}) => {
  const [currentStep, setCurrentStep] = useState<Step>('select');
  const [selectedDress, setSelectedDress] = useState<string>('');
  const [selectedPose, setSelectedPose] = useState<string>('');
  const [selectedFace, setSelectedFace] = useState<string>('');
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [cropSettings, setCropSettings] = useState<CropSettings>({
    x: 0,
    y: 0,
    width: 512,
    height: 512
  });
  const [facesPreviews, setFacesPreviews] = useState<Record<string, string>>({});
  const [generatingPreviews, setGeneratingPreviews] = useState(false);
  const [failedFaces, setFailedFaces] = useState<string[]>([]);
  const [generationProgress, setGenerationProgress] = useState({ current: 0, total: 0 });
  const [scaledCropSettings, setScaledCropSettings] = useState<CropSettings>(cropSettings);
  const [faceNameMap, setFaceNameMap] = useState<FaceNameMap>({});
  const imageRef = useRef<HTMLImageElement>(null);

  // Update scaled crop settings when crop settings or image changes
  useEffect(() => {
    const updateScaledCropSettings = () => {
      const img = imageRef.current;
      if (img && img.naturalWidth && img.naturalHeight && img.clientWidth && img.clientHeight) {
        const scaleX = img.clientWidth / img.naturalWidth;
        const scaleY = img.clientHeight / img.naturalHeight;
        
        setScaledCropSettings({
          x: cropSettings.x * scaleX,
          y: cropSettings.y * scaleY,
          width: cropSettings.width * scaleX,
          height: cropSettings.height * scaleY
        });
      } else {
        // Fallback to original settings if image not loaded
        setScaledCropSettings(cropSettings);
      }
    };

    updateScaledCropSettings();
    
    // Also update when window resizes (in case image scale changes)
    const handleResize = () => {
      setTimeout(updateScaledCropSettings, 100); // Small delay to ensure layout is updated
    };
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [cropSettings]);

  // Extract face names from the sprite synth parser
  useEffect(() => {
    if (spriteSynth && availableOptions.faces) {
      const nameMap: FaceNameMap = {};
      
      for (const faceId of availableOptions.faces) {
        try {
          // Try to get face name by parsing with a sample dress and pose
          const sampleConfig = {
            dress: selectedDress || availableOptions.dresses?.[0] || '',
            face: faceId,
            pose: selectedPose || availableOptions.poses?.[0] || ''
          };
          
          const result = (spriteSynth as any).infoParser?.parse(sampleConfig.dress, sampleConfig.face, sampleConfig.pose);
          if (result?.faces && result.faces.length > 0) {
            // Extract the descriptive name from "表情/01　１笑顔１" format
            const faceName = result.faces[0];
            const match = faceName.match(/表情\/(\d+)　(.+)/);
            if (match) {
              nameMap[faceId] = match[2]; // Use the descriptive part like "１笑顔１"
            } else {
              // Fallback to the full name without the "表情/" prefix
              nameMap[faceId] = faceName.replace(/^表情\//, '');
            }
          } else {
            nameMap[faceId] = faceId; // Fallback to face ID
          }
        } catch (error) {
          nameMap[faceId] = faceId; // Fallback to face ID if parsing fails
        }
      }
      
      setFaceNameMap(nameMap);
    }
  }, [spriteSynth, availableOptions.faces, selectedDress, selectedPose]);

  const handleDressAndPoseNext = async () => {
    if (!spriteSynth || !selectedDress || !selectedPose) {
      return;
    }

    try {
      // Generate a preview with the first available face to set up crop settings
      const firstFace = availableOptions.faces?.[0];
      if (!firstFace) return;

      const config = {
        dress: selectedDress,
        face: firstFace,
        pose: selectedPose
      };
      
      const fullSpriteUrl = await spriteSynth.draw(config);
      setPreviewUrl(fullSpriteUrl);
      
      // Auto-detect face area (simple heuristic - center top portion)
      const img = new Image();
      img.onload = () => {
        const faceWidth = Math.min(img.width * 0.4, 512);
        const faceHeight = Math.min(img.height * 0.3, 512);
        const faceX = (img.width - faceWidth) / 2;
        const faceY = img.height * 0.1; // Face is usually in top portion
        
        setCropSettings({
          x: Math.max(0, faceX),
          y: Math.max(0, faceY),
          width: faceWidth,
          height: faceHeight
        });
      };
      img.src = fullSpriteUrl;
      
      setCurrentStep('crop');
    } catch (error) {
      console.error('Failed to generate preview:', error);
    }
  };

  const handleCropNext = async () => {
    if (!spriteSynth || !selectedDress || !selectedPose || !availableOptions.faces) {
      return;
    }

    setGeneratingPreviews(true);
    setFacesPreviews({}); // Clear previous previews
    setFailedFaces([]); // Clear previous failures
    setGenerationProgress({ current: 0, total: availableOptions.faces.length });

    try {
      console.log(`🚀 Starting generation for ${availableOptions.faces.length} faces`);
      
      // Generate previews sequentially (simpler and more reliable than parallel)
      for (let i = 0; i < availableOptions.faces.length; i++) {
        const face = availableOptions.faces[i];
        
        try {
          const config = {
            dress: selectedDress,
            face: face,
            pose: selectedPose
          };
          
          console.log(`Generating preview ${i + 1}/${availableOptions.faces.length} for face: ${face}`);
          
          const fullSpriteUrl = await spriteSynth.draw(config);
          const croppedUrl = await applyCropToImage(fullSpriteUrl, cropSettings);
          
          // Update previews immediately as each one completes
          setFacesPreviews(prev => ({
            ...prev,
            [face]: croppedUrl
          }));
          
          console.log(`✅ Successfully generated preview for face: ${face}`);
          
        } catch (faceError) {
          console.warn(`❌ Failed to generate preview for face: ${face}`, faceError);
          setFailedFaces(prev => [...prev, face]);
        }
        
        // Update progress
        setGenerationProgress({ current: i + 1, total: availableOptions.faces.length });
      }
      
      const successCount = Object.keys(facesPreviews).length;
      console.log(`🎉 Face preview generation complete: ${successCount}/${availableOptions.faces.length} successful`);
      
      setCurrentStep('faces');
    } catch (error) {
      console.error('Failed to generate face previews:', error);
    } finally {
      setGeneratingPreviews(false);
    }
  };

  const applyCropToImage = async (imageDataUrl: string, cropSettings: CropSettings): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        if (!ctx) {
          resolve(imageDataUrl);
          return;
        }

        const { x, y, width, height } = cropSettings;
        
        // Ensure crop area is within image bounds
        const cropX = Math.max(0, Math.min(x, img.width - 1));
        const cropY = Math.max(0, Math.min(y, img.height - 1));
        const cropWidth = Math.min(width, img.width - cropX);
        const cropHeight = Math.min(height, img.height - cropY);
        
        // Create square canvas
        const size = Math.max(cropWidth, cropHeight, 128); // Minimum size for preview
        canvas.width = size;
        canvas.height = size;

        // Fill with transparent background
        ctx.clearRect(0, 0, size, size);

        // Center the cropped area
        const offsetX = (size - cropWidth) / 2;
        const offsetY = (size - cropHeight) / 2;
        
        // Draw the cropped portion
        ctx.drawImage(
          img,
          cropX, cropY, cropWidth, cropHeight,
          offsetX, offsetY, cropWidth, cropHeight
        );
        
        resolve(canvas.toDataURL('image/png'));
      };
      img.src = imageDataUrl;
    });
  };

  const handleFaceSelect = async (face: string) => {
    setSelectedFace(face);
    
    // Use the existing preview directly instead of regenerating
    const existingPreview = facesPreviews[face];
    if (existingPreview && selectedDress && selectedPose) {
      console.log(`✅ Using existing preview for face: ${face} (avoiding regeneration)`);
      onGenerate({
        dress: selectedDress,
        face: face,
        pose: selectedPose
      }, true, cropSettings, existingPreview);
    } else if (selectedDress && selectedPose) {
      // Fallback to regeneration if preview doesn't exist
      console.log(`⚠️ No existing preview for face: ${face}, regenerating...`);
      onGenerate({
        dress: selectedDress,
        face: face,
        pose: selectedPose
      }, true, cropSettings);
    }
  };

  const handleCropChange = (field: keyof CropSettings, value: number) => {
    setCropSettings(prev => ({
      ...prev,
      [field]: Math.max(0, value)
    }));
  };

  const handleBack = () => {
    if (currentStep === 'crop') {
      setCurrentStep('select');
      setPreviewUrl('');
    } else if (currentStep === 'faces') {
      setCurrentStep('crop');
      setFacesPreviews({});
      setFailedFaces([]);
      setGenerationProgress({ current: 0, total: 0 });
      setSelectedFace('');
    }
  };

  const handleReset = () => {
    setCurrentStep('select');
    setSelectedDress('');
    setSelectedPose('');
    setSelectedFace('');
    setPreviewUrl('');
    setFacesPreviews({});
    setFailedFaces([]);
    setGenerationProgress({ current: 0, total: 0 });
    setCropSettings({
      x: 0,
      y: 0,
      width: 512,
      height: 512
    });
  };

  if (!spriteSynth) {
    return (
      <div className="bg-white p-8 rounded-xl shadow-lg border border-gray-200">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
            <span className="text-2xl">😊</span>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">Upload Files First</h3>
          <p className="text-gray-600">Please upload your configuration files to start generating emoticons</p>
        </div>
      </div>
    );
  }

  const getStepTitle = () => {
    switch (currentStep) {
      case 'select': return 'Step 1: Select Dress & Pose';
      case 'crop': return 'Step 2: Configure Crop Area';
      case 'faces': return 'Step 3: Choose Face & Generate';
      default: return 'Emoticons Generator';
    }
  };

  const getStepDescription = () => {
    switch (currentStep) {
      case 'select': return 'Choose the dress and pose for your emoticon';
      case 'crop': return 'Set the crop area to focus on the face';
      case 'faces': return 'Preview face expressions and click one to generate instantly';
      default: return 'Create squared emoticons perfect for SNS and messaging!';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header with Progress */}
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">{getStepTitle()}</h2>
        <p className="text-gray-600 mb-4">{getStepDescription()}</p>
        
        {/* Progress Bar */}
        <div className="flex justify-center mb-4">
          <div className="flex items-center space-x-2">
            {['select', 'crop', 'faces'].map((step, index) => (
              <React.Fragment key={step}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
                  currentStep === step ? 'bg-blue-600 text-white' :
                  ['select', 'crop', 'faces'].indexOf(currentStep) > index ? 'bg-green-500 text-white' :
                  'bg-gray-300 text-gray-600'
                }`}>
                  {index + 1}
                </div>
                {index < 2 && (
                  <div className={`w-8 h-1 ${
                    ['select', 'crop', 'faces'].indexOf(currentStep) > index ? 'bg-green-500' : 'bg-gray-300'
                  }`} />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Navigation Buttons */}
        <div className="flex justify-center gap-3">
          {currentStep !== 'select' && (
            <button
              onClick={handleBack}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 font-medium transition-colors"
            >
              ← Back
            </button>
          )}
          <button
            onClick={handleReset}
            className="px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 font-medium transition-colors"
          >
            🔄 Reset
          </button>
        </div>
      </div>

      {/* Step Content */}
      {currentStep === 'select' && (
        <div className="space-y-6">
          {/* Dress Selection */}
          <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">👗 Select Dress</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {availableOptions.dresses?.map((dress) => (
                <button
                  key={dress}
                  onClick={() => setSelectedDress(dress)}
                  className={`p-3 rounded-lg border-2 text-sm font-medium transition-all duration-200 ${
                    selectedDress === dress
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-gray-200 bg-gray-50 text-gray-700 hover:border-gray-300 hover:bg-gray-100'
                  }`}
                >
                  {dress}
                </button>
              )) || (
                <p className="text-gray-500 col-span-full text-center py-4">No dresses available</p>
              )}
            </div>
          </div>

          {/* Pose Selection */}
          <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">🎭 Select Pose</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {availableOptions.poses?.map((pose) => (
                <button
                  key={pose}
                  onClick={() => setSelectedPose(pose)}
                  className={`p-3 rounded-lg border-2 text-sm font-medium transition-all duration-200 ${
                    selectedPose === pose
                      ? 'border-green-500 bg-green-50 text-green-700'
                      : 'border-gray-200 bg-gray-50 text-gray-700 hover:border-gray-300 hover:bg-gray-100'
                  }`}
                >
                  {pose}
                </button>
              )) || (
                <p className="text-gray-500 col-span-full text-center py-4">No poses available</p>
              )}
            </div>
          </div>

          {/* Next Button */}
          <div className="text-center">
            <button
              onClick={handleDressAndPoseNext}
              disabled={!selectedDress || !selectedPose || isGenerating}
              className={`px-8 py-3 rounded-lg font-medium transition-all duration-200 ${
                !selectedDress || !selectedPose || isGenerating
                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  : 'bg-blue-600 text-white hover:bg-blue-700 shadow-md hover:shadow-lg transform hover:-translate-y-0.5'
              }`}
            >
              {isGenerating ? (
                <div className="flex items-center">
                  <div className="w-5 h-5 mr-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Loading...
                </div>
              ) : (
                'Next: Configure Crop →'
              )}
            </button>
            {(!selectedDress || !selectedPose) && (
              <p className="text-sm text-gray-500 mt-2">Please select both dress and pose</p>
            )}
          </div>
        </div>
      )}

      {currentStep === 'crop' && (
        <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">🎯 Crop Settings</h3>
          <p className="text-sm text-gray-600 mb-4">
            Selected: <span className="font-medium">{selectedDress}</span> + <span className="font-medium">{selectedPose}</span>
          </p>
          
          <div className="space-y-4">
            {/* Preview Image with Crop Overlay */}
            <div className="relative inline-block max-w-full">
              <img
                ref={imageRef}
                src={previewUrl}
                alt="Preview"
                className="max-w-full max-h-64 rounded-lg border"
                style={{ imageRendering: 'pixelated' }}
                onLoad={() => {
                  // Update scaled crop settings when image loads
                  const img = imageRef.current;
                  if (img && img.naturalWidth && img.naturalHeight) {
                    const scaleX = img.clientWidth / img.naturalWidth;
                    const scaleY = img.clientHeight / img.naturalHeight;
                    
                    setScaledCropSettings({
                      x: cropSettings.x * scaleX,
                      y: cropSettings.y * scaleY,
                      width: cropSettings.width * scaleX,
                      height: cropSettings.height * scaleY
                    });
                  }
                }}
              />
              <div
                className="absolute border-2 border-red-500 bg-red-200 bg-opacity-30 pointer-events-none"
                style={{
                  left: `${scaledCropSettings.x}px`,
                  top: `${scaledCropSettings.y}px`,
                  width: `${scaledCropSettings.width}px`,
                  height: `${scaledCropSettings.height}px`
                }}
              >
                <div className="absolute -top-6 left-0 bg-red-500 text-white text-xs px-2 py-1 rounded whitespace-nowrap">
                  Crop Area
                </div>
              </div>
            </div>

            {/* Crop Controls */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">X Position</label>
                <input
                  type="number"
                  value={cropSettings.x}
                  onChange={(e) => handleCropChange('x', parseInt(e.target.value) || 0)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                  min="0"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Y Position</label>
                <input
                  type="number"
                  value={cropSettings.y}
                  onChange={(e) => handleCropChange('y', parseInt(e.target.value) || 0)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                  min="0"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Width</label>
                <input
                  type="number"
                  value={cropSettings.width}
                  onChange={(e) => handleCropChange('width', parseInt(e.target.value) || 1)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                  min="1"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Height</label>
                <input
                  type="number"
                  value={cropSettings.height}
                  onChange={(e) => handleCropChange('height', parseInt(e.target.value) || 1)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                  min="1"
                />
              </div>
            </div>

            {/* Quick Preset Buttons */}
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => {
                  const img = imageRef.current;
                  if (img && img.naturalWidth && img.naturalHeight) {
                    const size = Math.min(img.naturalWidth * 0.4, img.naturalHeight * 0.4);
                    setCropSettings({
                      x: (img.naturalWidth - size) / 2,
                      y: img.naturalHeight * 0.1,
                      width: size,
                      height: size
                    });
                  }
                }}
                className="px-3 py-2 bg-blue-100 text-blue-700 rounded-md text-sm hover:bg-blue-200"
              >
                Face Area
              </button>
              <button
                onClick={() => {
                  const img = imageRef.current;
                  if (img && img.naturalWidth && img.naturalHeight) {
                    const size = Math.min(img.naturalWidth * 0.6, img.naturalHeight * 0.6);
                    setCropSettings({
                      x: (img.naturalWidth - size) / 2,
                      y: (img.naturalHeight - size) / 2,
                      width: size,
                      height: size
                    });
                  }
                }}
                className="px-3 py-2 bg-green-100 text-green-700 rounded-md text-sm hover:bg-green-200"
              >
                Center Square
              </button>
              <button
                onClick={() => {
                  const img = imageRef.current;
                  if (img && img.naturalWidth && img.naturalHeight) {
                    setCropSettings({ 
                      x: 0, 
                      y: 0, 
                      width: Math.min(img.naturalWidth, 512), 
                      height: Math.min(img.naturalHeight, 512) 
                    });
                  } else {
                    setCropSettings({ x: 0, y: 0, width: 512, height: 512 });
                  }
                }}
                className="px-3 py-2 bg-gray-100 text-gray-700 rounded-md text-sm hover:bg-gray-200"
              >
                Reset
              </button>
            </div>

            {/* Next Button */}
            <div className="text-center pt-4">
              <button
                onClick={handleCropNext}
                disabled={generatingPreviews}
                className={`px-8 py-3 rounded-lg font-medium transition-all duration-200 ${
                  generatingPreviews
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'bg-blue-600 text-white hover:bg-blue-700 shadow-md hover:shadow-lg transform hover:-translate-y-0.5'
                }`}
              >
                {generatingPreviews ? (
                  <div className="flex items-center">
                    <div className="w-5 h-5 mr-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Generating Previews ({generationProgress.current}/{generationProgress.total})
                  </div>
                ) : (
                  'Next: Preview Faces →'
                )}
              </button>
              
              {/* Progress Bar */}
              {generatingPreviews && generationProgress.total > 0 && (
                <div className="mt-4">
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${(generationProgress.current / generationProgress.total) * 100}%` }}
                    ></div>
                  </div>
                  <p className="text-sm text-gray-600 mt-2">
                    {generationProgress.current} of {generationProgress.total} faces generated
                    {failedFaces.length > 0 && (
                      <span className="text-amber-600 ml-2">
                        ({failedFaces.length} failed)
                      </span>
                    )}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {currentStep === 'faces' && (
        <div className="bg-white p-8 rounded-xl shadow-lg border border-gray-200">
          <div className="mb-6">
            <h3 className="text-xl font-semibold text-gray-900 mb-3">😊 Choose Face Expression</h3>
            <div className="flex flex-wrap items-center gap-4 text-sm">
              <p className="text-gray-600">
                Click on a face to instantly generate your emoticon.
              </p>
              {Object.keys(facesPreviews).length > 0 && (
                <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full font-medium">
                  ✅ {Object.keys(facesPreviews).length} generated
                </span>
              )}
              {failedFaces.length > 0 && (
                <span className="px-3 py-1 bg-amber-100 text-amber-700 rounded-full font-medium">
                  ⚠️ {failedFaces.length} failed
                </span>
              )}
            </div>
            
            {selectedFace && (
              <div className="mt-4 p-4 bg-purple-50 border border-purple-200 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                  <span className="text-sm font-medium text-purple-700">
                    Selected: {selectedFace} • {faceNameMap[selectedFace] || 'Expression'}
                  </span>
                  <span className="text-xs text-purple-600">
                    ({selectedDress} + {selectedPose})
                  </span>
                </div>
              </div>
            )}
          </div>
          
          {/* Failed Faces Warning */}
          {failedFaces.length > 0 && (
            <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-lg">
              <p className="text-sm text-amber-700">
                <span className="font-medium">⚠️ Some faces failed to generate:</span> {failedFaces.join(', ')}
              </p>
              <p className="text-xs text-amber-600 mt-1">
                This may be due to missing assets or parsing issues. You can still select from the successfully generated faces.
              </p>
            </div>
          )}
          
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {availableOptions.faces?.map((face) => {
              const isFailed = failedFaces.includes(face);
              const hasPreview = facesPreviews[face];
              const faceName = faceNameMap[face] || face;
              
              return (
                <button
                  key={face}
                  onClick={() => hasPreview ? handleFaceSelect(face) : null}
                  disabled={isFailed || !hasPreview}
                  className={`p-4 rounded-xl border-2 transition-all duration-200 text-left group min-h-[220px] ${
                    selectedFace === face
                      ? 'border-purple-500 bg-purple-50 ring-2 ring-purple-200 shadow-lg'
                      : isFailed
                      ? 'border-red-200 bg-red-50 opacity-50 cursor-not-allowed'
                      : hasPreview
                      ? 'border-gray-200 bg-gray-50 hover:border-purple-300 hover:bg-purple-50 hover:shadow-lg hover:scale-[1.02]'
                      : 'border-gray-200 bg-gray-50 opacity-50 cursor-wait'
                  }`}
                >
                  {hasPreview ? (
                    <div className="aspect-square mb-3 rounded-lg overflow-hidden bg-white shadow-sm">
                      <img
                        src={facesPreviews[face]}
                        alt={faceName}
                        className="w-full h-full object-cover"
                        style={{ imageRendering: 'pixelated' }}
                      />
                    </div>
                  ) : isFailed ? (
                    <div className="aspect-square mb-3 bg-red-100 rounded-lg flex items-center justify-center">
                      <span className="text-red-500 text-2xl">❌</span>
                    </div>
                  ) : (
                    <div className="aspect-square mb-3 bg-gray-100 rounded-lg flex items-center justify-center">
                      <div className="w-6 h-6 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
                    </div>
                  )}
                  
                  <div className="space-y-2">
                    <div className={`text-sm font-semibold ${isFailed ? 'text-red-700' : selectedFace === face ? 'text-purple-700' : 'text-gray-900'}`}>
                      {isFailed && '❌ '}{face}
                    </div>
                    <div className="text-xs text-gray-600 leading-relaxed min-h-[2.5rem] break-words">
                      {isFailed ? 'Failed to generate' : 
                       hasPreview ? faceName : 'Generating...'}
                    </div>
                  </div>
                  
                  {selectedFace === face && hasPreview && (
                    <div className="mt-2 flex items-center justify-center">
                      <div className="px-2 py-1 bg-purple-500 text-white text-xs rounded-full">
                        ✓ Selected
                      </div>
                    </div>
                  )}
                </button>
              );
            }) || (
              <p className="text-gray-500 col-span-full text-center py-8">No faces available</p>
            )}
          </div>
        </div>
      )}

    </div>
  );
};

export default EmoticonsGenerator;
