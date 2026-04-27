/**
 * Tooltip Engine — manages citation hover tooltips and side panel.
 */

import * as aiService from '../services/aiService.js';

const tooltip = document.getElementById('citation-tooltip');
const tooltipLabel = document.getElementById('tooltip-citation-label');
const tooltipContent = document.getElementById('tooltip-content');
const sidePanel = document.getElementById('side-panel');
const sidePanelTitle = document.getElementById('side-panel-title');
const sidePanelContent = document.getElementById('side-panel-content');
const pdfContainer = document.getElementById('pdf-container');
const btnClosePanel = document.getElementById('btn-close-panel');

let hideTimeout = null;
let currentCitationEl = null;

/**
 * Initialize tooltip event delegation on the PDF container.
 */
export function initTooltipEngine() {
  // Event delegation for citation hover
  document.addEventListener('mouseover', handleMouseOver);
  document.addEventListener('mouseout', handleMouseOut);
  document.addEventListener('click', handleClick);

  // Keep tooltip visible when hovering over it
  tooltip.addEventListener('mouseenter', () => clearTimeout(hideTimeout));
  tooltip.addEventListener('mouseleave', () => hideTooltip());

  // Close side panel
  btnClosePanel.addEventListener('click', closeSidePanel);

  // Escape key closes everything
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      hideTooltip();
      closeSidePanel();
    }
  });
}

function handleMouseOver(e) {
  const citEl = e.target.closest('.citation-ref');
  if (!citEl) return;

  clearTimeout(hideTimeout);
  currentCitationEl = citEl;

  const ids = citEl.dataset.citationIds.split(',');
  const isGroup = citEl.dataset.isGroup === 'true';

  showTooltipLoading(citEl, ids, isGroup);
  fetchAndShowSummary(citEl, ids, isGroup);
}

function handleMouseOut(e) {
  const citEl = e.target.closest('.citation-ref');
  if (!citEl) return;

  hideTimeout = setTimeout(() => {
    hideTooltip();
    currentCitationEl = null;
  }, 300);
}

function handleClick(e) {
  const citEl = e.target.closest('.citation-ref');
  if (!citEl) return;

  e.preventDefault();
  hideTooltip();

  const ids = citEl.dataset.citationIds.split(',');
  // Open side panel for the first citation in the group
  openSidePanel(ids[0]);
}

/**
 * Show tooltip with loading state near the citation element.
 */
function showTooltipLoading(anchorEl, ids, isGroup) {
  const label = isGroup
    ? `Citations [${ids.join(', ')}]`
    : `Citation [${ids[0]}]`;

  tooltipLabel.textContent = label;
  tooltipContent.innerHTML = '<span class="loading-dots">Loading summary</span>';

  positionTooltip(anchorEl);
  tooltip.classList.remove('hidden');
}

/**
 * Fetch summary from AI service and update tooltip.
 */
async function fetchAndShowSummary(anchorEl, ids, isGroup) {
  try {
    // Get context from surrounding text
    const pageWrapper = anchorEl.closest('.pdf-page-wrapper');
    const textLayer = pageWrapper ? pageWrapper.querySelector('.text-layer') : null;
    const context = textLayer ? textLayer.textContent : '';

    let html;
    if (isGroup) {
      const result = await aiService.getGroupSummary(ids, context);
      html = `<p>${result.synthesis}</p>`;
    } else {
      const result = await aiService.getCitationSummary(ids[0], context);
      html = `<p><strong>${result.paper.title}</strong></p>`;
      html += `<p style="font-size:11px;color:var(--text-tertiary);margin:4px 0 8px">${result.paper.authors?.slice(0, 3).join(', ')}${result.paper.authors?.length > 3 ? ' et al.' : ''} · ${result.paper.year || ''}</p>`;
      html += `<p>${result.summary}</p>`;
    }

    // Only update if we're still hovering the same citation
    if (currentCitationEl === anchorEl) {
      tooltipContent.innerHTML = html;
    }
  } catch (err) {
    console.error('Failed to fetch citation summary:', err);
    if (currentCitationEl === anchorEl) {
      tooltipContent.innerHTML = '<p style="color:var(--danger)">Failed to load summary.</p>';
    }
  }
}

/**
 * Position tooltip near an anchor element.
 */
function positionTooltip(anchorEl) {
  const rect = anchorEl.getBoundingClientRect();
  const tooltipRect = tooltip.getBoundingClientRect();
  const pad = 8;

  let top = rect.bottom + pad;
  let left = rect.left;

  // Clamp right edge
  if (left + 400 > window.innerWidth) {
    left = window.innerWidth - 400 - pad;
  }
  // Clamp left
  if (left < pad) left = pad;

  // If tooltip would overflow bottom, show above
  if (top + 200 > window.innerHeight) {
    top = rect.top - 200 - pad;
  }

  tooltip.style.top = `${top}px`;
  tooltip.style.left = `${left}px`;
}

function hideTooltip() {
  tooltip.classList.add('hidden');
}

/**
 * Open the side panel with deep-dive for a citation.
 */
async function openSidePanel(citationId) {
  sidePanel.classList.add('open');
  pdfContainer.classList.add('panel-open');

  sidePanelTitle.textContent = 'Loading...';
  sidePanelContent.innerHTML = '<div class="skeleton" style="height:20px;margin-bottom:12px;width:80%"></div><div class="skeleton" style="height:14px;margin-bottom:8px;width:100%"></div><div class="skeleton" style="height:14px;margin-bottom:8px;width:90%"></div><div class="skeleton" style="height:14px;width:60%"></div>';

  try {
    const { paper, deepDive } = await aiService.getDeepDive(citationId);
    sidePanelTitle.textContent = 'Citation Details';

    let html = '';
    if (paper) {
      html += `<h3 class="panel-paper-title">${paper.title || 'Unknown Paper'}</h3>`;
      html += `<p class="panel-paper-meta">${paper.authors?.join(', ') || ''} · ${paper.year || ''} · ${paper.venue || ''}</p>`;
    }

    if (deepDive.keyContribution) {
      html += `<div class="panel-section"><h4 class="panel-section-title">Key Contribution</h4><p class="panel-section-body">${deepDive.keyContribution}</p></div>`;
    }
    if (deepDive.methodology) {
      html += `<div class="panel-section"><h4 class="panel-section-title">Methodology</h4><p class="panel-section-body">${deepDive.methodology}</p></div>`;
    }
    if (deepDive.relevantFindings) {
      html += `<div class="panel-section"><h4 class="panel-section-title">Relevant to This Paper</h4><p class="panel-section-body">${deepDive.relevantFindings}</p></div>`;
    }
    if (deepDive.sections && deepDive.sections.length > 0) {
      html += `<div class="panel-section"><h4 class="panel-section-title">Key Sections to Read</h4><ul class="panel-section-body" style="padding-left:16px">`;
      deepDive.sections.forEach((s) => { html += `<li>${s}</li>`; });
      html += '</ul></div>';
    }
    if (paper?.pdfUrl) {
      html += `<a href="${paper.pdfUrl}" target="_blank" rel="noopener" class="panel-btn">📄 Open Full Paper</a>`;
    }

    sidePanelContent.innerHTML = html;
  } catch (err) {
    console.error('Failed to load deep dive:', err);
    sidePanelContent.innerHTML = '<p style="color:var(--danger)">Failed to load citation details.</p>';
  }
}

function closeSidePanel() {
  sidePanel.classList.remove('open');
  pdfContainer.classList.remove('panel-open');
}
