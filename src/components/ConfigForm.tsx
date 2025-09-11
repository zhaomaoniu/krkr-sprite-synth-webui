import React, { useState } from 'react';
import type { SpriteConfig } from '../types';

interface ConfigFormProps {
  onConfigChange: (config: SpriteConfig) => void;
  onGenerate: () => void;
  isGenerating: boolean;
  availableOptions?: {
    dresses?: string[];
    faces?: string[];
    poses?: string[];
  };
}

const ConfigForm: React.FC<ConfigFormProps> = ({
  onConfigChange,
  onGenerate,
  isGenerating,
  availableOptions
}) => {
  const [config, setConfig] = useState<SpriteConfig>({
    dress: '',
    face: '',
    pose: ''
  });

  const handleChange = (field: keyof SpriteConfig, value: string) => {
    const newConfig = { ...config, [field]: value };
    setConfig(newConfig);
    onConfigChange(newConfig);
  };

  const isFormValid = config.dress && config.face && config.pose;

  return (
    <div>
      <div className="mb-4">
        <p className="text-sm text-gray-600">Configure your sprite parameters below</p>
      </div>
      
      <div className="space-y-3">
        {/* Dress Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Dress <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <input
              type="text"
              value={config.dress}
              onChange={(e) => handleChange('dress', e.target.value)}
              className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Enter dress name (e.g., 私服)"
              list="dress-options"
            />
            {availableOptions?.dresses && (
              <datalist id="dress-options">
                {availableOptions.dresses.map((dress, index) => (
                  <option key={index} value={dress} />
                ))}
              </datalist>
            )}
          </div>
          <p className="text-xs text-gray-500 mt-0.5">
            The dress/outfit name as defined in the configuration files
          </p>
        </div>

        {/* Face Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Face <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <input
              type="text"
              value={config.face}
              onChange={(e) => handleChange('face', e.target.value)}
              className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Enter face expression (e.g., 01)"
              list="face-options"
            />
            {availableOptions?.faces && (
              <datalist id="face-options">
                {availableOptions.faces.map((face, index) => (
                  <option key={index} value={face} />
                ))}
              </datalist>
            )}
          </div>
          <p className="text-xs text-gray-500 mt-0.5">
            The facial expression identifier
          </p>
        </div>

        {/* Pose Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Pose <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <input
              type="text"
              value={config.pose}
              onChange={(e) => handleChange('pose', e.target.value)}
              className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Enter pose number (e.g., 1)"
              list="pose-options"
            />
            {availableOptions?.poses && (
              <datalist id="pose-options">
                {availableOptions.poses.map((pose, index) => (
                  <option key={index} value={pose} />
                ))}
              </datalist>
            )}
          </div>
          <p className="text-xs text-gray-500 mt-0.5">
            The pose/position identifier
          </p>
        </div>
      </div>

      {/* Generate Button */}
      <div className="border-t pt-4 mt-4">
        <button
          onClick={onGenerate}
          disabled={!isFormValid || isGenerating}
          className={`w-full py-3 px-4 rounded-lg font-medium transition-all duration-200 ${
            !isFormValid || isGenerating
              ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
              : 'bg-gradient-to-r from-purple-600 to-purple-700 text-white hover:from-purple-700 hover:to-purple-800 shadow-md hover:shadow-lg transform hover:-translate-y-0.5'
          }`}
        >
          {isGenerating ? (
            <div className="flex items-center justify-center">
              <div className="w-5 h-5 mr-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              Generating Sprite...
            </div>
          ) : (
            <div className="flex items-center justify-center">
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              Generate Sprite
            </div>
          )}
        </button>

        {!isFormValid && (
          <div className="mt-3 p-2 bg-amber-50 border border-amber-200 rounded-lg">
            <p className="text-xs text-amber-700 text-center flex items-center justify-center">
              <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5C3.312 18.333 4.274 20 5.814 20z" />
              </svg>
              Please fill in all required fields
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ConfigForm;
