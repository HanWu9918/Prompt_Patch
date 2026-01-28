// AI Prompt Optimizer - Background Service Worker

const STYLE_CONFIG_FALLBACK = {
  Formal: {
    id: 'Formal',
    systemFocus: 'Use a formal, precise, and professional tone suitable for business or official communication.',
    outputGuidelines: [
      'Prefer clear headings and bullet lists for constraints and deliverables.',
      'Use unambiguous language and avoid slang.'
    ],
    temperature: 0.55,
    top_p: 0.9
  },
  Casual: {
    id: 'Casual',
    systemFocus: 'Use a relaxed, conversational tone while keeping instructions clear and actionable.',
    outputGuidelines: [
      'Keep it friendly and direct.',
      'Still include constraints and acceptance criteria when present.'
    ],
    temperature: 0.8,
    top_p: 0.95
  },
  Concise: {
    id: 'Concise',
    systemFocus: 'Be as concise as possible while preserving all important constraints and acceptance criteria.',
    outputGuidelines: [
      'Remove filler and redundancy.',
      'Prefer compact bullet points.'
    ],
    temperature: 0.45,
    top_p: 0.9
  },
  Technical: {
    id: 'Technical',
    systemFocus: 'Use domain-specific terminology accurately and focus on unambiguous, implementation-ready instructions.',
    outputGuidelines: [
      'Include explicit constraints, inputs/outputs, edge cases, and assumptions when helpful.',
      'Prefer precise nouns/verbs over vague wording.'
    ],
    temperature: 0.55,
    top_p: 0.88
  },
  Creative: {
    id: 'Creative',
    systemFocus: 'Encourage diverse, imaginative formulations while still maintaining executable, testable instructions.',
    outputGuidelines: [
      'Offer room for novelty but keep the goal and constraints explicit.',
      'Avoid over-specifying unless the user asks.'
    ],
    temperature: 0.9,
    top_p: 0.98
  },
  Research: {
    id: 'Research',
    systemFocus: 'Assume the topic is academic research, paper writing, or literature review. Emphasize rigorous, objective, logically structured language, accurate terminology, and support tasks such as abstracts, research questions, methodology descriptions, and result interpretation.',
    outputGuidelines: [
      'Encourage a structured output (e.g., Background, Related Work, Problem Statement, Research Questions, Methods, Evaluation, Limitations).',
      'Ask for missing research context only when necessary (scope, dataset, baselines, metrics, constraints).',
      'Avoid unverifiable claims; prefer cautious language where appropriate.'
    ],
    temperature: 0.5,
    top_p: 0.92
  },
  Coding: {
    id: 'Coding',
    systemFocus: 'Assume the topic is programming or software development. Focus on precise, executable instructions, code context, best practices, edge cases, and clear structure with code blocks and step-by-step guidance.',
    outputGuidelines: [
      'If code is present, keep it verbatim and request minimal missing context (runtime, versions, expected behavior, error logs).',
      'Prefer step-by-step debugging or implementation instructions.',
      'Use code blocks when appropriate and specify constraints, edge cases, and tests.'
    ],
    temperature: 0.45,
    top_p: 0.9
  }
};

let STYLE_CONFIG_CACHE = null;

