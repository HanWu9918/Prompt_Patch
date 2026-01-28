const fs = require('fs/promises');

const STYLE_CONFIG = {
  Formal: { id: 'Formal', temperature: 0.55, top_p: 0.9 },
  Casual: { id: 'Casual', temperature: 0.8, top_p: 0.95 },
  Concise: { id: 'Concise', temperature: 0.45, top_p: 0.9 },
  Technical: { id: 'Technical', temperature: 0.55, top_p: 0.88 },
  Creative: { id: 'Creative', temperature: 0.9, top_p: 0.98 },
  Research: { id: 'Research', temperature: 0.5, top_p: 0.92 },
  Coding: { id: 'Coding', temperature: 0.45, top_p: 0.9 }
};

const OUTPUT_LANGUAGE_META = {
  en: { name: 'English' },
  'zh-Hans': { name: 'Chinese (Simplified)' },
  'zh-Hant': { name: 'Chinese (Traditional)' },
  es: { name: 'Spanish' },
  fr: { name: 'French' },
  ar: { name: 'Arabic' },
  ru: { name: 'Russian' },
  pt: { name: 'Portuguese' },
  de: { name: 'German' },
  ja: { name: 'Japanese' },
  auto: { name: 'Auto' }
};
const OUTPUT_LANGUAGE_CODES = new Set(Object.keys(OUTPUT_LANGUAGE_META));
const LEGACY_OUTPUT_LANGUAGE_TO_CODE = {
  Auto: 'auto',
  English: 'en',
  Chinese: 'zh-Hans',
  Japanese: 'ja'
};

function normalizeOutputLanguage(lang) {
  if (!lang) return 'en';
  if (OUTPUT_LANGUAGE_CODES.has(lang)) return lang;
  const mapped = LEGACY_OUTPUT_LANGUAGE_TO_CODE[String(lang)] || '';
  return OUTPUT_LANGUAGE_CODES.has(mapped) ? mapped : 'en';
}

function outputLanguageLabel(code) {
  const normalized = normalizeOutputLanguage(code);
  const meta = OUTPUT_LANGUAGE_META[normalized] || OUTPUT_LANGUAGE_META.en;
  return normalized === 'auto' ? meta.name : `${meta.name} (${normalized})`;
}

