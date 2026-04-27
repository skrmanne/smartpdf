/**
 * PDF Renderer — loads and renders PDF using pdf.js with text layer for interaction.
 */

import * as pdfjsLib from 'pdfjs-dist';
import { annotateCitations } from './citationParser.js';

// Configure worker
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.mjs',
  import.meta.url,
).toString();

let pdfDoc = null;
let currentScale = 1.5;
let renderedPages = new Map();

const pdfContainer = document.getElementById('pdf-container');
const pageIndicator = document.getElementById('page-indicator');
const zoomLevel = document.getElementById('zoom-level');
const paperTitle = document.getElementById('paper-title');

/**
 * Load a PDF from an ArrayBuffer.
 * @param {ArrayBuffer} data
 */
export async function loadPDF(data) {
  pdfDoc = await pdfjsLib.getDocument({ data }).promise;

  // Update UI
  paperTitle.textContent = `Scientific Paper (${pdfDoc.numPages} pages)`;
  pageIndicator.textContent = `1 / ${pdfDoc.numPages}`;
  zoomLevel.textContent = `${Math.round(currentScale * 100)}%`;

  // Enable toolbar buttons
  document.getElementById('btn-tldr').disabled = false;
  document.getElementById('btn-prev').disabled = false;
  document.getElementById('btn-next').disabled = false;
  document.getElementById('btn-zoom-in').disabled = false;
  document.getElementById('btn-zoom-out').disabled = false;

  // Render all pages
  pdfContainer.innerHTML = '';
  renderedPages.clear();

  for (let i = 1; i <= pdfDoc.numPages; i++) {
    await renderPage(i);
  }
}

/**
 * Render a single page.
 * @param {number} pageNum — 1-indexed
 */
async function renderPage(pageNum) {
  const page = await pdfDoc.getPage(pageNum);
  const viewport = page.getViewport({ scale: currentScale });

  // Create wrapper
  const wrapper = document.createElement('div');
  wrapper.className = 'pdf-page-wrapper';
  wrapper.dataset.page = pageNum;
  wrapper.style.width = `${viewport.width}px`;
  wrapper.style.height = `${viewport.height}px`;

  // Canvas for rendering
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  wrapper.appendChild(canvas);

  // Render PDF page to canvas
  await page.render({ canvasContext: ctx, viewport }).promise;

  // Text layer for interactions
  const textLayerDiv = document.createElement('div');
  textLayerDiv.className = 'text-layer';
  wrapper.appendChild(textLayerDiv);

  // Get text content and create spans
  const textContent = await page.getTextContent();
  const textItems = textContent.items;

  textItems.forEach((item) => {
    if (!item.str || !item.str.trim()) return;

    const tx = pdfjsLib.Util.transform(viewport.transform, item.transform);
    const span = document.createElement('span');
    span.textContent = item.str;

    // Position the span based on the transform
    const fontSize = Math.sqrt(tx[2] * tx[2] + tx[3] * tx[3]);
    span.style.left = `${tx[4]}px`;
    span.style.top = `${tx[5] - fontSize}px`;
    span.style.fontSize = `${fontSize}px`;
    span.style.fontFamily = item.fontName || 'sans-serif';

    // Approximate width
    if (item.width) {
      span.style.width = `${item.width * currentScale}px`;
    }

    textLayerDiv.appendChild(span);
  });

  // Append to DOM first so getBoundingClientRect works for citation overlay positioning
  pdfContainer.appendChild(wrapper);
  renderedPages.set(pageNum, wrapper);

  // Annotate citations in the text layer (needs to be in DOM for Range measurements)
  annotateCitations(textLayerDiv, wrapper);
}

/**
 * Re-render all pages at a new scale.
 */
export async function setScale(newScale) {
  if (!pdfDoc) return;
  currentScale = Math.max(0.5, Math.min(3.0, newScale));
  zoomLevel.textContent = `${Math.round(currentScale * 100)}%`;

  pdfContainer.innerHTML = '';
  renderedPages.clear();
  for (let i = 1; i <= pdfDoc.numPages; i++) {
    await renderPage(i);
  }
}

export function zoomIn() { setScale(currentScale + 0.2); }
export function zoomOut() { setScale(currentScale - 0.2); }

export function getScale() { return currentScale; }
export function getPageCount() { return pdfDoc ? pdfDoc.numPages : 0; }

/**
 * Get full text of the PDF (for TLDR).
 */
export async function getFullText() {
  if (!pdfDoc) return '';
  let text = '';
  for (let i = 1; i <= pdfDoc.numPages; i++) {
    const page = await pdfDoc.getPage(i);
    const content = await page.getTextContent();
    text += content.items.map((item) => item.str).join(' ') + '\n\n';
  }
  return text;
}