async function loadStyleConfig() {
  if (STYLE_CONFIG_CACHE) return STYLE_CONFIG_CACHE;
  try {
    const url = chrome.runtime.getURL('style_config.json');
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Failed to load style_config.json: ${res.status}`);
    const json = await res.json();
    STYLE_CONFIG_CACHE = json;
    return STYLE_CONFIG_CACHE;
  } catch {
    STYLE_CONFIG_CACHE = STYLE_CONFIG_FALLBACK;
    return STYLE_CONFIG_CACHE;
  }
}

function normalizeStyleConfig(raw, fallbackId) {
  const id = String(raw?.id || fallbackId || 'Formal');
  const systemFocus = String(raw?.systemFocus || STYLE_CONFIG_FALLBACK[id]?.systemFocus || STYLE_CONFIG_FALLBACK.Formal.systemFocus);
  const outputGuidelines = Array.isArray(raw?.outputGuidelines) ? raw.outputGuidelines.map(String).filter(Boolean) : (STYLE_CONFIG_FALLBACK[id]?.outputGuidelines || STYLE_CONFIG_FALLBACK.Formal.outputGuidelines);
  const temperature = typeof raw?.temperature === 'number' ? raw.temperature : (STYLE_CONFIG_FALLBACK[id]?.temperature ?? STYLE_CONFIG_FALLBACK.Formal.temperature);
  const top_p = typeof raw?.top_p === 'number' ? raw.top_p : (STYLE_CONFIG_FALLBACK[id]?.top_p ?? STYLE_CONFIG_FALLBACK.Formal.top_p);
  return { id, systemFocus, outputGuidelines, temperature, top_p };
}

async function getStyleConfig(styleId) {
  const all = await loadStyleConfig();
  const raw = all?.[styleId] || STYLE_CONFIG_FALLBACK?.[styleId] || STYLE_CONFIG_FALLBACK.Formal;
  return normalizeStyleConfig(raw, styleId);
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  const handler = async () => {
    switch (request.type) {
      case 'OPTIMIZE_PROMPT':
        return await handleOptimization(request.data);
      case 'LIST_PROFILES':
        return await listProfiles();
      case 'UPSERT_PROFILE':
        return await upsertProfile(request.data);
      case 'DELETE_PROFILE':
        return await deleteProfile(request.data);
      case 'SET_ACTIVE_PROFILE':
        return await setActiveProfile(request.data);
      case 'FETCH_MODELS':
        return await fetchModels(request.data);
      default:
        throw new Error(`Unknown request type: ${request.type}`);
    }
  };

  handler()
    .then((result) => sendResponse({ success: true, data: result }))
    .catch((error) => sendResponse({ success: false, error: error.message }));

  return true; // Keep the message channel open for async response
});

function storageGet(keysWithDefaults) {
  return new Promise((resolve) => chrome.storage.local.get(keysWithDefaults, resolve));
}

function storageSet(obj) {
  return new Promise((resolve, reject) => {
    chrome.storage.local.set(obj, () => {
      if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
      else resolve();
    });
  });
}

const PROVIDERS = {
  deepseek: { kind: 'openai', defaultBaseUrl: 'https://api.deepseek.com', chatPath: '/chat/completions', modelsPath: '/models' },
  openai: { kind: 'openai', defaultBaseUrl: 'https://api.openai.com/v1', chatPath: '/chat/completions', modelsPath: '/models' },
  openrouter: { kind: 'openai', defaultBaseUrl: 'https://openrouter.ai/api/v1', chatPath: '/chat/completions', modelsPath: '/models' },
  bailian: { kind: 'openai', defaultBaseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1', chatPath: '/chat/completions', modelsPath: '/models' },
  zhipu: { kind: 'openai', defaultBaseUrl: 'https://open.bigmodel.cn/api/paas/v4', chatPath: '/chat/completions', modelsPath: '/models' }, // CN
  zhipu_intl: { kind: 'openai', defaultBaseUrl: 'https://api.z.ai/api/paas/v4', chatPath: '/chat/completions', modelsPath: '/models' }, // International (Z.ai)
  kimi: { kind: 'openai', defaultBaseUrl: 'https://api.moonshot.cn/v1', chatPath: '/chat/completions', modelsPath: '/models' }, // CN
  kimi_intl: { kind: 'openai', defaultBaseUrl: 'https://api.moonshot.ai/v1', chatPath: '/chat/completions', modelsPath: '/models' }, // International
  doubao: { kind: 'openai', defaultBaseUrl: 'https://ark.cn-beijing.volces.com/api/v3', chatPath: '/chat/completions', modelsPath: '/models' },
  groq: { kind: 'openai', defaultBaseUrl: 'https://api.groq.com/openai/v1', chatPath: '/chat/completions', modelsPath: '/models' },
  together: { kind: 'openai', defaultBaseUrl: 'https://api.together.xyz/v1', chatPath: '/chat/completions', modelsPath: '/models' },
  gemini: { kind: 'gemini', defaultBaseUrl: 'https://generativelanguage.googleapis.com/v1beta', modelsPath: '/models' },
  anthropic: { kind: 'anthropic', defaultBaseUrl: 'https://api.anthropic.com', messagesPath: '/v1/messages' },
  custom: { kind: 'custom' }
};

const OUTPUT_LANGUAGE_META = {
  auto: { name: 'Auto' },
  en: { name: 'English' },
  'zh-Hans': { name: 'Chinese (Simplified)' },
  'zh-Hant': { name: 'Chinese (Traditional)' },
  es: { name: 'Spanish' },
  fr: { name: 'French' },
  ar: { name: 'Arabic' },
  ru: { name: 'Russian' },
  pt: { name: 'Portuguese' },
  de: { name: 'German' },
  ja: { name: 'Japanese' }
};
const OUTPUT_LANGUAGE_CODES = new Set(Object.keys(OUTPUT_LANGUAGE_META));
const LEGACY_OUTPUT_LANGUAGE_TO_CODE = {
  Auto: 'auto',
  English: 'en',
  Chinese: 'zh-Hans',
  Japanese: 'ja'
};

function newId() {
  if (crypto?.randomUUID) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function normalizeProvider(provider) {
  const p = String(provider || '').toLowerCase();
  return PROVIDERS[p] ? p : 'deepseek';
}

function normalizeOutputLanguage(lang) {
  if (!lang) return 'auto';
  if (OUTPUT_LANGUAGE_CODES.has(lang)) return lang;
  const mapped = LEGACY_OUTPUT_LANGUAGE_TO_CODE[String(lang)] || '';
  return OUTPUT_LANGUAGE_CODES.has(mapped) ? mapped : 'auto';
}

function outputLanguageLabel(code) {
  const normalized = normalizeOutputLanguage(code);
  const meta = OUTPUT_LANGUAGE_META[normalized] || OUTPUT_LANGUAGE_META.en;
  return `${meta.name} (${normalized})`;
}

function ensureUrlNoTrailingSlash(url) {
  return String(url || '').replace(/\/+$/, '');
}

function getProviderMeta(provider) {
  const p = normalizeProvider(provider);
  return { id: p, ...PROVIDERS[p] };
}

function normalizeProfile(raw) {
  const provider = normalizeProvider(raw?.provider);
  const meta = getProviderMeta(provider);
  const id = String(raw?.id || newId());
  const name = String(raw?.name || `${provider}-${id.slice(0, 6)}`);
  const apiKey = String(raw?.apiKey || '');
  const baseUrl = ensureUrlNoTrailingSlash(raw?.baseUrl || meta.defaultBaseUrl || '');
  const model = String(raw?.model || '');
  const endpointUrl = String(raw?.endpointUrl || '');
  const headersJson = String(raw?.headersJson || '');
  const bodyJson = String(raw?.bodyJson || '');
  const responsePath = String(raw?.responsePath || '');
  return { id, name, provider, apiKey, baseUrl, model, endpointUrl, headersJson, bodyJson, responsePath };
}

async function getProfilesState() {
  const stored = await storageGet({
    providerProfiles: null,
    activeProfileId: null,
    apiKey: '',
    model: 'deepseek-chat'
  });

  let providerProfiles = Array.isArray(stored.providerProfiles) ? stored.providerProfiles.map(normalizeProfile) : [];
  let activeProfileId = stored.activeProfileId || null;

  if (!providerProfiles.length && stored.apiKey) {
    const migrated = normalizeProfile({
      id: newId(),
      name: 'DeepSeek',
      provider: 'deepseek',
      apiKey: stored.apiKey,
      baseUrl: 'https://api.deepseek.com',
      model: stored.model || 'deepseek-chat'
    });
    providerProfiles = [migrated];
    activeProfileId = migrated.id;
    await storageSet({ providerProfiles, activeProfileId });
  }

  if (activeProfileId && !providerProfiles.some(p => p.id === activeProfileId)) {
    activeProfileId = providerProfiles[0]?.id || null;
    await storageSet({ activeProfileId });
  }

  return { providerProfiles, activeProfileId };
}

async function listProfiles() {
  return await getProfilesState();
}

async function upsertProfile(data) {
  const profile = normalizeProfile(data?.profile);
  const { providerProfiles, activeProfileId } = await getProfilesState();
  const idx = providerProfiles.findIndex(p => p.id === profile.id);
  const next = [...providerProfiles];
  if (idx >= 0) next[idx] = profile;
  else next.push(profile);
  const nextActive = data?.setActive ? profile.id : (activeProfileId || profile.id);
  await storageSet({ providerProfiles: next, activeProfileId: nextActive });
  return { providerProfiles: next, activeProfileId: nextActive };
}

async function deleteProfile(data) {
  const id = String(data?.id || '');
  const { providerProfiles, activeProfileId } = await getProfilesState();
  const next = providerProfiles.filter(p => p.id !== id);
  const nextActive = activeProfileId === id ? (next[0]?.id || null) : activeProfileId;
  await storageSet({ providerProfiles: next, activeProfileId: nextActive });
  return { providerProfiles: next, activeProfileId: nextActive };
}

async function setActiveProfile(data) {
  const id = String(data?.id || '');
  const { providerProfiles } = await getProfilesState();
  if (!providerProfiles.some(p => p.id === id)) {
    throw new Error('Profile not found');
  }
  await storageSet({ activeProfileId: id });
  return { activeProfileId: id };
}

function tryParseJson(text) {
  if (!text || !String(text).trim()) return null;
  return JSON.parse(String(text));
}

function applyStringTemplate(str, ctx) {
  return String(str).replace(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g, (_, key) => {
    const val = key.split('.').reduce((acc, k) => acc?.[k], ctx);
    if (val === undefined || val === null) return '';
    if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') return String(val);
    return JSON.stringify(val);
  });
}

function applyTemplate(value, ctx) {
  if (typeof value === 'string') {
    if (value.trim() === '{{messages}}') return ctx.messages;
    return applyStringTemplate(value, ctx);
  }
  if (Array.isArray(value)) return value.map(v => applyTemplate(v, ctx));
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = applyTemplate(v, ctx);
    return out;
  }
  return value;
}

function getByPath(obj, path) {
  if (!path) return undefined;
  const parts = String(path).split('.').filter(Boolean);
  let cur = obj;
  for (const p of parts) {
    const m = p.match(/^(.+)\[(\d+)\]$/);
    if (m) {
      cur = cur?.[m[1]];
      cur = Array.isArray(cur) ? cur[Number(m[2])] : undefined;
    } else if (/^\d+$/.test(p)) {
      cur = Array.isArray(cur) ? cur[Number(p)] : undefined;
    } else {
      cur = cur?.[p];
    }
  }
  return cur;
}

function extractTextFromResponse(json) {
  const openai = json?.choices?.[0]?.message?.content;
  if (typeof openai === 'string') return openai;
  const anthropic = json?.content?.map?.(p => p?.text).filter(Boolean).join('');
  if (typeof anthropic === 'string' && anthropic) return anthropic;
  const gemini = json?.candidates?.[0]?.content?.parts?.map?.(p => p?.text).filter(Boolean).join('');
  if (typeof gemini === 'string' && gemini) return gemini;
  return null;
}

function originPatternFromUrl(url) {
  const u = new URL(url);
  return `${u.protocol}//${u.host}/*`;
}

function permissionsContains(origins) {
  return new Promise((resolve) => chrome.permissions.contains({ origins }, resolve));
}

function permissionsRequest(origins) {
  return new Promise((resolve) => chrome.permissions.request({ origins }, resolve));
}

async function ensureHostAccessForUrl(url) {
  const pattern = originPatternFromUrl(url);
  const has = await permissionsContains([pattern]);
  if (has) return;
  const granted = await permissionsRequest([pattern]);
  if (!granted) {
    throw new Error(`API 域名权限未授权：${pattern}`);
  }
}

async function fetchJsonWithError(url, init) {
  const res = await fetch(url, init);
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = json?.error?.message || json?.message || json?.error?.msg || `API Error: ${res.status}`;
    throw new Error(msg);
  }
  return json;
}

