import { InfoParser, parseLayers, parseLayersJson } from './parser';
import { SpriteDrawer } from './drawer';
import type { Layer, ParseResult, SpriteConfig } from '../types';

export class SpriteSynth {
  private infoParser: InfoParser;
  private spriteDrawer: SpriteDrawer;
  private aLayersContent: string = '';
  private bLayersContent: string = '';
  private characterName?: string;
  private assetsMap?: Map<string, string>;

  constructor(
    aInfoContent: string,
    bInfoContent: string = '',
    aLayersContent: string,
    bLayersContent: string = '',
    assetsMap?: Map<string, string>,
    characterName?: string
  ) {
    console.log('[DEBUG SpriteSynth] Constructor called with assetsMap size:', assetsMap?.size || 0);
    this.infoParser = new InfoParser(aInfoContent, bInfoContent);
    this.spriteDrawer = new SpriteDrawer();
    this.aLayersContent = aLayersContent;
    this.bLayersContent = bLayersContent;
    this.assetsMap = assetsMap;
    this.characterName = characterName;
    
    this.spriteDrawer.setAssetsMap(assetsMap);
    console.log('[DEBUG SpriteSynth] Assets map set on drawer, size:', assetsMap?.size || 0);
  }

  updateAssetsMap(assetsMap: Map<string, string>) {
    this.assetsMap = assetsMap;
    this.spriteDrawer.setAssetsMap(assetsMap);
  }

  getParseResult(config: SpriteConfig): ParseResult {
    return this.infoParser.parse(config.dress, config.face, config.pose);
  }

  private findLayer(names: string[], allLayers: Layer[], groupId: number = -1): Layer | null {
    let currentGroupId = groupId;

    for (let i = 0; i < names.length; i++) {
      const name = names[i];
      
      // Find matching layers in current group
      const matchingLayers = allLayers.filter(layer => 
        layer.name === name &&
        (currentGroupId === -1 || layer.group_layer_id === currentGroupId) &&
        (layer.layer_type === 2 || i === names.length - 1) // layer_type: 0 - layer, 2 - group
      );

      if (matchingLayers.length === 0) {
        console.warn(`Cannot find layer ${name} in group ${currentGroupId}, skipping.`);
        return null;
      }

      // Last name in path - return the layer
      if (i === names.length - 1) {
        return matchingLayers[0];
      }

      // Update group ID for next iteration
      currentGroupId = matchingLayers[0].layer_id;
    }

    return null;
  }

  private getLayers(layersContent: string, names: string[]): Layer[] {
    // Determine if it's JSON or tab-delimited format
    const isJson = layersContent.trim().startsWith('[') || layersContent.trim().startsWith('{');
    const allLayers = isJson ? parseLayersJson(layersContent) : parseLayers(layersContent);
    
    const layerIds = new Set<number>();

    // Find layers by hierarchical names
    for (const name of names) {
      const layer = this.findLayer(name.split('/'), allLayers);
      if (layer) {
        layerIds.add(layer.layer_id);
      }
    }

    // Return layers in reverse order (as per original Python code)
    return allLayers.filter(layer => layerIds.has(layer.layer_id)).reverse();
  }

  async draw(config: SpriteConfig): Promise<string> {
    const parseResult = this.getParseResult(config);
    const layersContent = parseResult.info_type === 'a' ? this.aLayersContent : this.bLayersContent;
    
    if (!layersContent) {
      throw new Error(`No layers file loaded for info type ${parseResult.info_type}`);
    }

    const names = [...parseResult.dresses, ...parseResult.faces];
    const layers = this.getLayers(layersContent, names);

    if (layers.length === 0) {
      throw new Error('No layers found to draw');
    }

    return this.spriteDrawer.draw(layers, {
      infoType: parseResult.info_type,
      characterName: this.characterName,
      assetsMap: this.assetsMap
    });
  }

  getAvailableOptions() {
    return this.infoParser.getAvailableOptions();
  }
}
