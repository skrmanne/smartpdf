/**
 * Text Selection Engine — "Help Me Understand" feature.
 * Shows a floating toolbar when text is selected, then explains it inline.
 */

import * as aiService from '../services/aiService.js';

const explainPopover = document.getElementById('explain-popover');
const explanationResult = document.getElementById('explanation-result');
const explanationContent = document.getElementById('explanation-content');
const btnCloseExplanation = document.getElementById('btn-close-explanation');

let lastSelection = null;
let lastContext = '';

export function initTextSelection() {
  // Show explain toolbar on text selection
  document.addEventListener('mouseup', handleMouseUp);

  // Hide on click elsewhere
  document.addEventListener('mousedown', (e) => {
    if (!e.target.closest('.explain-popover') && !e.target.closest('.explanation-result')) {
      hideExplainPopover();
      hideExplanation();
    }
  });

  // Explain buttons
  explainPopover.addEventListener('click', async (e) => {
    const btn = e.target.closest('.explain-btn');
    if (!btn) return;
    const action = btn.dataset.action;
    hideExplainPopover();
    await showExplanation(action);
  });

  // Close explanation
  btnCloseExplanation.addEventListener('click', hideExplanation);

  // Tab switching
  explanationResult.addEventListener('click', async (e) => {
    const tab = e.target.closest('.explanation-tab');
    if (!tab) return;
    // Update active tab
    explanationResult.querySelectorAll('.explanation-tab').forEach((t) => t.classList.remove('active'));
    tab.classList.add('active');
    // Re-fetch with the selected level mapped to action
    const level = tab.dataset.level;
    const actionMap = { contextual: 'explain', simple: 'simplify', technical: 'define' };
    await showExplanation(actionMap[level] || 'explain');
  });

  // Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      hideExplainPopover();
      hideExplanation();
    }
  });
}

function handleMouseUp(e) {
  // Ignore if clicking inside our own popovers or non-PDF areas
  if (e.target.closest('.explain-popover') ||
      e.target.closest('.explanation-result') ||
      e.target.closest('.citation-tooltip') ||
      e.target.closest('.side-panel') ||
      e.target.closest('.toolbar')) {
    return;
  }

  const selection = window.getSelection();
  const text = selection?.toString().trim();

  if (!text || text.length < 10) {
    // Too short to be meaningful
    return;
  }

  lastSelection = text;

  // Get context from the page
  const anchorNode = selection.anchorNode;
  const pageWrapper = anchorNode?.parentElement?.closest?.('.pdf-page-wrapper');
  const textLayer = pageWrapper?.querySelector('.text-layer');
  lastContext = textLayer?.textContent || '';

  // Position the explain popover above the selection
  const range = selection.getRangeAt(0);
  const rect = range.getBoundingClientRect();

  explainPopover.style.top = `${rect.top - 44}px`;
  explainPopover.style.left = `${rect.left + (rect.width / 2) - 100}px`;
  explainPopover.classList.remove('hidden');
}

async function showExplanation(action) {
  if (!lastSelection) return;

  // Position below the popover
  const popoverRect = explainPopover.getBoundingClientRect();

  explanationContent.innerHTML = '<span class="loading-dots">Generating explanation</span>';
  explanationResult.style.top = `${popoverRect.bottom + 8}px`;
  explanationResult.style.left = `${popoverRect.left}px`;
  explanationResult.classList.remove('hidden');

  try {
    const { explanation } = await aiService.explainText(lastSelection, lastContext, action);
    explanationContent.innerHTML = explanation.replace(/\n/g, '<br>').replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  } catch (err) {
    console.error('Explain failed:', err);
    explanationContent.innerHTML = '<p style="color:var(--danger)">Failed to generate explanation.</p>';
  }
}

function hideExplainPopover() {
  explainPopover.classList.add('hidden');
}

function hideExplanation() {
  explanationResult.classList.add('hidden');
}