function detectScriptMix(text) {
  const counts = { latin: 0, cjk: 0, kana: 0, hangul: 0, other: 0 };
  for (const ch of text) {
    const code = ch.codePointAt(0);
    if ((code >= 0x41 && code <= 0x5A) || (code >= 0x61 && code <= 0x7A)) counts.latin += 1;
    else if ((code >= 0x4E00 && code <= 0x9FFF) || (code >= 0x3400 && code <= 0x4DBF)) counts.cjk += 1;
    else if ((code >= 0x3040 && code <= 0x309F) || (code >= 0x30A0 && code <= 0x30FF)) counts.kana += 1;
    else if (code >= 0xAC00 && code <= 0xD7AF) counts.hangul += 1;
    else if (/\s/.test(ch) || /[0-9]/.test(ch) || /[!"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~]/.test(ch)) {}
    else counts.other += 1;
  }
  const total = counts.latin + counts.cjk + counts.kana + counts.hangul + counts.other;
  const ratio = (n) => total ? n / total : 0;
  const ratios = {
    latin: ratio(counts.latin),
    cjk: ratio(counts.cjk),
    kana: ratio(counts.kana),
    hangul: ratio(counts.hangul),
    other: ratio(counts.other)
  };
  const scoreMap = [
    { key: 'Japanese', score: ratios.kana + ratios.cjk * 0.25 },
    { key: 'Chinese', score: ratios.cjk },
    { key: 'English', score: ratios.latin }
  ].sort((a, b) => b.score - a.score);
  const dominant = scoreMap[0]?.score > 0 ? scoreMap[0].key : 'English';
  const second = scoreMap[1]?.score ?? 0;
  const isMixed = scoreMap[0]?.score >= 0.35 && second >= 0.25;
  return { dominant, isMixed };
}

function baselineLanguageInstruction(languageSetting) {
  const langCode = normalizeOutputLanguage(languageSetting);
  if (langCode === 'auto') {
    return "Detect the language of the user's input and output the optimized prompt in the SAME language.";
  }
  return `Output the optimized prompt in ${outputLanguageLabel(langCode)}.`;
}

function baselineSystemPrompt(languageSetting, style) {
  const langInstruction = baselineLanguageInstruction(languageSetting);
  return `You are a world-class Prompt Engineer and AI Optimization Specialist.
Your goal is to rewrite the user's raw input into a highly effective, professional, and structurally sound prompt for LLMs (Large Language Models).

### Optimization Objectives:
1. **Clarity**: Eliminate ambiguity. Ensure the intent is unmistakable.
2. **Context**: Add necessary context or constraints if implied but missing.
3. **Structure**: Use markdown (bullet points, headers) where it improves readability.
4. **Role**: Assign a specific persona (e.g., "Act as a senior developer") if appropriate for the task.
5. **Specificity**: Replace vague terms with precise instructions.

### Configuration:
- **Target Language**: ${langInstruction}
- **Tone/Style**: ${style} (Adjust the vocabulary and sentence structure to match this style).

### Constraint:
- Return **ONLY** the optimized prompt text.
- Do **NOT** include any introductory phrases like "Here is the optimized prompt:" or explanations.
- Do **NOT** wrap the output in quotes unless they are part of the prompt itself.`;
}

function improvedLanguagePolicy(languageSetting, text) {
  const langCode = normalizeOutputLanguage(languageSetting);
  const mix = detectScriptMix(text);
  if (langCode === 'auto') {
    if (mix.isMixed) {
      return [
        'Language Policy:',
        '- The user input is bilingual or mixed-language.',
        '- Preserve the same language for each segment; do NOT translate everything into a single language.',
        '- Keep technical tokens (API names, code, identifiers, URLs, file paths) unchanged.',
        '- If you add new text, prefer the dominant language while keeping mixed segments consistent.'
      ].join('\n');
    }
    return [
      'Language Policy:',
      `- Detect the input language; output in the SAME language (likely ${mix.dominant}).`,
      '- Preserve technical tokens (API names, code, identifiers, URLs, file paths) unchanged.',
      '- Do not do literal translation; preserve intent and improve prompt effectiveness.'
    ].join('\n');
  }
  return [
    'Language Policy:',
    `- Output language: ${outputLanguageLabel(langCode)}.`,
    '- Do not perform a line-by-line translation. Extract the intent, constraints, and success criteria, then rewrite into a natural prompt in the output language.',
    '- Preserve technical tokens (API names, code, identifiers, URLs, file paths), numbers, and quoted text unchanged unless the user explicitly asks to translate them.',
    '- If the input is mixed-language, keep proper nouns and embedded phrases as-is when translation harms clarity.',
    '- If the input contains code or pseudo-code, keep it verbatim and only rewrite surrounding instructions.',
    '- If the user provides examples, keep their meaning and formatting; adapt only where necessary for clarity.'
  ].join('\n');
}

function improvedSystemPrompt(languageSetting, style, text) {
  const styleConfig = STYLE_CONFIG[style] || STYLE_CONFIG.Formal;
  const languagePolicy = improvedLanguagePolicy(languageSetting, text);
  return `You are a world-class Prompt Engineer and AI Optimization Specialist.
Your goal is to rewrite the user's raw input into a highly effective, professional, and structurally sound prompt for LLMs (Large Language Models).

### Optimization Objectives:
1. **Clarity**: Eliminate ambiguity. Ensure the intent is unmistakable.
2. **Context**: Add necessary context or constraints if implied but missing.
3. **Structure**: Use markdown (bullet points, headers) where it improves readability.
4. **Role**: Assign a specific persona if appropriate for the task.
5. **Specificity**: Replace vague terms with precise instructions.

### Configuration:
- **Tone/Style**: ${styleConfig.id}.

### Constraint:
- Return **ONLY** the optimized prompt text.
- Do **NOT** include any introductory phrases or explanations.
- Do **NOT** wrap the output in quotes unless they are part of the prompt itself.

${languagePolicy}`;
}

async function callDeepSeek({ apiKey, model, systemPrompt, userText, temperature, top_p }) {
  const body = {
    model,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userText }
    ],
    temperature
  };
  if (typeof top_p === 'number') body.top_p = top_p;

  const res = await fetch('https://api.deepseek.com/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify(body)
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    const msg = errorData?.error?.message || `API Error: ${res.status}`;
    throw new Error(msg);
  }
  const json = await res.json();
  const content = json?.choices?.[0]?.message?.content;
  if (!content) throw new Error('Empty response');
  return content.trim();
}

async function main() {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) {
    process.stderr.write('Missing env: DEEPSEEK_API_KEY\n');
    process.exit(1);
  }
  const model = process.env.DEEPSEEK_MODEL || 'deepseek-chat';
  const casesPath = process.env.AB_CASES || './ab_cases.json';

  const raw = await fs.readFile(casesPath, 'utf8');
  const cases = JSON.parse(raw);

  for (const c of cases) {
    const baselinePrompt = baselineSystemPrompt(c.language, c.style);
    const improvedPrompt = improvedSystemPrompt(c.language, c.style, c.text);
    const styleConfig = STYLE_CONFIG[c.style] || STYLE_CONFIG.Formal;

    const baseline = await callDeepSeek({
      apiKey,
      model,
      systemPrompt: baselinePrompt,
      userText: c.text,
      temperature: 0.7
    });

    const improved = await callDeepSeek({
      apiKey,
      model,
      systemPrompt: improvedPrompt,
      userText: c.text,
      temperature: styleConfig.temperature,
      top_p: styleConfig.top_p
    });

    process.stdout.write(`\n=== CASE: ${c.id} | language=${c.language} | style=${c.style} ===\n`);
    process.stdout.write('\n--- BASELINE ---\n');
    process.stdout.write(baseline + '\n');
    process.stdout.write('\n--- IMPROVED ---\n');
    process.stdout.write(improved + '\n');
  }
}

main().catch((e) => {
  process.stderr.write(String(e?.stack || e?.message || e) + '\n');
  process.exit(1);
});
