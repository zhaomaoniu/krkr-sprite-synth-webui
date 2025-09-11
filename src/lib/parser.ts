import type { Layer, ParseResult } from '../types';

export class InfoParser {
  private aDress: Map<string, string[]> = new Map();
  private aFace: Map<string, string[]> = new Map();
  private bDress: Map<string, string[]> = new Map();
  private bFace: Map<string, string[]> = new Map();

  constructor(aInfo: string, bInfo: string = '') {
    this.parseInfo(aInfo, this.aDress, this.aFace);
    if (bInfo) {
      this.parseInfo(bInfo, this.bDress, this.bFace);
    }
  }

  private parseInfo(
    info: string, 
    dressMap: Map<string, string[]>, 
    faceMap: Map<string, string[]>
  ) {
    const lines = info.split('\n').filter(line => line.trim());
    
    for (const line of lines) {
      const parts = line.split('\t').map(part => part.trim()); // Trim each part to remove \r and whitespace
      if (parts.length < 4) continue;
      
      if (parts[0] === 'dress' && parts.length >= 5) {
        const [, dress, , diff, name] = parts;
        const key = `${dress}-${diff}`;
        if (!dressMap.has(key)) {
          dressMap.set(key, []);
        }
        dressMap.get(key)!.push(name);
      } else if (parts[0] === 'face' && parts.length >= 4) {
        const [, face, , name] = parts;
        if (!faceMap.has(face)) {
          faceMap.set(face, []);
        }
        faceMap.get(face)!.push(name);
      }
    }
  }

  parse(dress: string, face: string, pose: string): ParseResult {
    // Try to find dress in A info first
    let dressKey = `${dress}-${pose}`;
    let dressNames = this.aDress.get(dressKey);
    let infoType = 'a';

    // If not found, try B info
    if (!dressNames) {
      dressNames = this.bDress.get(dressKey);
      infoType = 'b';
    }

    if (!dressNames) {
      throw new Error(`Cannot find dress name for ${dress}-${pose}`);
    }

    // Get face names from appropriate info
    const faceMap = infoType === 'a' ? this.aFace : this.bFace;
    
    // Handle face conditions (face@condition format)
    let faceNames: string[] | undefined;
    for (const [faceKey, names] of faceMap.entries()) {
      if (faceKey.includes('@')) {
        const [faceId, condition] = faceKey.split('@', 2);
        if (faceId === face && this.matchesCondition(condition, dress)) {
          faceNames = names;
          break;
        }
      } else if (faceKey === face) {
        faceNames = names;
        break;
      }
    }

    if (!faceNames) {
      throw new Error(`Cannot find face name for ${face} in ${infoType} info`);
    }

    return {
      dresses: dressNames,
      faces: faceNames,
      info_type: infoType
    };
  }

  private matchesCondition(condition: string, dress: string): boolean {
    const isNot = condition.startsWith('!');
    const actualCondition = isNot ? condition.slice(1) : condition;
    
    if (actualCondition === '*') {
      return !isNot; // Always match, but negate if it's a NOT condition
    }

    // Convert wildcard pattern to regex
    const regexPattern = actualCondition.replace(/\*/g, '.*');
    const regex = new RegExp(`^${regexPattern}$`);
    const matches = regex.test(dress);
    
    return isNot ? !matches : matches;
  }

  getAvailableOptions() {
    const dresses = new Set<string>();
    const faces = new Set<string>();
    const poses = new Set<string>();

    // Extract from A info
    for (const key of this.aDress.keys()) {
      const [dress, pose] = key.split('-');
      dresses.add(dress);
      poses.add(pose);
    }

    for (const face of this.aFace.keys()) {
      const faceId = face.split('@')[0]; // Remove condition part
      faces.add(faceId);
    }

    // Extract from B info
    for (const key of this.bDress.keys()) {
      const [dress, pose] = key.split('-');
      dresses.add(dress);
      poses.add(pose);
    }

    for (const face of this.bFace.keys()) {
      const faceId = face.split('@')[0]; // Remove condition part
      faces.add(faceId);
    }

    return {
      dresses: Array.from(dresses).sort(),
      faces: Array.from(faces).sort(),
      poses: Array.from(poses).sort()
    };
  }
}

export function parseLayers(layersInfo: string): Layer[] {
  const layers: Layer[] = [];
  const lines = layersInfo.split('\n');
  
  for (const line of lines) {
    // Skip comments and empty lines
    if (!line.trim() || line.startsWith('#')) continue;
    
    const parts = line.split('\t').map(part => part.trim()); // Trim each part to remove \r and whitespace
    if (parts.length < 12) continue;
    
    const layer: Layer = {
      layer_type: parseInt(parts[0]) || -1,
      name: parts[1].replace(/\//g, '_'),
      left: parseInt(parts[2]) || 0,
      top: parseInt(parts[3]) || 0,
      width: parseInt(parts[4]) || 0,
      height: parseInt(parts[5]) || 0,
      type: parseInt(parts[6]) || -1,
      opacity: parseInt(parts[7]) || 0,
      visible: parseInt(parts[8]) || 0,
      layer_id: parseInt(parts[9]) || -1,
      group_layer_id: parts[10] ? parseInt(parts[10]) : -1,
      base: parts[11] ? parseInt(parts[11]) : undefined,
      images: parts.length > 12 ? parts[12] : undefined
    };
    
    layers.push(layer);
  }
  
  return layers;
}

export function parseLayersJson(layersInfo: string): Layer[] {
  try {
    const data = JSON.parse(layersInfo);
    return data.map((item: any) => ({
      layer_type: item.layer_type ?? -1,
      name: item.name ?? '',
      left: item.left ?? 0,
      top: item.top ?? 0,
      width: item.width ?? 0,
      height: item.height ?? 0,
      type: item.type ?? -1,
      opacity: item.opacity ?? 0,
      visible: item.visible ?? 0,
      layer_id: item.layer_id ?? -1,
      group_layer_id: item.group_layer_id ?? -1,
      base: item.base,
      images: item.images
    }));
  } catch (error) {
    throw new Error('Invalid JSON format in layers file');
  }
}
