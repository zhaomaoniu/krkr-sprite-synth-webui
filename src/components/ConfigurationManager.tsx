import { useState, useEffect } from 'react';
import configManager from '../lib/configManager';
import type { SavedConfiguration } from '../types';

interface ConfigurationManagerProps {
  onLoadConfiguration: (config: SavedConfiguration) => void;
  onSaveConfiguration: () => void;
  currentConfigData: {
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
  };
  className?: string;
}

const ConfigurationManager: React.FC<ConfigurationManagerProps> = ({
  onLoadConfiguration,
  onSaveConfiguration,
  currentConfigData,
  className = ''
}) => {
  const [configurations, setConfigurations] = useState<SavedConfiguration[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'load' | 'save'>('load');
  const [saveForm, setSaveForm] = useState({
    name: '',
    description: ''
  });
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadConfigurations();
  }, []);

  const loadConfigurations = () => {
    const configs = configManager.getConfigurations();
    setConfigurations(configs);
  };

  const handleSave = () => {
    if (!saveForm.name.trim()) {
      alert('Please enter a configuration name');
      return;
    }

    if (!currentConfigData.aInfoContent || !currentConfigData.aLayersContent) {
      alert('Please load files before saving configuration');
      return;
    }

    try {
      // Don't save assets - they're too large for localStorage
      const newConfig = configManager.saveConfiguration({
        name: saveForm.name.trim(),
        description: saveForm.description.trim() || undefined,
        aInfoContent: currentConfigData.aInfoContent,
        bInfoContent: currentConfigData.bInfoContent || undefined,
        aLayersContent: currentConfigData.aLayersContent,
        bLayersContent: currentConfigData.bLayersContent || undefined,
        characterName: currentConfigData.characterName || undefined
        // assetsData: excluded to save space
      }, false); // Don't include assets

      setSaveForm({ name: '', description: '' });
      loadConfigurations();
      setActiveTab('load');
      
      alert(`Configuration "${newConfig.name}" saved successfully! Note: You'll need to re-select your assets folder when loading.`);
      onSaveConfiguration();
    } catch (error) {
      if (error instanceof Error && error.message.includes('quota')) {
        alert(`Failed to save configuration: Storage is full. Try deleting old configurations.`);
      } else {
        alert(`Failed to save configuration: ${error}`);
      }
    }
  };

  const handleLoad = (config: SavedConfiguration) => {
    if (confirm(`Load configuration "${config.name}"? This will replace current files.`)) {
      onLoadConfiguration(config);
      setIsOpen(false);
    }
  };

  const handleDelete = (config: SavedConfiguration) => {
    if (confirm(`Delete configuration "${config.name}"? This action cannot be undone.`)) {
      configManager.deleteConfiguration(config.id);
      loadConfigurations();
    }
  };

  const handleExport = () => {
    try {
      const exportData = configManager.exportConfigurations();
      const blob = new Blob([exportData], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `krkr-sprite-configs-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      alert(`Export failed: ${error}`);
    }
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const content = e.target?.result as string;
            const imported = configManager.importConfigurations(content);
            loadConfigurations();
            alert(`Successfully imported ${imported} configuration(s)!`);
          } catch (error) {
            alert(`Import failed: ${error}`);
          }
        };
        reader.readAsText(file);
      }
    };
    input.click();
  };

  const filteredConfigs = configurations.filter(config =>
    config.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (config.description?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false)
  );

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const canSave = currentConfigData.aInfoContent && currentConfigData.aLayersContent;

  if (!isOpen) {
    return (
      <div className={className}>
        <button
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2"
        >
          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 7h14l-9-5-9 5zM5 7l9 5 9-5M5 7v10l9 5 9-5V7" />
          </svg>
          Configurations
        </button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-xl font-semibold text-gray-900">Configuration Manager</h2>
          <button
            onClick={() => setIsOpen(false)}
            className="text-gray-400 hover:text-gray-600"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Tabs */}
        <div className="border-b">
          <nav className="-mb-px flex">
            <button
              onClick={() => setActiveTab('load')}
              className={`py-2 px-4 text-sm font-medium border-b-2 ${
                activeTab === 'load'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Load Configuration ({configurations.length})
            </button>
            <button
              onClick={() => setActiveTab('save')}
              className={`py-2 px-4 text-sm font-medium border-b-2 ${
                activeTab === 'save'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Save Configuration
            </button>
          </nav>
        </div>

        <div className="p-6 overflow-y-auto max-h-[calc(90vh-200px)]">
          {activeTab === 'load' && (
            <div className="space-y-4">
              {/* Search and Actions */}
              <div className="flex flex-col sm:flex-row gap-4 items-center">
                <div className="flex-1">
                  <input
                    type="text"
                    placeholder="Search configurations..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={handleImport}
                    className="px-3 py-2 text-sm bg-blue-100 text-blue-700 rounded-md hover:bg-blue-200"
                  >
                    Import
                  </button>
                  <button
                    onClick={handleExport}
                    className="px-3 py-2 text-sm bg-green-100 text-green-700 rounded-md hover:bg-green-200"
                  >
                    Export All
                  </button>
                </div>
              </div>

              {/* Configuration List */}
              {filteredConfigs.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  {searchQuery ? 'No configurations found matching your search.' : 'No saved configurations found.'}
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredConfigs.map((config) => (
                    <div key={config.id} className="border rounded-lg p-4 hover:bg-gray-50">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="font-medium text-gray-900">{config.name}</h3>
                          {config.description && (
                            <p className="text-sm text-gray-600 mt-1">{config.description}</p>
                          )}
                          <div className="flex flex-wrap gap-4 mt-2 text-xs text-gray-500">
                            <span>Created: {formatDate(config.createdAt)}</span>
                            {config.characterName && <span>Character: {config.characterName}</span>}
                            <span className="text-amber-600">⚠️ Assets not included</span>
                          </div>
                        </div>
                        <div className="flex gap-2 ml-4">
                          <button
                            onClick={() => handleLoad(config)}
                            className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
                          >
                            Load
                          </button>
                          <button
                            onClick={() => handleDelete(config)}
                            className="px-3 py-1 text-sm bg-red-600 text-white rounded hover:bg-red-700"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'save' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Configuration Name *
                </label>
                <input
                  type="text"
                  value={saveForm.name}
                  onChange={(e) => setSaveForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Enter configuration name..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description (Optional)
                </label>
                <textarea
                  value={saveForm.description}
                  onChange={(e) => setSaveForm(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Enter description..."
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-medium text-gray-900 mb-2">Configuration Preview</h4>
                  <div className="space-y-1 text-sm text-gray-600">
                    <div>A Info: {currentConfigData.aInfoContent ? '✓ Loaded' : '✗ Missing'}</div>
                    <div>B Info: {currentConfigData.bInfoContent ? '✓ Loaded' : '○ Optional'}</div>
                    <div>A Layers: {currentConfigData.aLayersContent ? '✓ Loaded' : '✗ Missing'}</div>
                    <div>B Layers: {currentConfigData.bLayersContent ? '✓ Loaded' : '○ Optional'}</div>
                    <div>Character: {currentConfigData.characterName || 'Not specified'}</div>
                    <div className="text-amber-600">⚠️ Assets: Not saved (too large for browser storage)</div>
                  </div>
                  <div className="mt-3 p-2 bg-amber-50 border border-amber-200 rounded text-xs text-amber-700">
                    <p>💡 Assets are not included in saved configurations to avoid storage limits. You'll need to re-select your assets folder when loading this configuration.</p>
                  </div>
                </div>

              <div className="flex gap-3">
                <button
                  onClick={handleSave}
                  disabled={!canSave}
                  className={`flex-1 py-2 px-4 rounded-md font-medium ${
                    canSave
                      ? 'bg-green-600 text-white hover:bg-green-700'
                      : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  }`}
                >
                  Save Configuration
                </button>
              </div>

              {!canSave && (
                <p className="text-sm text-amber-600 text-center">
                  Please load A Info and A Layers files before saving
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ConfigurationManager;
