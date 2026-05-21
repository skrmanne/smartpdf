/**
 * smartPDF — Main Entry Point
 * Wires everything together: PDF loading, citation detection, tooltips, explain, TLDR.
 */

import { loadPDF, zoomIn, zoomOut, getFullText } from './modules/pdfRenderer.js';
import { initTooltipEngine } from './modules/tooltipEngine.js';
import { initTextSelection } from './modules/textSelection.js';
import * as aiService from './services/aiService.js';
import { getSettings, saveSettings, OLLAMA_MODELS } from './services/settings.js';
import { testConnection } from './services/aiProvider.js';

// ── DOM references ──
const welcomeScreen = document.getElementById('welcome-screen');
const pdfViewer = document.getElementById('pdf-viewer');
const fileInput = document.getElementById('file-input');
const uploadZone = document.getElementById('upload-zone');
const btnBrowse = document.getElementById('btn-browse');
const btnUpload = document.getElementById('btn-upload');
const btnTldr = document.getElementById('btn-tldr');
const btnZoomIn = document.getElementById('btn-zoom-in');
const btnZoomOut = document.getElementById('btn-zoom-out');
const tldrOverlay = document.getElementById('tldr-overlay');
const tldrContent = document.getElementById('tldr-content');
const btnCloseTldr = document.getElementById('btn-close-tldr');

// Settings DOM
const btnSettings = document.getElementById('btn-settings');
const settingsOverlay = document.getElementById('settings-overlay');
const btnCloseSettings = document.getElementById('btn-close-settings');
const btnSaveSettings = document.getElementById('btn-save-settings');
const btnTestConnection = document.getElementById('btn-test-connection');
const settingOllamaUrl = document.getElementById('setting-ollama-url');
const settingOllamaModel = document.getElementById('setting-ollama-model');
const testResultEl = document.getElementById('test-result');
const aiStatusBanner = document.getElementById('ai-status-banner');
const aiStatusIcon = document.getElementById('ai-status-icon');
const aiStatusText = document.getElementById('ai-status-text');

// ── Initialize modules ──
initTooltipEngine();
initTextSelection();
initSettingsUI();

// ── File upload handling ──
function handleFile(file) {
  if (!file || file.type !== 'application/pdf') {
    alert('Please upload a PDF file.');
    return;
  }

  const reader = new FileReader();
  reader.onload = async (e) => {
    // Switch to PDF view
    welcomeScreen.classList.add('hidden');
    pdfViewer.classList.remove('hidden');

    // Load and render PDF
    await loadPDF(e.target.result);
  };
  reader.readAsArrayBuffer(file);
}

// Browse button
btnBrowse.addEventListener('click', () => fileInput.click());
btnUpload.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', (e) => {
  if (e.target.files[0]) handleFile(e.target.files[0]);
});

// Drag & drop
uploadZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  uploadZone.classList.add('drag-over');
});
uploadZone.addEventListener('dragleave', () => {
  uploadZone.classList.remove('drag-over');
});
uploadZone.addEventListener('drop', (e) => {
  e.preventDefault();
  uploadZone.classList.remove('drag-over');
  if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
});

// ── Zoom controls ──
btnZoomIn.addEventListener('click', zoomIn);
btnZoomOut.addEventListener('click', zoomOut);

// ── TLDR ──
btnTldr.addEventListener('click', showTLDR);
btnCloseTldr.addEventListener('click', () => tldrOverlay.classList.add('hidden'));
tldrOverlay.addEventListener('click', (e) => {
  if (e.target === tldrOverlay) tldrOverlay.classList.add('hidden');
});

// Keyboard shortcut: Cmd+Shift+T for TLDR
document.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key === 'T') {
    e.preventDefault();
    if (!btnTldr.disabled) showTLDR();
  }
});

async function showTLDR() {
  tldrOverlay.classList.remove('hidden');
  tldrContent.innerHTML = `
    <div class="skeleton" style="height:16px;width:90%;margin-bottom:12px"></div>
    <div class="skeleton" style="height:16px;width:75%;margin-bottom:12px"></div>
    <div class="skeleton" style="height:16px;width:85%;margin-bottom:12px"></div>
    <div class="skeleton" style="height:16px;width:60%"></div>
  `;

  try {
    const fullText = await getFullText();
    const tldr = await aiService.getTLDR(fullText);

    let html = '<h3>Key Takeaways</h3><ul>';
    tldr.summary.forEach((s) => { html += `<li>${s}</li>`; });
    html += '</ul>';
    html += `<h3>What's New vs. Prior Work</h3><p>${tldr.whatsNew}</p>`;
    html += `<h3>Limitations</h3><p>${tldr.limitations}</p>`;

    tldrContent.innerHTML = html;
  } catch (err) {
    console.error('TLDR failed:', err);
    tldrContent.innerHTML = '<p style="color:var(--danger)">Failed to generate TLDR.</p>';
  }
}

