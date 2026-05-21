/**
 * AI Provider — Ollama backend implementation.
 * Supports both streaming and non-streaming completions via local Ollama server.
 */

import { getSettings, getActiveModel } from './settings.js';

// ── Ollama Complete (non-streaming) ──────────────────────────

/**
 * Send a completion request to Ollama and return the full response.
 * @param {string} systemPrompt
 * @param {string} userPrompt
 * @param {object} options - { model, temperature, maxTokens }
 * @returns {Promise<string>}
 */
export async function complete(systemPrompt, userPrompt, options = {}) {
  const settings = getSettings();
  const model = options.model || getActiveModel();
  const baseUrl = settings.ollamaUrl || 'http://localhost:11434';

  const response = await fetch(`${baseUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      stream: false,
      options: {
        temperature: options.temperature ?? 0.3,
        num_predict: options.maxTokens ?? 1024,
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Ollama error (${response.status}): ${errText || response.statusText}`);
  }

  const data = await response.json();
  return data.message?.content || '';
}

// ── Ollama Stream ────────────────────────────────────────────

/**
 * Send a streaming completion request to Ollama.
 * @param {string} systemPrompt
 * @param {string} userPrompt
 * @param {function} onChunk - Called with (delta, fullTextSoFar) for each token
 * @param {object} options
 * @returns {Promise<string>} Full response text
 */
export async function stream(systemPrompt, userPrompt, onChunk, options = {}) {
  const settings = getSettings();
  const model = options.model || getActiveModel();
  const baseUrl = settings.ollamaUrl || 'http://localhost:11434';

  const response = await fetch(`${baseUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      stream: true,
      options: {
        temperature: options.temperature ?? 0.3,
        num_predict: options.maxTokens ?? 1024,
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Ollama error (${response.status}): ${errText || response.statusText}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let fullText = '';
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        const parsed = JSON.parse(line);
        const content = parsed.message?.content;
        if (content) {
          fullText += content;
          onChunk(content, fullText);
        }
      } catch {
        // Skip malformed lines
      }
    }
  }

  return fullText;
}

// ── Connection Test ──────────────────────────────────────────

/**
 * Test connection to local Ollama server.
 * @returns {Promise<{ok: boolean, message: string, models?: string[]}>}
 */
export async function testConnection() {
  const settings = getSettings();
  const baseUrl = settings.ollamaUrl || 'http://localhost:11434';

  try {
    const res = await fetch(`${baseUrl}/api/tags`, { method: 'GET' });
    if (!res.ok) throw new Error(`Ollama not reachable at ${baseUrl}`);
    const data = await res.json();
    const models = data.models?.map((m) => m.name) || [];
    const activeModel = getActiveModel();
    const hasModel = models.some((m) => m.startsWith(activeModel.split(':')[0]));

    return {
      ok: true,
      message: `Connected! ${models.length} model(s) available.${hasModel ? ` ✓ ${activeModel} found.` : ` ⚠ ${activeModel} not found — run: ollama pull ${activeModel}`}`,
      models,
    };
  } catch (err) {
    return {
      ok: false,
      message: `Cannot reach Ollama at ${baseUrl}. Is it running? Start with: ollama serve`,
    };
  }
}
