# AI-Native PDF Paper Reader — Build Plan

## Architecture Overview

### Core Modules
1. **PDF Renderer** — renders PDF pages as canvas/images, preserves text layer for interaction
2. **Citation Detector** — parses inline citations `[1,2,3]` or `(Smith et al., 2023)` from text layer
3. **Text Selector** — enables paragraph/sentence selection for "Help Me Understand"
4. **Tooltip Engine** — hover-triggered popover with contextual AI summaries
5. **Side Panel** — expandable panel for deep-dive on citations
6. **Note Engine** — inline sticky notes with cloud save
7. **AI Service Layer** — abstraction over Anthropic API calls (swappable with mocks)

---

## Feature Breakdown

### Feature 1: Citation Hover Summary
**Trigger**: User hovers over `[1]` or `(Author, Year)` in text
**Steps**:
1. Parse text layer → identify citation spans
2. On hover, extract surrounding sentence + paragraph (context window)
3. Call AI with: `{citation_metadata, surrounding_context}` → contextual summary
4. Display tooltip with summary (NOT the raw abstract)
5. After 300ms hover, show "Click to learn more →" affordance

**Mock behavior**: Return pre-written summaries for 3-5 fixture citations

### Feature 2: Citation Group Summary
**Trigger**: Hover over `[1,2,3]` group
**Steps**:
1. Detect citation groups (regex: `\[(\d+[,\s]*)+\]`)
2. Collect metadata for all N papers
3. Call AI with all N abstracts + surrounding context → bird's-eye synthesis
4. Show grouped tooltip with "These N papers collectively..." framing

**Mock behavior**: Pre-written group summary for a 3-citation cluster

### Feature 3: Citation Side Panel
**Trigger**: Click on any citation
**Steps**:
1. Open right side panel (animated slide-in)
2. Show: paper title, authors, year, venue
3. AI summary (full, not just tooltip snippet)
4. Key relevant sections for current paper's context
5. "Open Paper" button → opens PDF in new tab
6. "Find in Current Paper" → scrolls to where this citation is discussed

### Feature 4: Help Me Understand
**Trigger**: User selects text (mouseup on any paragraph/sentence)
**Steps**:
1. Show floating toolbar above selection: [Explain] [Simplify] [Define Terms]
2. On click → send selection + surrounding context to AI
3. Display explanation in bottom drawer or inline annotation
4. Levels: ELI5, Technical, Contextual (tabs)

### Feature 5: Paper TLDR
**Trigger**: Fixed button in top toolbar "TLDR"
**Steps**:
1. Extract paper title, abstract, intro, conclusion
2. Call AI with: full paper text (chunked if needed) + user context hint
3. Return: 3-5 bullet TLDR + "What's new vs prior work" section
4. Display in collapsible top banner

### Feature 6: Note Taking
**Trigger**: Right-click or toolbar button on selection
**Steps**:
1. Create inline note anchor on text
2. Open note editor popover
3. Save to localStorage (v1) or cloud (v2)
4. Show note indicators in page margin
5. Notes panel: list all notes with page refs

---

## Data Structures

```typescript
interface Paper {
  id: string
  title: string
  authors: string[]
  year: number
  abstract: string
  pdfUrl?: string
  sections?: Section[]
}

interface Citation {
  id: string           // e.g. "[1]" or "(Smith, 2023)"
  refNumber?: number
  paper?: Paper
  textSpanStart: number
  textSpanEnd: number
  surroundingContext: string
  pageNumber: number
}

interface CitationGroup {
  citations: Citation[]
  groupSpanStart: number
  groupSpanEnd: number
}

interface Note {
  id: string
  pageNumber: number
  selectedText: string
  noteContent: string
  createdAt: Date
  color: string
}

interface AIRequest {
  type: 'citation_hover' | 'group_hover' | 'explain' | 'tldr'
  context: string
  citationMetadata?: Paper[]
  selectedText?: string
}
```

---

## Mock Data Strategy

For prototype, pre-generate responses for:
1. **Citation [1]** → "Attention Is All You Need" contextual summary
2. **Citation [3]** → "BERT" contextual summary  
3. **Citations [1,2,3]** → Group summary about transformer architectures
4. **Selected paragraph** → Simplified explanation
5. **TLDR** → Paper overview

All mock responses stored in `mockResponses.js`, called via same `aiService` interface that will later use real API calls.

---

## Test Harness

### Unit Tests
- `parseCitations(text)` → extracts all citation spans correctly
- `buildContext(citationSpan, fullText)` → returns ±2 sentences + paragraph
- `groupCitations(citationList)` → merges adjacent/grouped cites

### Integration Tests  
- Hover → tooltip appears within 200ms
- Click → side panel opens with correct paper data
- Text select → toolbar appears above selection
- TLDR → banner populates

### Visual Regression
- Tooltip positioning (near edges, at top/bottom of page)
- Side panel doesn't obscure reading area
- Mobile: tooltip converts to bottom sheet

---

## Iteration Plan

### Iteration 0 — Skeleton (current)
- [ ] Static PDF rendering (fixture PDF)
- [ ] Citation detection (regex on text layer)
- [ ] Hover tooltip with mock summaries
- [ ] Click → side panel with mock data

### Iteration 1 — Core Interactions
- [ ] Text selection toolbar
- [ ] "Help Me Understand" with mock explanations
- [ ] TLDR banner with mock content
- [ ] Keyboard navigation (Esc to close, Tab between citations)

### Iteration 2 — Real AI Integration
- [ ] Wire `aiService.getCitationSummary()` to Anthropic API
- [ ] Wire `aiService.explainText()` to Anthropic API
- [ ] Wire `aiService.getTLDR()` to Anthropic API
- [ ] Loading states with streaming text

### Iteration 3 — Notes & Persistence
- [ ] Note creation and display
- [ ] localStorage persistence
- [ ] Export notes as markdown
- [ ] Cloud sync (optional)

### Iteration 4 — Polish
- [ ] Real PDF upload (FileReader API)
- [ ] Citation metadata from Semantic Scholar API
- [ ] Full paper open in split view
- [ ] Reading progress tracking