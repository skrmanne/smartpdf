/**
 * Citation Detection Module — Overlay Strategy
 * 
 * Instead of modifying pdf.js text spans (which are fragile), we:
 * 1. Aggregate all text from the text layer
 * 2. Find citation positions in the aggregated text
 * 3. Create invisible overlay elements positioned over the citation areas
 * 
 * This avoids fighting pdf.js's span rendering.
 */

const NUMERIC_CITATION_RE = /\[\s*(\d+(?:\s*[,–-]\s*\d+)*)\s*\]/g;

/**
 * Parse a string of citation numbers into individual IDs.
 */
export function expandCitationRange(raw) {
  const ids = [];
  const parts = raw.split(/\s*,\s*/);
  for (const part of parts) {
    const rangeMatch = part.match(/(\d+)\s*[-–]\s*(\d+)/);
    if (rangeMatch) {
      const start = parseInt(rangeMatch[1], 10);
      const end = parseInt(rangeMatch[2], 10);
      for (let i = start; i <= end; i++) ids.push(String(i));
    } else {
      const num = part.trim();
      if (num && /^\d+$/.test(num)) ids.push(num);
    }
  }
  return ids;
}

export function findNumericCitations(text) {
  const results = [];
  let m;
  const re = new RegExp(NUMERIC_CITATION_RE.source, 'g');
  while ((m = re.exec(text)) !== null) {
    const ids = expandCitationRange(m[1]);
    results.push({
      match: m[0], ids,
      start: m.index, end: m.index + m[0].length,
      isGroup: ids.length > 1,
    });
  }
  return results;
}

export function extractContext(fullText, position, radius = 2) {
  const sentenceRe = /[^.!?]+[.!?]+/g;
  const sentences = [];
  let sm;
  while ((sm = sentenceRe.exec(fullText)) !== null) {
    sentences.push({ text: sm[0], start: sm.index, end: sm.index + sm[0].length });
  }
  if (sentences.length === 0) return fullText;
  let targetIdx = sentences.findIndex((s) => position >= s.start && position < s.end);
  if (targetIdx === -1) targetIdx = 0;
  const from = Math.max(0, targetIdx - radius);
  const to = Math.min(sentences.length, targetIdx + radius + 1);
  return sentences.slice(from, to).map((s) => s.text).join(' ').trim();
}

/**
 * Build a character-to-span mapping for the text layer.
 * Returns { aggregatedText, charMap } where charMap[i] = { span, localOffset }
 */
function buildCharMap(spans) {
  const charMap = [];
  let aggregated = '';
  for (const span of spans) {
    const text = span.textContent;
    for (let i = 0; i < text.length; i++) {
      charMap.push({ span, localOffset: i });
    }
    aggregated += text;
  }
  return { aggregated, charMap };
}

/**
 * Get bounding rect of a character within a span using Range API.
 */
function getCharRect(span, localOffset) {
  const textNode = span.firstChild;
  if (!textNode || textNode.nodeType !== Node.TEXT_NODE) return null;
  
  try {
    const range = document.createRange();
    const safeOffset = Math.min(localOffset, textNode.length);
    const safeEnd = Math.min(localOffset + 1, textNode.length);
    if (safeOffset >= safeEnd) return null;
    
    range.setStart(textNode, safeOffset);
    range.setEnd(textNode, safeEnd);
    const rect = range.getBoundingClientRect();
    range.detach();
    return rect;
  } catch (e) {
    return null;
  }
}

/**
 * Annotate citations in a text layer by creating overlay divs.
 * @param {HTMLElement} textLayerDiv
 * @param {HTMLElement} pageWrapper — the .pdf-page-wrapper that contains the text layer
 * @returns {Array}
 */
export function annotateCitations(textLayerDiv, pageWrapper) {
  const spans = Array.from(textLayerDiv.querySelectorAll('span'));
  if (spans.length === 0) return [];

  const { aggregated, charMap } = buildCharMap(spans);
  const citations = findNumericCitations(aggregated);
  if (citations.length === 0) return [];

  // Create an overlay layer for citation hit areas
  let overlayLayer = pageWrapper.querySelector('.citation-overlay-layer');
  if (!overlayLayer) {
    overlayLayer = document.createElement('div');
    overlayLayer.className = 'citation-overlay-layer';
    overlayLayer.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:5;';
    pageWrapper.appendChild(overlayLayer);
  }

  const annotated = [];
  const wrapperRect = pageWrapper.getBoundingClientRect();

  for (const cit of citations) {
    // Get bounding box of the citation text by checking first and last char
    const firstCharInfo = charMap[cit.start];
    const lastCharInfo = charMap[cit.end - 1];
    if (!firstCharInfo || !lastCharInfo) continue;

    const firstRect = getCharRect(firstCharInfo.span, firstCharInfo.localOffset);
    const lastRect = getCharRect(lastCharInfo.span, lastCharInfo.localOffset);
    if (!firstRect || !lastRect) continue;

    // Calculate position relative to the page wrapper
    const left = firstRect.left - wrapperRect.left;
    const top = Math.min(firstRect.top, lastRect.top) - wrapperRect.top;
    const right = lastRect.right - wrapperRect.left;
    const bottom = Math.max(firstRect.bottom, lastRect.bottom) - wrapperRect.top;

    // Create a clickable overlay
    const overlay = document.createElement('div');
    overlay.className = 'citation-ref';
    overlay.dataset.citationIds = cit.ids.join(',');
    overlay.dataset.isGroup = String(cit.isGroup);
    overlay.title = `Citation ${cit.match}`;
    overlay.style.cssText = `
      position: absolute;
      left: ${left - 2}px;
      top: ${top - 1}px;
      width: ${right - left + 4}px;
      height: ${bottom - top + 2}px;
      pointer-events: auto;
      cursor: pointer;
      background: rgba(99, 102, 241, 0.12);
      border-radius: 3px;
      transition: background 0.15s ease;
    `;

    // Hover effect
    overlay.addEventListener('mouseenter', () => {
      overlay.style.background = 'rgba(99, 102, 241, 0.3)';
    });
    overlay.addEventListener('mouseleave', () => {
      overlay.style.background = 'rgba(99, 102, 241, 0.12)';
    });

    overlayLayer.appendChild(overlay);
    annotated.push({ element: overlay, ids: cit.ids, isGroup: cit.isGroup });
  }

  console.log(`📎 Annotated ${annotated.length} citations on page`);
  return annotated;
}
