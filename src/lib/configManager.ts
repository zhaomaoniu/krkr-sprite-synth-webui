import type { SavedConfiguration } from '../types';

const STORAGE_KEY = 'krkr-sprite-synth-configs';

export class ConfigManager {
  private static instance: ConfigManager;

  private constructor() {}

  static getInstance(): ConfigManager {
    if (!ConfigManager.instance) {
      ConfigManager.instance = new ConfigManager();
    }
    return ConfigManager.instance;
  }

  // Get all saved configurations
  getConfigurations(): SavedConfiguration[] {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Failed to load configurations:', error);
      return [];
    }
  }

  // Save a new configuration
  saveConfiguration(config: Omit<SavedConfiguration, 'id' | 'createdAt' | 'updatedAt'>, includeAssets: boolean = true): SavedConfiguration {
    const configurations = this.getConfigurations();
    const now = new Date().toISOString();
    
    // Create config without assets if requested or if it would be too large
    const configToSave = { ...config };
    if (!includeAssets) {
      delete configToSave.assetsData;
    }
    
    const newConfig: SavedConfiguration = {
      ...configToSave,
      id: this.generateId(),
      createdAt: now,
      updatedAt: now
    };

    // Check size before saving
    const testConfigurations = [...configurations, newConfig];
    const estimatedSize = new Blob([JSON.stringify(testConfigurations)]).size;
    const maxSize = 4 * 1024 * 1024; // 4MB limit to be safe
    
    if (estimatedSize > maxSize) {
      console.warn(`Configuration size (${Math.round(estimatedSize / 1024 / 1024 * 100) / 100}MB) exceeds limit. Saving without assets.`);
      delete newConfig.assetsData;
    }

    configurations.push(newConfig);
    this.storeConfigurations(configurations);
    
    return newConfig;
  }

  // Update an existing configuration
  updateConfiguration(id: string, updates: Partial<Omit<SavedConfiguration, 'id' | 'createdAt'>>): SavedConfiguration | null {
    const configurations = this.getConfigurations();
    const index = configurations.findIndex(config => config.id === id);
    
    if (index === -1) {
      return null;
    }

    const updatedConfig = {
      ...configurations[index],
      ...updates,
      updatedAt: new Date().toISOString()
    };

    configurations[index] = updatedConfig;
    this.storeConfigurations(configurations);
    
    return updatedConfig;
  }

  // Delete a configuration
  deleteConfiguration(id: string): boolean {
    const configurations = this.getConfigurations();
    const filteredConfigs = configurations.filter(config => config.id !== id);
    
    if (filteredConfigs.length === configurations.length) {
      return false; // Configuration not found
    }

    this.storeConfigurations(filteredConfigs);
    return true;
  }

  // Get a specific configuration
  getConfiguration(id: string): SavedConfiguration | null {
    const configurations = this.getConfigurations();
    return configurations.find(config => config.id === id) || null;
  }

  // Export configurations as JSON
  exportConfigurations(): string {
    return JSON.stringify(this.getConfigurations(), null, 2);
  }

  // Import configurations from JSON
  importConfigurations(jsonData: string, merge = true): number {
    try {
      const importedConfigs: SavedConfiguration[] = JSON.parse(jsonData);
      
      if (!Array.isArray(importedConfigs)) {
        throw new Error('Invalid configuration format');
      }

      let currentConfigs = merge ? this.getConfigurations() : [];
      
      // Add imported configurations with new IDs to avoid conflicts
      const newConfigs = importedConfigs.map(config => ({
        ...config,
        id: this.generateId(),
        updatedAt: new Date().toISOString()
      }));

      const allConfigs = [...currentConfigs, ...newConfigs];
      this.storeConfigurations(allConfigs);
      
      return newConfigs.length;
    } catch (error) {
      console.error('Failed to import configurations:', error);
      throw new Error('Invalid configuration file');
    }
  }

  // Clear all configurations
  clearAllConfigurations(): void {
    localStorage.removeItem(STORAGE_KEY);
  }

  private storeConfigurations(configurations: SavedConfiguration[]): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(configurations));
    } catch (error) {
      console.error('Failed to save configurations:', error);
      throw new Error('Failed to save configuration. Storage may be full.');
    }
  }

  private generateId(): string {
    return `config_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // Utility method to estimate storage usage
  getStorageInfo(): { used: number; total: number; percentage: number } {
    try {
      const configs = JSON.stringify(this.getConfigurations());
      const used = new Blob([configs]).size;
      
      // Estimate total available space (localStorage typically 5-10MB)
      const total = 5 * 1024 * 1024; // 5MB estimate
      
      return {
        used,
        total,
        percentage: (used / total) * 100
      };
    } catch {
      return { used: 0, total: 5242880, percentage: 0 };
    }
  }
}

export default ConfigManager.getInstance();