function fallbackModels(provider) {
  switch (normalizeProvider(provider)) {
    case 'deepseek':
      return ['deepseek-chat', 'deepseek-reasoner'];
    case 'openai':
      return ['gpt-4o-mini', 'gpt-4o', 'o1-mini', 'o1'];
    case 'openrouter':
      return [];
    case 'kimi':
    case 'kimi_intl':
      return ['moonshot-v1-8k', 'moonshot-v1-32k', 'moonshot-v1-128k'];
    case 'zhipu':
    case 'zhipu_intl':
      return ['glm-4', 'glm-4-air', 'glm-4-flash'];
    case 'doubao':
      return ['doubao-pro-32k-240615', 'doubao-seed-1-6-lite-251015'];
    case 'bailian':
      return ['qwen-plus', 'qwen-max', 'qwen-turbo'];
    case 'groq':
      return ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'];
    case 'together':
      return ['openai/gpt-oss-20b', 'Qwen/Qwen2.5-72B-Instruct-Turbo'];
    case 'anthropic':
      return ['claude-3-5-sonnet-20241022', 'claude-3-opus-20240229', 'claude-3-haiku-20240307'];
    case 'gemini':
      return ['gemini-1.5-pro', 'gemini-1.5-flash', 'gemini-2.0-flash'];
    default:
      return [];
  }
}

