import type { Layer } from '../types';

export interface DrawOptions {
  characterName?: string;
  infoType: string;
  assetsMap?: Map<string, string>;
}

export class SpriteDrawer {
  private imageCache: Map<string, HTMLImageElement> = new Map();
  private assetsMap?: Map<string, string>;

  setAssetsMap(assetsMap?: Map<string, string>) {
    // Clear cache when assets change
    this.imageCache.clear();
    this.assetsMap = assetsMap;
    console.log('[DEBUG SpriteDrawer] setAssetsMap called, size:', assetsMap?.size || 0);
    if (assetsMap) {
      console.log('[DEBUG SpriteDrawer] Available files:', Array.from(assetsMap.keys()));
    }
  }

  private async loadImage(fileName: string, dataUrl?: string): Promise<HTMLImageElement> {
    if (this.imageCache.has(fileName)) {
      return this.imageCache.get(fileName)!;
    }

    if (!dataUrl) {
      throw new Error(`No data URL provided for image: ${fileName}`);
    }

    return new Promise((resolve, reject) => {
      const img = new Image();
      
      img.onload = () => {
        this.imageCache.set(fileName, img);
        resolve(img);
      };
      
      img.onerror = () => {
        reject(new Error(`Failed to load image: ${fileName}`));
      };
      
      img.src = dataUrl;
    });
  }

  private getAvailableFiles(): string[] {
    if (!this.assetsMap) {
      return [];
    }
    
    // Return all available file names from the assets map
    return Array.from(this.assetsMap.keys());
  }

  private findLayerImageFile(layer: Layer, options: DrawOptions, availableFiles: string[]): string | null {
    const { characterName, infoType } = options;
    
    console.log(`[DEBUG] Looking for layer ${layer.name}:${layer.layer_id}`);
    console.log(`[DEBUG] Character: ${characterName}, InfoType: ${infoType}`);
    
    // Create check function matching Python implementation exactly
    const checkFile = characterName === undefined || characterName === null || characterName === ''
      ? (fileName: string) => {
          // Pattern: ^.+{infoType}_{layer.layer_id}.png$
          const regex = new RegExp(`^.+${infoType}_${layer.layer_id}\\.png$`);
          const matches = regex.test(fileName);
          return matches;
        }
      : (fileName: string) => {
          // Exact match: {characterName}{infoType}_{layer.layer_id}.png
          const expectedName = `${characterName}${infoType}_${layer.layer_id}.png`;
          const matches = fileName === expectedName;
          return matches;
        };

    console.log(`[DEBUG] Available files for checking:`, availableFiles);
    
    // Filter available files using the check function (matching Python logic)
    const matchingFiles = availableFiles.filter(checkFile);
    
    console.log(`[DEBUG] Matching files found:`, matchingFiles);
    
    if (matchingFiles.length === 0) {
      console.log(`[DEBUG] No matching files found for layer ${layer.name}:${layer.layer_id}`);
      return null;
    }

    // Return the first matching filename
    const fileName = matchingFiles[0];
    console.log(`[DEBUG] Selected file: ${fileName}`);
    return fileName;
  }

