/**
 * Prompt Templates — centralized prompts for all AI features.
 * Each function returns { system, user } strings ready for the Ollama provider.
 */

export function citationSummaryPrompt(citationId, paperTitle, paperAbstract, context) {
  return {
    system: `You are a research assistant helping a scientist read a paper. When they hover over a citation, provide a concise 2-3 sentence summary of HOW the cited paper relates to the current context. Focus on WHY it's being cited here, not a generic abstract summary. Be specific and contextual.`,
    user: `The reader is reading a paper and encountered citation [${citationId}].

Surrounding context from the paper:
"${context.slice(0, 800)}"

Cited paper: "${paperTitle || 'Unknown'}"
${paperAbstract ? `Abstract: "${paperAbstract.slice(0, 500)}"` : ''}

Provide a brief, contextual summary (2-3 sentences) of why this paper is cited here and what it contributes to the argument being made.`,
  };
}

export function groupSummaryPrompt(paperTitles, context) {
  return {
    system: `You are a research assistant. The reader is hovering over a group of citations. Synthesize how these papers collectively support the argument being made. Be concise (3-4 sentences).`,
    user: `The reader encountered these papers cited together:
${paperTitles.map((t, i) => `${i + 1}. "${t}"`).join('\n')}

Context where they appear:
"${context.slice(0, 800)}"

Briefly synthesize how these papers collectively relate to the point being made.`,
  };
}

export function deepDivePrompt(paperTitle, paperAbstract, context) {
  return {
    system: `You are a research assistant providing a structured deep-dive on a cited paper. Format your response as JSON with these fields:
- keyContribution: string (2-3 sentences on the paper's main contribution)
- methodology: string (2-3 sentences on the approach/method)
- relevantFindings: string (2-3 sentences on findings most relevant to the reader's paper)
- sections: string[] (2-3 suggested sections to read in the cited paper)

Return ONLY valid JSON, no markdown fences.`,
    user: `Paper: "${paperTitle || 'Unknown'}"
${paperAbstract ? `Abstract: "${paperAbstract.slice(0, 600)}"` : ''}

Context where it's cited:
"${context.slice(0, 500)}"

Provide a structured analysis.`,
  };
}

export function explainPrompt(selectedText, context, action) {
  const actionMap = {
    explain: 'Explain this passage clearly, breaking down the key concepts. Assume the reader has a general science background but may not be an expert in this specific area.',
    simplify: 'Explain this passage in simple terms that a college student could understand. Avoid jargon entirely. Use analogies where helpful.',
    define: 'Identify and define the key technical terms in this passage. Format each as: **Term**: definition. Be concise but precise.',
  };

  return {
    system: `You are a research assistant helping a reader understand a scientific paper. ${actionMap[action] || actionMap.explain}`,
    user: `Selected text:
"${selectedText}"

${context ? `Surrounding context:\n"${context.slice(0, 600)}"` : ''}

Provide your explanation.`,
  };
}

export function tldrPrompt(paperText) {
  return {
    system: `You are a research assistant. Generate a structured summary of a scientific paper. Format your response as JSON with these fields:
- summary: string[] (3-5 key takeaway bullet points)
- whatsNew: string (2-3 sentences on what's new vs prior work)
- limitations: string (1-2 sentences on limitations)

Return ONLY valid JSON, no markdown fences.`,
    user: `Paper text (may be truncated):
"${paperText.slice(0, 12000)}"

Generate a structured TLDR summary.`,
  };
}