async function fetchModels(data) {
  const provider = normalizeProvider(data?.provider);
  const meta = getProviderMeta(provider);
  const apiKey = String(data?.apiKey || '');
  const baseUrl = ensureUrlNoTrailingSlash(data?.baseUrl || meta.defaultBaseUrl || '');

  if (meta.kind === 'gemini') {
    if (!apiKey) return fallbackModels(provider);
    const url = `${baseUrl}${meta.modelsPath}?key=${encodeURIComponent(apiKey)}`;
    await ensureHostAccessForUrl(url);
    const json = await fetchJsonWithError(url, { method: 'GET' });
    const models = Array.isArray(json?.models) ? json.models.map(m => String(m?.name || '')).filter(Boolean) : [];
    return models.map(m => m.startsWith('models/') ? m.slice('models/'.length) : m);
  }

  if (meta.kind === 'openai') {
    const url = `${baseUrl}${meta.modelsPath}`;
    await ensureHostAccessForUrl(url);
    const headers = {};
    if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
    const json = await fetchJsonWithError(url, { method: 'GET', headers });
    const models = Array.isArray(json?.data) ? json.data.map(m => String(m?.id || '')).filter(Boolean) : [];
    return models.length ? models : fallbackModels(provider);
  }

  return fallbackModels(provider);
}