// ── Page scroll tracking + navigation ──
const pageIndicator = document.getElementById('page-indicator');
const btnPrev = document.getElementById('btn-prev');
const btnNext = document.getElementById('btn-next');

function getCurrentPage() {
  const pages = document.querySelectorAll('.pdf-page-wrapper');
  if (pages.length === 0) return { current: 0, total: 0 };

  const scrollTop = pdfViewer.scrollTop;
  const viewerMid = scrollTop + pdfViewer.clientHeight / 2;

  let currentPage = 1;
  pages.forEach((page) => {
    if (page.offsetTop <= viewerMid) {
      currentPage = parseInt(page.dataset.page, 10);
    }
  });

  return { current: currentPage, total: pages.length };
}

function scrollToPage(pageNum) {
  const page = document.querySelector(`.pdf-page-wrapper[data-page="${pageNum}"]`);
  if (page) {
    page.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

pdfViewer.addEventListener('scroll', () => {
  const { current, total } = getCurrentPage();
  if (total > 0) pageIndicator.textContent = `${current} / ${total}`;
});

btnPrev.addEventListener('click', () => {
  const { current } = getCurrentPage();
  if (current > 1) scrollToPage(current - 1);
});

btnNext.addEventListener('click', () => {
  const { current, total } = getCurrentPage();
  if (current < total) scrollToPage(current + 1);
});

// ── Auto-load sample PDF for development ──
async function tryLoadSamplePDF() {
  try {
    const response = await fetch('/sample.pdf');
    if (!response.ok) return;
    const data = await response.arrayBuffer();
    welcomeScreen.classList.add('hidden');
    pdfViewer.classList.remove('hidden');
    await loadPDF(data);
    console.log('📄 Auto-loaded sample PDF');
  } catch (e) {
    // No sample PDF available, show welcome screen
    console.log('ℹ️ No sample PDF found, showing welcome screen');
  }
}

// Check if we have a sample PDF
tryLoadSamplePDF();

// ── Settings Modal ──────────────────────────────────────────

function initSettingsUI() {
  // Populate model dropdown
  populateModelDropdown();

  // Load saved settings into form
  const settings = getSettings();
  settingOllamaUrl.value = settings.ollamaUrl || 'http://localhost:11434';
  settingOllamaModel.value = settings.ollamaModel || 'gemma4:e4b';

  // Open/close settings
  btnSettings.addEventListener('click', openSettings);
  btnCloseSettings.addEventListener('click', closeSettings);
  settingsOverlay.addEventListener('click', (e) => {
    if (e.target === settingsOverlay) closeSettings();
  });

  // Save settings
  btnSaveSettings.addEventListener('click', () => {
    const newSettings = {
      ollamaUrl: settingOllamaUrl.value.trim() || 'http://localhost:11434',
      ollamaModel: settingOllamaModel.value,
    };
    saveSettings(newSettings);
    aiService.clearCache();
    closeSettings();
    // Re-check connection
    checkOllamaStatus();
    console.log('⚙️ Settings saved:', newSettings);
  });

  // Test connection
  btnTestConnection.addEventListener('click', async () => {
    testResultEl.textContent = 'Testing...';
    testResultEl.className = 'test-result';
    const result = await testConnection();
    testResultEl.textContent = result.message;
    testResultEl.className = `test-result ${result.ok ? 'success' : 'error'}`;

    // Update status banner
    updateStatusBanner(result.ok, result.message);
  });

  // Escape key closes settings
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !settingsOverlay.classList.contains('hidden')) {
      closeSettings();
    }
  });

  // Check Ollama status on startup (non-blocking)
  checkOllamaStatus();
}

function populateModelDropdown() {
  settingOllamaModel.innerHTML = '';
  OLLAMA_MODELS.forEach((m) => {
    const opt = document.createElement('option');
    opt.value = m.id;
    opt.textContent = m.label;
    settingOllamaModel.appendChild(opt);
  });
}

function openSettings() {
  const settings = getSettings();
  settingOllamaUrl.value = settings.ollamaUrl || 'http://localhost:11434';
  settingOllamaModel.value = settings.ollamaModel || 'gemma4:e4b';
  testResultEl.textContent = '';
  settingsOverlay.classList.remove('hidden');
}

function closeSettings() {
  settingsOverlay.classList.add('hidden');
}

function updateStatusBanner(connected, message) {
  aiStatusBanner.className = `ai-status-banner ${connected ? 'ai-status-connected' : 'ai-status-mock'}`;
  aiStatusIcon.textContent = connected ? '🟢' : '🔌';
  aiStatusText.textContent = connected
    ? `Ollama connected — using ${getSettings().ollamaModel}`
    : 'Using mock responses — configure Ollama below';
}

async function checkOllamaStatus() {
  const result = await testConnection();
  updateStatusBanner(result.ok, result.message);
  if (result.ok) {
    console.log('🟢 Ollama connected:', result.message);
  } else {
    console.log('🔌 Ollama not available, using mock responses');
  }
}

console.log('🧠 smartPDF initialized');
