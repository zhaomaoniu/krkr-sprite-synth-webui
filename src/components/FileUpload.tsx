import React, { useState } from 'react';

// TypeScript declaration for webkitdirectory and directory attributes
declare module 'react' {
  interface InputHTMLAttributes<T> extends HTMLAttributes<T> {
    webkitdirectory?: boolean;
    directory?: string;
  }
}

interface FileUploadProps {
  label: string;
  accept?: string;
  multiple?: boolean;
  directory?: boolean; // New prop for directory selection
  required?: boolean;
  onChange: (files: File | File[] | null) => void;
  className?: string;
  description?: string;
  currentFiles?: File | File[] | null;
}

const FileUpload: React.FC<FileUploadProps> = ({
  label,
  accept = "*",
  multiple = false,
  directory = false,
  required = false,
  onChange,
  className = "",
  description,
  currentFiles
}) => {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<string[]>([]);

  // Update selected files when currentFiles prop changes
  React.useEffect(() => {
    if (currentFiles) {
      if (Array.isArray(currentFiles)) {
        setSelectedFiles(currentFiles.map(f => f.name));
      } else {
        setSelectedFiles([currentFiles.name]);
      }
    } else {
      setSelectedFiles([]);
    }
  }, [currentFiles]);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (directory) {
      // Directory selection via drag & drop doesn't work in browsers
      console.log('[DEBUG FileUpload] Drag & drop attempted for directory, but this is not supported');
      alert('Drag & drop doesn\'t work for folders. Please click to select your folder instead.');
      return;
    }

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      handleFiles(e.target.files);
    }
  };

  const handleFiles = (fileList: FileList) => {
    const files = Array.from(fileList);
    console.log('[DEBUG FileUpload] handleFiles called with fileList:', fileList);
    console.log('[DEBUG FileUpload] Files array:', files);
    console.log('[DEBUG FileUpload] File details:', files.map(f => ({
      name: f.name,
      type: f.type,
      size: f.size,
      webkitRelativePath: f.webkitRelativePath || 'no path'
    })));
    console.log('[DEBUG FileUpload] Directory mode:', directory);
    
    setSelectedFiles(files.map(f => f.name));
    
    // For directory selection, always return array of files
    // For single file selection, return single file
    // For multiple file selection, return array
    if (directory || multiple) {
      console.log('[DEBUG FileUpload] Returning files array with length:', files.length);
      onChange(files);
    } else {
      console.log('[DEBUG FileUpload] Returning single file:', files[0]?.name || 'none');
      onChange(files[0] || null);
    }
  };

  return (
    <div className={`w-full ${className}`}>
      <label className="block text-sm font-medium text-gray-700 mb-2">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>
      
      {description && (
        <p className="text-sm text-gray-500 mb-2">{description}</p>
      )}

      <div
        className={`relative border-2 border-dashed rounded-lg p-4 transition-colors ${
          dragActive && !directory
            ? "border-blue-400 bg-blue-50"
            : directory
            ? "border-blue-300 bg-blue-50"
            : "border-gray-300 hover:border-gray-400"
        }`}
        onDragEnter={directory ? undefined : handleDrag}
        onDragLeave={directory ? undefined : handleDrag}
        onDragOver={directory ? undefined : handleDrag}
        onDrop={directory ? undefined : handleDrop}
      >
        <input
          type="file"
          accept={accept}
          multiple={multiple || directory}
          webkitdirectory={directory}
          directory={directory ? "true" : undefined}
          onChange={handleChange}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          ref={(input) => {
            if (input && directory) {
              // Force set the webkitdirectory property for better browser compatibility
              (input as any).webkitdirectory = true;
              console.log('[DEBUG FileUpload] webkitdirectory set to:', (input as any).webkitdirectory);
            }
          }}
        />
        
        <div className="text-center">
          <div className="mx-auto h-8 w-8 text-gray-400 mb-2">
            <svg fill="none" stroke="currentColor" viewBox="0 0 48 48" aria-hidden="true">
              <path
                d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          
          <p className="text-xs text-gray-600">
            <span className="font-medium text-blue-600 hover:text-blue-500">
              {directory ? 'Click to select folder' : 'Click to upload'}
            </span>{' '}
            {!directory && 'or drag and drop'}
          </p>
          
          {directory ? (
            <div className="text-xs text-gray-500 mt-1">
              <p>⚠️ Must click to select - drag & drop doesn't work for folders</p>
              <p>Select entire folder with all assets</p>
              {navigator.userAgent.includes('Mac') && (
                <p className="text-amber-600 mt-1">
                  🍎 macOS: If you see "Choose Files", try Safari or Chrome
                </p>
              )}
            </div>
          ) : accept !== "*" ? (
            <p className="text-xs text-gray-500 mt-1">
              {accept.replace(/\./g, '').toUpperCase()} files only
            </p>
          ) : null}
        </div>
        
        {selectedFiles.length > 0 && (
          <div className="mt-2 p-2 bg-gray-50 rounded text-xs">
            <p className="font-medium text-gray-700 mb-1">
              {directory ? 'Selected folder contents:' : 'Selected files:'}
            </p>
            <ul className="text-gray-600 space-y-0.5">
              {selectedFiles.slice(0, 3).map((filename, index) => (
                <li key={index} className="truncate">
                  {filename}
                </li>
              ))}
              {selectedFiles.length > 3 && (
                <li className="text-gray-500">
                  +{selectedFiles.length - 3} more files...
                </li>
              )}
            </ul>
            {directory && selectedFiles.length > 0 && (
              <p className="text-gray-500 mt-1 text-xs">
                📁 Total: {selectedFiles.length} files from folder
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default FileUpload;
