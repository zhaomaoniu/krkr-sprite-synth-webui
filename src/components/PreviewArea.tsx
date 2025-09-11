import React from 'react';

interface PreviewAreaProps {
  spriteUrl?: string;
  isLoading?: boolean;
  error?: string;
  onDownload?: () => void;
}

const PreviewArea: React.FC<PreviewAreaProps> = ({
  spriteUrl,
  isLoading = false,
  error,
  onDownload
}) => {
  return (
    <div className="bg-white p-6 rounded-lg shadow-md">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold text-gray-900">Sprite Preview</h2>
        {spriteUrl && (
          <button
            onClick={onDownload}
            className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 transition-colors"
          >
            Download
          </button>
        )}
      </div>

      <div className="border-2 border-dashed border-gray-300 rounded-lg min-h-96 flex items-center justify-center bg-gray-50">
        {isLoading ? (
          <div className="text-center">
            <div className="w-12 h-12 mx-auto mb-4 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-gray-600">Generating sprite...</p>
          </div>
        ) : error ? (
          <div className="text-center text-red-600 p-8">
            <div className="w-12 h-12 mx-auto mb-4">
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5C3.312 18.333 4.274 20 5.814 20z"
                />
              </svg>
            </div>
            <h3 className="text-lg font-medium mb-2">Generation Error</h3>
            <p className="text-sm">{error}</p>
          </div>
        ) : spriteUrl ? (
          <div className="max-w-full max-h-full overflow-auto">
            <img
              src={spriteUrl}
              alt="Generated sprite"
              className="max-w-full h-auto rounded-md shadow-sm"
              style={{ imageRendering: 'pixelated' }}
            />
          </div>
        ) : (
          <div className="text-center text-gray-500 p-8">
            <div className="w-12 h-12 mx-auto mb-4">
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
            </div>
            <p>No sprite generated yet</p>
            <p className="text-sm mt-1">Upload your files and generate a sprite to see it here</p>
          </div>
        )}
      </div>

      {spriteUrl && (
        <div className="mt-4 text-sm text-gray-600">
          <p>✓ Sprite generated successfully</p>
          <p className="mt-1">Right-click the image and select "Save as..." to download, or use the download button above.</p>
        </div>
      )}
    </div>
  );
};

export default PreviewArea;
