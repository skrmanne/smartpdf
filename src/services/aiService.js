/**
 * AI Service Layer — orchestrates AI calls for all smartPDF features.
 * 
 * Flow: 
 *   1. Check if Ollama is reachable
 *   2. If yes → build prompt → call Ollama → parse response
 *   3. If no → return mock responses (so the app still works without Ollama)
 *   4. Cache all responses to avoid redundant API calls
 */

import { isAIConfigured } from './settings.js';
import { complete } from './aiProvider.js';
import * as prompts from './prompts.js';
import {
  MOCK_PAPERS,
  MOCK_CITATION_SUMMARIES,
  MOCK_GROUP_SUMMARIES,
  MOCK_EXPLANATIONS,
  MOCK_TLDR,
  MOCK_DEEP_DIVE,
} from '../data/mockResponses.js';

// ── Response Cache ───────────────────────────────────────────
const cache = new Map();

function cacheKey(type, ...args) {
  return `${type}:${args.join(':')}`;
}

// Track whether Ollama is reachable (set false on first failure, retried on settings save)
let ollamaReachable = null; // null = untested

// ── Helpers ──────────────────────────────────────────────────

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Try to parse JSON from an AI response, stripping markdown fences if present.
 */
function parseJSON(text) {
  let cleaned = text.trim();
  // Strip ```json ... ``` fences
  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenceMatch) cleaned = fenceMatch[1].trim();
  return JSON.parse(cleaned);
}

/**
 * Try an Ollama call, falling back to null if it fails.
 */
async function tryOllama(systemPrompt, userPrompt, options) {
  if (!isAIConfigured()) return null;
  if (ollamaReachable === false) return null; // skip if we know it's down

  try {
    const result = await complete(systemPrompt, userPrompt, options);
    ollamaReachable = true;
    return result;
  } catch (err) {
    console.warn('Ollama call failed:', err.message);
    ollamaReachable = false;
    return null;
  }
}

// ── Citation Summary ─────────────────────────────────────────

/**
 * Get contextual summary for a single citation.
 */
export async function getCitationSummary(citationId, surroundingContext) {
  const key = cacheKey('citation', citationId);
  if (cache.has(key)) return cache.get(key);

  const id = parseInt(citationId, 10);
  const paper = MOCK_PAPERS[id] || { title: `Paper [${citationId}]`, authors: [], year: null };

  // Try Ollama
  const { system, user } = prompts.citationSummaryPrompt(
    citationId, paper.title, paper.abstract, surroundingContext
  );
  const aiResult = await tryOllama(system, user);

  if (aiResult) {
    const result = { paper, summary: aiResult };
    cache.set(key, result);
    return result;
  }

  // Fallback to mock
  await delay(400);
  const result = {
    paper,
    summary: MOCK_CITATION_SUMMARIES[id] || 'No information available for this citation.',
  };
  cache.set(key, result);
  return result;
}

// ── Group Summary ────────────────────────────────────────────

/**
 * Get synthesis for a group of citations.
 */
export async function getGroupSummary(citationIds, surroundingContext) {
  const key = cacheKey('group', ...citationIds);
  if (cache.has(key)) return cache.get(key);

  const papers = citationIds.map((id) => MOCK_PAPERS[parseInt(id, 10)]).filter(Boolean);
  const titles = papers.map((p) => p.title);

  const { system, user } = prompts.groupSummaryPrompt(titles, surroundingContext);
  const aiResult = await tryOllama(system, user);

  if (aiResult) {
    const result = { papers, synthesis: aiResult };
    cache.set(key, result);
    return result;
  }

  // Fallback
  await delay(600);
  const sortedKey = citationIds.sort().join(',');
  const result = {
    papers,
    synthesis: MOCK_GROUP_SUMMARIES[sortedKey]
      || `These ${citationIds.length} papers are cited together, suggesting they share a common theme.`,
  };
  cache.set(key, result);
  return result;
}

// ── Deep Dive ────────────────────────────────────────────────

/**
 * Get deep-dive info for side panel.
 */
export async function getDeepDive(citationId) {
  const key = cacheKey('deepdive', citationId);
  if (cache.has(key)) return cache.get(key);

  const id = parseInt(citationId, 10);
  const paper = MOCK_PAPERS[id];

  const { system, user } = prompts.deepDivePrompt(paper?.title, paper?.abstract, '');
  const aiResult = await tryOllama(system, user, { maxTokens: 2048 });

  if (aiResult) {
    try {
      const deepDive = parseJSON(aiResult);
      const result = { paper, deepDive };
      cache.set(key, result);
      return result;
    } catch (e) {
      console.warn('Failed to parse deep dive JSON, using raw text:', e.message);
      const result = {
        paper,
        deepDive: {
          keyContribution: aiResult,
          methodology: '',
          relevantFindings: '',
          sections: [],
        },
      };
      cache.set(key, result);
      return result;
    }
  }

  // Fallback
  await delay(400);
  const deepDive = MOCK_DEEP_DIVE[id] || {
    keyContribution: MOCK_CITATION_SUMMARIES[id] || 'Deep dive not available.',
    methodology: 'Requires Ollama connection for detailed analysis.',
    relevantFindings: 'Requires Ollama connection for relevance analysis.',
    sections: [],
  };
  const result = { paper, deepDive };
  cache.set(key, result);
  return result;
}

// ── Explain Text ─────────────────────────────────────────────

/**
 * Explain selected text.
 */
export async function explainText(selectedText, surroundingContext, action = 'explain') {
  const { system, user } = prompts.explainPrompt(selectedText, surroundingContext, action);
  const aiResult = await tryOllama(system, user);

  if (aiResult) return { explanation: aiResult };

  await delay(400);
  return { explanation: MOCK_EXPLANATIONS[action] || MOCK_EXPLANATIONS.explain };
}

// ── TLDR ─────────────────────────────────────────────────────

/**
 * Get TLDR for the paper.
 */
export async function getTLDR(paperText) {
  const key = cacheKey('tldr', paperText.slice(0, 100));
  if (cache.has(key)) return cache.get(key);

  const { system, user } = prompts.tldrPrompt(paperText);
  const aiResult = await tryOllama(system, user, { maxTokens: 2048 });

  if (aiResult) {
    try {
      const result = parseJSON(aiResult);
      cache.set(key, result);
      return result;
    } catch (e) {
      console.warn('Failed to parse TLDR JSON, wrapping raw text:', e.message);
      const result = {
        summary: [aiResult.slice(0, 500)],
        whatsNew: '',
        limitations: '',
      };
      cache.set(key, result);
      return result;
    }
  }

  await delay(800);
  cache.set(key, MOCK_TLDR);
  return MOCK_TLDR;
}

/**
 * Clear the response cache and reset Ollama reachability.
 * Call this when settings change.
 */
export function clearCache() {
  cache.clear();
  ollamaReachable = null;
  console.log('🗑️ AI cache cleared, will retry Ollama on next call');
}