  async draw(layers: Layer[], options: DrawOptions): Promise<string> {
    console.log('[DEBUG SpriteDrawer] draw() called, assetsMap size:', this.assetsMap?.size || 0);
    if (!this.assetsMap) {
      console.log('[DEBUG SpriteDrawer] No assetsMap available, throwing error');
      throw new Error('Assets not loaded');
    }

    // Get available files from the assets map
    const availableFiles = this.getAvailableFiles();

    // Filter and prepare layers - matching Python implementation
    const validLayers: { layer: Layer; image: HTMLImageElement }[] = [];
    
    for (const layer of layers) {
      const fileName = this.findLayerImageFile(layer, options, availableFiles);
      if (!fileName) {
        console.warn(`Layer ${layer.name}:${layer.layer_id} not found, skipping`);
        continue;
      }
      
      try {
        const dataUrl = this.assetsMap.get(fileName);
        const image = await this.loadImage(fileName, dataUrl);
        validLayers.push({ layer, image });
      } catch (error) {
        console.warn(`Failed to load image for layer ${layer.name}:${layer.layer_id}`, error);
      }
    }

    if (validLayers.length === 0) {
      throw new Error('No valid layers found to draw');
    }
    
    console.log(`[DEBUG] Valid layers found:`, validLayers.length);
    console.log(`[DEBUG] Layer details:`, validLayers.map(({layer}) => ({
      name: layer.name,
      id: layer.layer_id,
      visible: layer.visible,
      opacity: layer.opacity,
      position: `${layer.left},${layer.top}`,
      size: `${layer.width}x${layer.height}`
    })));

    // Calculate canvas dimensions - matching Python logic
    let maxWidth = 0;
    let maxHeight = 0;
    
    for (const { layer } of validLayers) {
      maxWidth = Math.max(maxWidth, layer.left + layer.width);
      maxHeight = Math.max(maxHeight, layer.top + layer.height);
    }

    // Create canvas
    const canvas = document.createElement('canvas');
    canvas.width = maxWidth;
    canvas.height = maxHeight;
    const ctx = canvas.getContext('2d');
    
    if (!ctx) {
      throw new Error('Failed to get canvas context');
    }

    // Clear canvas with transparent background
    ctx.clearRect(0, 0, maxWidth, maxHeight);

    // Draw layers in reverse order - matching Python implementation
    // Python: for layer_image, layer in data (where data is built in forward order)
    console.log(`[DEBUG] Drawing ${validLayers.length} layers in reverse order`);
    
    // Create a copy of the array before reversing to avoid mutation issues
    const layersToRender = validLayers;
    
    for (let i = 0; i < layersToRender.length; i++) {
      const { layer, image } = layersToRender[i];
      console.log(`[DEBUG] Drawing layer ${i + 1}/${layersToRender.length}: ${layer.name}:${layer.layer_id} (visible: ${layer.visible}, opacity: ${layer.opacity})`);

      // Create temporary canvas for this layer (matching Python's temp approach)
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = maxWidth;
      tempCanvas.height = maxHeight;
      const tempCtx = tempCanvas.getContext('2d');
      
      if (!tempCtx) {
        console.warn(`[DEBUG] Failed to get temp context for layer: ${layer.name}`);
        continue;
      }

      // Apply opacity - matching Python: alpha = layer_image.split()[3].point(lambda p: p * layer.opacity / 255)
      const alphaValue = layer.opacity / 255;
      tempCtx.globalAlpha = alphaValue;
      console.log(`[DEBUG] Drawing ${layer.name} at (${layer.left}, ${layer.top}) with alpha ${alphaValue}`);
      
      // Draw on temp canvas at layer position - matching Python: temp.paste(layer_image, (layer.left, layer.top))
      tempCtx.drawImage(image, layer.left, layer.top);
      
      // Check if the temp canvas actually has content
      const tempImageData = tempCtx.getImageData(0, 0, tempCanvas.width, tempCanvas.height);
      const tempBounds = this.getImageBounds(tempImageData);
      if (tempBounds) {
        console.log(`[DEBUG] Layer ${layer.name} temp canvas has content at: ${tempBounds.left},${tempBounds.top} ${tempBounds.width}x${tempBounds.height}`);
      } else {
        console.log(`[DEBUG] ERROR: Layer ${layer.name} temp canvas is empty after drawing!`);
        continue; // Skip empty layers
      }
      
      // Composite onto main canvas - matching Python: canvas = Image.alpha_composite(canvas, temp)
      ctx.globalAlpha = 1; // Reset alpha for compositing
      ctx.globalCompositeOperation = 'source-over'; // Ensure proper alpha compositing
      ctx.drawImage(tempCanvas, 0, 0);
      
      // Check main canvas after compositing this layer
      const mainImageData = ctx.getImageData(0, 0, maxWidth, maxHeight);
      const mainBounds = this.getImageBounds(mainImageData);
      if (mainBounds) {
        console.log(`[DEBUG] Main canvas after layer ${layer.name}: bounds ${mainBounds.left},${mainBounds.top} ${mainBounds.width}x${mainBounds.height}`);
      } else {
        console.log(`[DEBUG] ERROR: Main canvas is empty after drawing layer ${layer.name}!`);
      }
      
      console.log(`[DEBUG] Successfully drew layer: ${layer.name}`);
    }

    // Reset global alpha
    ctx.globalAlpha = 1;
    
    console.log(`[DEBUG] Finished drawing all layers. Canvas size: ${maxWidth}x${maxHeight}`);

    // Get image bounds to crop empty space - matching Python: canvas.crop(canvas.getbbox())
    const imageData = ctx.getImageData(0, 0, maxWidth, maxHeight);
    const bounds = this.getImageBounds(imageData);
    
    if (bounds) {
      console.log(`[DEBUG] Image bounds found: ${bounds.left},${bounds.top} ${bounds.width}x${bounds.height}`);
    } else {
      console.log(`[DEBUG] No image bounds found - canvas may be empty`);
    }
    
    if (bounds) {
      // Create a new canvas with cropped dimensions
      const croppedCanvas = document.createElement('canvas');
      croppedCanvas.width = bounds.width;
      croppedCanvas.height = bounds.height;
      const croppedCtx = croppedCanvas.getContext('2d');
      
      if (croppedCtx) {
        croppedCtx.drawImage(
          canvas,
          bounds.left, bounds.top, bounds.width, bounds.height,
          0, 0, bounds.width, bounds.height
        );
        
        return croppedCanvas.toDataURL('image/png');
      }
    }

    return canvas.toDataURL('image/png');
  }

  private getImageBounds(imageData: ImageData): { left: number; top: number; width: number; height: number } | null {
    const { data, width, height } = imageData;
    let minX = width, minY = height, maxX = 0, maxY = 0;
    let hasContent = false;

    // Find bounds by checking alpha channel
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const alpha = data[(y * width + x) * 4 + 3];
        if (alpha > 0) {
          hasContent = true;
          minX = Math.min(minX, x);
          minY = Math.min(minY, y);
          maxX = Math.max(maxX, x);
          maxY = Math.max(maxY, y);
        }
      }
    }

    if (!hasContent) {
      return null;
    }

    return {
      left: minX,
      top: minY,
      width: maxX - minX + 1,
      height: maxY - minY + 1
    };
  }
}