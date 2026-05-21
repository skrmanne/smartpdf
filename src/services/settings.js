/**
 * Settings Module — manages user configuration in localStorage.
 * Stores Ollama URL and model preferences.
 */

const STORAGE_KEY = 'smartpdf_settings';

const DEFAULTS = {
  ollamaUrl: 'http://localhost:11434',
  ollamaModel: 'gemma4:e4b',
};

/**
 * Available Ollama models (user can also type custom ones).
 */
export const OLLAMA_MODELS = [
  { id: 'gemma4:e4b', label: 'Gemma 4 E4B (default)' },
  { id: 'gemma3', label: 'Gemma 3' },
  { id: 'llama3.1', label: 'Llama 3.1' },
  { id: 'llama3.2', label: 'Llama 3.2' },
  { id: 'mistral', label: 'Mistral' },
  { id: 'phi3', label: 'Phi-3' },
  { id: 'qwen2.5', label: 'Qwen 2.5' },
];

/**
 * Get current settings, merged with defaults.
 * @returns {object}
 */
export function getSettings() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return { ...DEFAULTS };
    return { ...DEFAULTS, ...JSON.parse(stored) };
  } catch {
    return { ...DEFAULTS };
  }
}

/**
 * Save settings to localStorage.
 * @param {object} settings
 */
export function saveSettings(settings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch (err) {
    console.error('Failed to save settings:', err);
  }
}

/**
 * Check if Ollama is configured (always true if URL is set).
 * Actual reachability is tested via testConnection.
 * @returns {boolean}
 */
export function isAIConfigured() {
  const settings = getSettings();
  return Boolean(settings.ollamaUrl);
}

/**
 * Get the active model name.
 * @returns {string}
 */
export function getActiveModel() {
  const settings = getSettings();
  return settings.ollamaModel || DEFAULTS.ollamaModel;
}
