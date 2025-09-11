export interface Layer {
  layer_type: number;
  name: string;
  left: number;
  top: number;
  width: number;
  height: number;
  type: number;
  opacity: number;
  visible: number;
  layer_id: number;
  group_layer_id?: number;
  base?: number;
  images?: string;
}

export interface ParseResult {
  dresses: string[];
  faces: string[];
  info_type: string;
}

export interface SpriteConfig {
  dress: string;
  face: string;
  pose: string;
}

export interface FileUploadConfig {
  a_info_file?: File;
  b_info_file?: File;
  a_layers_file?: File;
  b_layers_file?: File;
  assets_files?: File[];  // Changed from assets_path to assets_files array
  character_name?: string;
}

export interface SavedConfiguration {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
  
  // File contents (stored as text)
  aInfoContent: string;
  bInfoContent?: string;
  aLayersContent: string;
  bLayersContent?: string;
  
  // Settings
  characterName?: string;
  
  // Asset folder data (now stores actual files info)
  assetsData?: {
    folderName: string;
    files: Array<{
      name: string;
      path: string;
      content: string; // Base64 encoded content for images
    }>;
  };
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}