async function resolveActiveProfile(profileId, legacy) {
  const { providerProfiles, activeProfileId } = await getProfilesState();
  const id = profileId || activeProfileId;
  const found = providerProfiles.find(p => p.id === id);
  if (found) return found;
  if (legacy?.apiKey) {
    return normalizeProfile({
      id: newId(),
      name: 'DeepSeek (Legacy)',
      provider: 'deepseek',
      apiKey: legacy.apiKey,
      baseUrl: 'https://api.deepseek.com',
      model: legacy.model || 'deepseek-chat'
    });
  }
  return null;
}

async function callProvider(profile, payload) {
  const meta = getProviderMeta(profile.provider);
  const apiKey = profile.apiKey;
  const baseUrl = ensureUrlNoTrailingSlash(profile.baseUrl || meta.defaultBaseUrl || '');

  if (meta.kind === 'openai') {
    const url = `${baseUrl}${meta.chatPath}`;
    await ensureHostAccessForUrl(url);
    const body = {
      model: profile.model,
      messages: payload.messages,
      temperature: payload.temperature,
      top_p: payload.top_p
    };
    const json = await fetchJsonWithError(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(apiKey ? { 'Authorization': `Bearer ${apiKey}` } : {})
      },
      body: JSON.stringify(body)
    });
    const text = extractTextFromResponse(json);
    if (!text) throw new Error('No response from AI');
    return text;
  }

  if (meta.kind === 'anthropic') {
    if (!apiKey) throw new Error('API Key is missing');
    const url = `${baseUrl}${meta.messagesPath}`;
    await ensureHostAccessForUrl(url);
    const body = {
      model: profile.model,
      max_tokens: 1200,
      system: payload.system,
      messages: [{ role: 'user', content: payload.userText }],
      temperature: payload.temperature,
      top_p: payload.top_p
    };
    const json = await fetchJsonWithError(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify(body)
    });
    const text = extractTextFromResponse(json);
    if (!text) throw new Error('No response from AI');
    return text;
  }

  if (meta.kind === 'gemini') {
    if (!apiKey) throw new Error('API Key is missing');
    const model = String(profile.model || '').replace(/^models\//, '');
    if (!model) throw new Error('Model is missing');
    const url = `${baseUrl}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    await ensureHostAccessForUrl(url);
    const body = {
      systemInstruction: { parts: [{ text: payload.system }] },
      contents: [{ role: 'user', parts: [{ text: payload.userText }] }],
      generationConfig: { temperature: payload.temperature, topP: payload.top_p }
    };
    const json = await fetchJsonWithError(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const text = extractTextFromResponse(json);
    if (!text) throw new Error('No response from AI');
    return text;
  }

  if (meta.kind === 'custom') {
    const endpointUrl = String(profile.endpointUrl || '');
    if (!endpointUrl) throw new Error('Endpoint URL is missing');
    await ensureHostAccessForUrl(endpointUrl);
    const headersTemplate = tryParseJson(profile.headersJson) || {};
    const bodyTemplate = tryParseJson(profile.bodyJson);
    if (!bodyTemplate) throw new Error('Body Template JSON is invalid');
    const ctx = {
      apiKey: profile.apiKey,
      model: profile.model,
      temperature: payload.temperature,
      top_p: payload.top_p,
      systemPrompt: payload.system,
      userText: payload.userText,
      messages: payload.messages
    };
    const headers = applyTemplate(headersTemplate, ctx);
    const body = applyTemplate(bodyTemplate, ctx);
    const json = await fetchJsonWithError(endpointUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body)
    });
    const extracted = profile.responsePath ? getByPath(json, profile.responsePath) : null;
    const text = typeof extracted === 'string' ? extracted : extractTextFromResponse(json);
    if (!text) throw new Error('No response from AI');
    return text;
  }

  throw new Error('Unsupported provider');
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
  const totalLetters = counts.latin + counts.cjk + counts.kana + counts.hangul + counts.other;
  const ratio = (n) => totalLetters ? n / totalLetters : 0;
  const mix = {
    counts,
    ratios: {
      latin: ratio(counts.latin),
      cjk: ratio(counts.cjk),
      kana: ratio(counts.kana),
      hangul: ratio(counts.hangul),
      other: ratio(counts.other)
    }
  };
  const scoreMap = [
    { key: 'Japanese', score: mix.ratios.kana + mix.ratios.cjk * 0.25 },
    { key: 'Chinese', score: mix.ratios.cjk },
    { key: 'English', score: mix.ratios.latin }
  ];
  scoreMap.sort((a, b) => b.score - a.score);
  const dominant = scoreMap[0]?.score > 0 ? scoreMap[0].key : 'English';
  const second = scoreMap[1]?.score ?? 0;
  const isMixed = scoreMap[0]?.score >= 0.35 && second >= 0.25;
  return { dominant, isMixed, ratios: mix.ratios };
}

function summarizeUserVoice(examples) {
  const sample = examples.filter(Boolean).slice(-12);
  const joined = sample.join('\n\n');
  const hasMarkdown = /(^|\n)\s{0,3}([#*-]|\d+[.)])\s+/.test(joined);
  const usesHeadings = /(^|\n)\s{0,3}#{1,6}\s+/.test(joined);
  const usesBullets = /(^|\n)\s{0,3}[-*]\s+/.test(joined);
  const usesNumbered = /(^|\n)\s{0,3}\d+[.)]\s+/.test(joined);
  const usesEmojis = /[\u{1F300}-\u{1FAFF}]/u.test(joined);
  const usesExclamation = /!|！/.test(joined);
  const prefersPolite = /\bplease\b|请|麻烦|劳烦/i.test(joined);
  const usesFirstPerson = /\bI\b|我|我们/i.test(joined);
  const usesSecondPerson = /\byou\b|你|您/i.test(joined);
  const avgLineLen = (() => {
    const lines = joined.split('\n').map(l => l.trim()).filter(Boolean);
    if (!lines.length) return 0;
    const total = lines.reduce((sum, l) => sum + l.length, 0);
    return Math.round(total / lines.length);
  })();
  const density = avgLineLen >= 120 ? 'dense' : avgLineLen >= 70 ? 'medium' : 'short';
  return {
    hasMarkdown,
    usesHeadings,
    usesBullets,
    usesNumbered,
    usesEmojis,
    usesExclamation,
    prefersPolite,
    usesFirstPerson,
    usesSecondPerson,
    density
  };
}

function buildVoiceInstruction(voice) {
  const parts = [];
  if (voice.prefersPolite) parts.push('keep a polite, helpful tone');
  if (!voice.prefersPolite && voice.usesExclamation) parts.push('keep an energetic, direct tone');
  if (voice.hasMarkdown) parts.push('use markdown structure similar to the user (headings/lists) when helpful');
  if (!voice.hasMarkdown) parts.push('avoid over-formatting; keep formatting minimal unless it improves clarity');
  if (voice.usesHeadings) parts.push('prefer short section headings');
  if (voice.usesBullets) parts.push('prefer bullet lists for constraints and steps');
  if (voice.usesNumbered) parts.push('prefer numbered steps when the task is procedural');
  if (voice.usesEmojis) parts.push('emoji usage is acceptable but keep it sparse');
  if (voice.density === 'short') parts.push('keep sentences short and crisp');
  if (voice.density === 'dense') parts.push('allow longer, information-dense sentences');
  if (voice.usesFirstPerson && voice.usesSecondPerson) parts.push('keep the same pronoun perspective (I/you) as the user');
  return parts.length ? `Personal Style: Mirror the user’s writing habits: ${parts.join('; ')}.` : '';
}

function buildLanguageInstruction(languageSetting, text) {
  const languageCode = normalizeOutputLanguage(languageSetting);
  const mix = detectScriptMix(text);
  const mixedLanguageNote = mix.isMixed
    ? '- The input is mixed-language. Preserve the same language for each segment; do NOT translate everything into a single language.'
    : '- If the input is mixed-language, keep proper nouns and embedded phrases as-is when translation harms clarity.';

  if (languageCode === 'auto') {
    return [
      'Language Policy:',
      "- Detect the user's input language and output in the SAME language.",
      '- Do not perform a line-by-line translation. Extract the intent, constraints, and success criteria, then rewrite into a natural prompt in the output language.',
      '- Preserve technical tokens (API names, code, identifiers, URLs, file paths), numbers, and quoted text unchanged unless the user explicitly asks to translate them.',
      mixedLanguageNote,
      '- If the input contains code or pseudo-code, keep it verbatim and only rewrite surrounding instructions.',
      '- If the user provides examples, keep their meaning and formatting; adapt only where necessary for clarity.'
    ].join('\n');
  }

  const languageLabel = outputLanguageLabel(languageCode);
  return [
    'Language Policy:',
    `- Output language: ${languageLabel}.`,
    '- Do not perform a line-by-line translation. Extract the intent, constraints, and success criteria, then rewrite into a natural prompt in the output language.',
    '- Preserve technical tokens (API names, code, identifiers, URLs, file paths), numbers, and quoted text unchanged unless the user explicitly asks to translate them.',
    mixedLanguageNote,
    '- If the input contains code or pseudo-code, keep it verbatim and only rewrite surrounding instructions.',
    '- If the user provides examples, keep their meaning and formatting; adapt only where necessary for clarity.'
  ].join('\n');
}

async function getPromptHistory() {
  const { promptHistory } = await storageGet({ promptHistory: [] });
  return Array.isArray(promptHistory) ? promptHistory : [];
}

async function appendPromptHistory(entry) {
  const history = await getPromptHistory();
  const next = [...history, entry].slice(-20);
  await storageSet({ promptHistory: next });
}

async function handleOptimization(data) {
  const { text, language, style, profileId, apiKey, model, profile: profileInput } = data;
  const profile = profileInput ? normalizeProfile(profileInput) : await resolveActiveProfile(profileId, { apiKey, model });
  if (!profile) throw new Error('Profile is missing');
  const outputLanguage = normalizeOutputLanguage(language);

  const history = await getPromptHistory();
  const voice = summarizeUserVoice([...history.slice(-10).map(h => h?.text).filter(Boolean), text]);
  const voiceInstruction = buildVoiceInstruction(voice);
  const languagePolicy = buildLanguageInstruction(outputLanguage, text);
  const styleConfig = await getStyleConfig(style);
  const styleGuidelines = (styleConfig.outputGuidelines || []).map(g => `- ${g}`).join('\n');

  const systemPrompt = `You are a world-class Prompt Engineer and AI Optimization Specialist.
Your goal is to rewrite the user's raw input into a highly effective, professional, and structurally sound prompt for LLMs (Large Language Models).

### Optimization Objectives:
1. **Clarity**: Eliminate ambiguity. Ensure the intent is unmistakable.
2. **Context**: Add necessary context or constraints if implied but missing.
3. **Structure**: Use markdown (bullet points, headers) where it improves readability.
4. **Role**: Assign a specific persona (e.g., "Act as a senior developer") if appropriate for the task.
5. **Specificity**: Replace vague terms with precise instructions.

### Configuration:
- **Tone/Style**: ${styleConfig.id}.
- **Style Focus**: ${styleConfig.systemFocus}
${styleGuidelines ? `\n- **Style Template Hints**:\n${styleGuidelines}` : ''}

### Constraint:
- Return **ONLY** the optimized prompt text.
- Do **NOT** include any introductory phrases like "Here is the optimized prompt:" or explanations.
- Do **NOT** wrap the output in quotes unless they are part of the prompt itself.

${languagePolicy}
${voiceInstruction ? `\n${voiceInstruction}` : ''}`;

  try {
    const optimized = await callProvider(profile, {
      system: systemPrompt,
      userText: text,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: text }
      ],
      temperature: styleConfig.temperature,
      top_p: styleConfig.top_p
    });
    await appendPromptHistory({
      at: Date.now(),
      text: text.slice(0, 8000),
      language: outputLanguage,
      style
    });
    return String(optimized).trim();

  } catch (error) {
    console.error('Optimization failed:', error);
    throw error;
  }
}
