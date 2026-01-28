// AI Prompt Optimizer - Content Script

const STATE = {
  originalText: '',
  isOptimizing: false
};

const STORAGE_DEFAULTS = {
  apiKey: '',
  language: 'auto',
  style: 'Formal',
  model: 'deepseek-chat',
  enabled: true,
  providerProfiles: [],
  activeProfileId: null
};

let settings = { ...STORAGE_DEFAULTS };

const OUTPUT_LANGUAGE_CODES = new Set(['auto', 'en', 'zh-Hans', 'zh-Hant', 'es', 'fr', 'ar', 'ru', 'pt', 'de', 'ja']);
const LEGACY_OUTPUT_LANGUAGE_TO_CODE = {
  Auto: 'auto',
  English: 'en',
  Chinese: 'zh-Hans',
  Japanese: 'ja'
};

const PROVIDER_API_URLS = {
  deepseek: 'https://platform.deepseek.com/',
  openai: 'https://platform.openai.com/',
  openrouter: 'https://openrouter.ai/',
  bailian: 'https://dashscope.aliyun.com/',
  zhipu: 'https://open.bigmodel.cn/', // CN
  zhipu_intl: 'https://z.ai/manage-apikey/apikey-list', // International (Z.ai)
  kimi: 'https://platform.moonshot.cn/', // CN
  kimi_intl: 'https://platform.moonshot.ai/', // International
  doubao: 'https://console.volcengine.com/ark/', // Volcengine Ark
  groq: 'https://console.groq.com/keys',
  together: 'https://api.together.xyz/settings/api-keys',
  gemini: 'https://aistudio.google.com/app/apikey',
  anthropic: 'https://console.anthropic.com/'
};

function normalizeOutputLanguage(lang) {
  if (!lang) return STORAGE_DEFAULTS.language;
  if (OUTPUT_LANGUAGE_CODES.has(lang)) return lang;
  const mapped = LEGACY_OUTPUT_LANGUAGE_TO_CODE[String(lang)] || '';
  return OUTPUT_LANGUAGE_CODES.has(mapped) ? mapped : STORAGE_DEFAULTS.language;
}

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

function newId() {
  if (crypto?.randomUUID) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function normalizeProvider(provider) {
  const p = String(provider || '').toLowerCase();
  const allowed = ['deepseek', 'openai', 'openrouter', 'bailian', 'zhipu', 'zhipu_intl', 'kimi', 'kimi_intl', 'doubao', 'groq', 'together', 'gemini', 'anthropic', 'custom'];
  return allowed.includes(p) ? p : 'deepseek';
}

function defaultBaseUrl(provider) {
  switch (normalizeProvider(provider)) {
    case 'openai':
      return 'https://api.openai.com/v1';
    case 'openrouter':
      return 'https://openrouter.ai/api/v1';
    case 'bailian':
      return 'https://dashscope.aliyuncs.com/compatible-mode/v1';
    case 'zhipu':
      return 'https://open.bigmodel.cn/api/paas/v4';
    case 'zhipu_intl':
      return 'https://api.z.ai/api/paas/v4';
    case 'kimi':
      return 'https://api.moonshot.cn/v1';
    case 'kimi_intl':
      return 'https://api.moonshot.ai/v1';
    case 'doubao':
      return 'https://ark.cn-beijing.volces.com/api/v3';
    case 'groq':
      return 'https://api.groq.com/openai/v1';
    case 'together':
      return 'https://api.together.xyz/v1';
    case 'gemini':
      return 'https://generativelanguage.googleapis.com/v1beta';
    case 'anthropic':
      return 'https://api.anthropic.com';
    case 'deepseek':
    default:
      return 'https://api.deepseek.com';
  }
}

function normalizeProfile(raw) {
  const provider = normalizeProvider(raw?.provider);
  return {
    id: String(raw?.id || newId()),
    name: String(raw?.name || provider),
    provider,
    apiKey: String(raw?.apiKey || ''),
    baseUrl: String(raw?.baseUrl || defaultBaseUrl(provider)),
    model: String(raw?.model || ''),
    endpointUrl: String(raw?.endpointUrl || ''),
    headersJson: String(raw?.headersJson || ''),
    bodyJson: String(raw?.bodyJson || ''),
    responsePath: String(raw?.responsePath || '')
  };
}

async function migrateProfilesIfNeeded() {
  const stored = await storageGet({ ...STORAGE_DEFAULTS, language: null });
  settings = { ...settings, ...stored };
  const normalizedLanguage = normalizeOutputLanguage(settings.language);
  if (normalizedLanguage !== settings.language) {
    settings.language = normalizedLanguage;
    await storageSet({ language: settings.language }).catch(() => {});
  }

  const profiles = Array.isArray(settings.providerProfiles) ? settings.providerProfiles.map(normalizeProfile) : [];
  const hasProfiles = profiles.length > 0;
  const hasLegacyKey = Boolean(settings.apiKey);

  if (!hasProfiles && hasLegacyKey) {
    const migrated = normalizeProfile({
      id: newId(),
      name: 'DeepSeek',
      provider: 'deepseek',
      apiKey: settings.apiKey,
      baseUrl: defaultBaseUrl('deepseek'),
      model: settings.model || 'deepseek-chat'
    });
    settings.providerProfiles = [migrated];
    settings.activeProfileId = migrated.id;
    await storageSet({ providerProfiles: settings.providerProfiles, activeProfileId: settings.activeProfileId });
  } else {
    settings.providerProfiles = profiles;
    if (settings.activeProfileId && !profiles.some(p => p.id === settings.activeProfileId)) {
      settings.activeProfileId = profiles[0]?.id || null;
      await storageSet({ activeProfileId: settings.activeProfileId });
    }
  }
}

const settingsReady = migrateProfilesIfNeeded().catch(() => {});
globalThis.settingsReady = settingsReady;

// UI Elements
let floatingBtn = null;
let settingsPanel = null;
let providerHintUpdater = () => {};
let providerMetaUpdater = () => {};

// Icons (Simple SVG strings)
const ICONS = {
  // Four-pointed star with a smaller star
  sparkle: '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><path d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5L12 2Z"/><path d="M19 2L20 5L23 6L20 7L19 10L18 7L15 6L18 5L19 2Z"/></svg>',
  close: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>'
};

// --- DOM Observer ---
// Cleanup "zombie" UI from previous extension reloads immediately
const zombieBtns = document.querySelectorAll('.ai-opt-floating-btn');
const zombiePanels = document.querySelectorAll('.ai-opt-settings-panel');
zombieBtns.forEach(el => el.remove());
zombiePanels.forEach(el => el.remove());

const SITE_SELECTORS = [
  {
    hosts: ['chatgpt.com'],
    selectors: ['#prompt-textarea', 'textarea#prompt-textarea', 'textarea', '[contenteditable="true"][role="textbox"]']
  },
  {
    hosts: ['www.perplexity.ai', 'perplexity.ai'],
    selectors: ['textarea', '[contenteditable="true"][role="textbox"]', '[role="textbox"]', '[contenteditable="true"]']
  },
  {
    hosts: ['gemini.google.com'],
    selectors: ['[contenteditable="true"][role="textbox"]', '[role="textbox"]', 'textarea', '[contenteditable="true"]']
  },
  {
    hosts: ['chat.qwen.ai'],
    selectors: ['textarea', '[contenteditable="true"][role="textbox"]', '[role="textbox"]', '[contenteditable="true"]']
  },
  {
    hosts: ['www.qianwen.com'],
    selectors: ['textarea', '[contenteditable="true"][role="textbox"]', '[role="textbox"]', '[contenteditable="true"]']
  },
  {
    hosts: ['chat.deepseek.com', 'www.deepseek.com', 'deepseek.com'],
    selectors: ['textarea', '[contenteditable="true"][role="textbox"]', '[role="textbox"]', '[contenteditable="true"]']
  }
];

function isVisibleElement(el) {
  if (!el) return false;
  const rect = el.getBoundingClientRect();
  if (rect.width < 120 || rect.height < 24) return false;
  const style = window.getComputedStyle(el);
  if (style.visibility === 'hidden' || style.display === 'none' || style.opacity === '0') return false;
  return true;
}

function isEditableInput(el) {
  if (!el) return false;
  if (el.closest?.('.ai-opt-settings-panel') || el.closest?.('.ai-opt-floating-btn')) return false;
  const tag = el.tagName?.toLowerCase();
  if (tag === 'textarea' || tag === 'input') {
    if (el.disabled) return false;
    if (el.readOnly) return false;
    return true;
  }
  if (el.isContentEditable) return true;
  if (el.getAttribute?.('contenteditable') === 'true') return true;
  return false;
}

function scoreCandidate(el) {
  const rect = el.getBoundingClientRect();
  const area = rect.width * rect.height;
  const bottomBias = rect.bottom > window.innerHeight * 0.55 ? 150000 : 0;
  const nearBottom = Math.max(0, rect.bottom - window.innerHeight * 0.6);
  return area + bottomBias + nearBottom;
}

function selectorsForHost(hostname) {
  const entry = SITE_SELECTORS.find(s => s.hosts.includes(hostname));
  return entry?.selectors || ['textarea', '[contenteditable="true"][role="textbox"]', '[role="textbox"]', '[contenteditable="true"]'];
}

function findBestInputElement() {
  const hostname = location.hostname;
  const selectors = selectorsForHost(hostname);
  const seen = new Set();
  const candidates = [];
  for (const sel of selectors) {
    for (const el of document.querySelectorAll(sel)) {
      if (!el || seen.has(el)) continue;
      seen.add(el);
      if (!isEditableInput(el)) continue;
      if (!isVisibleElement(el)) continue;
      candidates.push(el);
    }
    if (candidates.length) break;
  }
  if (!candidates.length) return null;
  candidates.sort((a, b) => scoreCandidate(b) - scoreCandidate(a));
  return candidates[0] || null;
}

let currentInputEl = null;
let userHasMovedButton = false; // Flag to track if user has manually moved the button

const observer = new MutationObserver((mutations) => {
  const newInput = findBestInputElement();
  
  if (newInput && newInput !== currentInputEl) {
    // Clean up old UI if it exists
    removeUI();
    
    // Update reference
    currentInputEl = newInput;
    
    // Inject new UI
    injectUI(newInput);
  }
  
  if (!newInput && currentInputEl) {
    removeUI();
    currentInputEl = null;
  }
});

observer.observe(document.body, { childList: true, subtree: true });

function removeUI() {
  if (floatingBtn) {
    floatingBtn.remove();
    floatingBtn = null;
  }
  if (settingsPanel) {
    settingsPanel.remove();
    settingsPanel = null;
  }
  providerHintUpdater = () => {};
  providerMetaUpdater = () => {};
}

function applyUiDirection() {
  if (!settingsPanel) return;
  const lang = typeof getUiLanguage === 'function' ? getUiLanguage() : 'en';
  const rtl = typeof isRtlUiLang === 'function' ? isRtlUiLang(lang) : false;
  settingsPanel.setAttribute('dir', rtl ? 'rtl' : 'ltr');
  settingsPanel.setAttribute('lang', lang);
  settingsPanel.dataset.dir = rtl ? 'rtl' : 'ltr';
}

function applyI18nToUI() {
  if (!settingsPanel || !floatingBtn) return;

  const titleEl = settingsPanel.querySelector('#ai-opt-title');
  if (titleEl) titleEl.textContent = t('title');

  floatingBtn.setAttribute('data-tooltip', t('tooltip'));

  const labelUiLang = settingsPanel.querySelector('#ai-opt-label-ui-language');
  if (labelUiLang) labelUiLang.textContent = t('uiLanguageLabel');

  const labelProvider = settingsPanel.querySelector('#ai-opt-label-provider');
  if (labelProvider) labelProvider.textContent = t('providerLabel');

  const providerHintPrefix = settingsPanel.querySelector('#ai-opt-provider-hint-prefix');
  if (providerHintPrefix) providerHintPrefix.textContent = t('providerHintPrefix');
  const providerHintLink = settingsPanel.querySelector('#ai-opt-provider-hint-link');
  if (providerHintLink) providerHintLink.textContent = t('providerHintLinkText');

  const labelApiKey = settingsPanel.querySelector('#ai-opt-label-api-key');
  if (labelApiKey) labelApiKey.textContent = t('apiKeyLabel');

  const labelBaseUrl = settingsPanel.querySelector('#ai-opt-label-base-url');
  if (labelBaseUrl) labelBaseUrl.textContent = t('baseUrlLabel');

  const labelModel = settingsPanel.querySelector('#ai-opt-label-model');
  if (labelModel) labelModel.textContent = t('modelLabel');

  const refreshModelsBtn = settingsPanel.querySelector('#ai-opt-refresh-models');
  if (refreshModelsBtn) refreshModelsBtn.textContent = t('refreshModelsBtn');
  const refreshModelsHint = settingsPanel.querySelector('#ai-opt-refresh-models-hint');
  if (refreshModelsHint) refreshModelsHint.textContent = t('refreshModelsHint');

  const profileSaveBtn = settingsPanel.querySelector('#ai-opt-profile-save');
  if (profileSaveBtn) profileSaveBtn.textContent = t('profileSaveBtn');

  const labelEndpointUrl = settingsPanel.querySelector('#ai-opt-label-endpoint-url');
  if (labelEndpointUrl) labelEndpointUrl.textContent = t('endpointUrlLabel');
  const labelHeadersJson = settingsPanel.querySelector('#ai-opt-label-headers-json');
  if (labelHeadersJson) labelHeadersJson.textContent = t('headersJsonLabel');
  const labelBodyJson = settingsPanel.querySelector('#ai-opt-label-body-json');
  if (labelBodyJson) labelBodyJson.textContent = t('bodyJsonLabel');
  const labelResponsePath = settingsPanel.querySelector('#ai-opt-label-response-path');
  if (labelResponsePath) labelResponsePath.textContent = t('responsePathLabel');

  const labelTargetLang = settingsPanel.querySelector('#ai-opt-label-language');
  if (labelTargetLang) labelTargetLang.textContent = t('targetLangLabel');

  const labelStyle = settingsPanel.querySelector('#ai-opt-label-style');
  if (labelStyle) labelStyle.textContent = t('styleLabel');

  const optimizeBtn = settingsPanel.querySelector('#ai-opt-confirm');
  if (optimizeBtn) optimizeBtn.textContent = t('optimizeBtn');

  const modelCustomInput = settingsPanel.querySelector('#ai-opt-model-custom');
  if (modelCustomInput) modelCustomInput.setAttribute('placeholder', t('customModelPlaceholder'));

  const uiLangSelect = settingsPanel.querySelector('#ai-opt-ui-language');
  if (uiLangSelect) {
    for (const opt of uiLangSelect.options) {
      opt.textContent = t(`options.uiLang.${opt.value}`);
    }
  }

  const providerSelect = settingsPanel.querySelector('#ai-opt-provider');
  if (providerSelect) {
    for (const opt of providerSelect.options) {
      opt.textContent = t(`options.provider.${opt.value}`);
    }
  }

  const langSelect = settingsPanel.querySelector('#ai-opt-language');
  if (langSelect) {
    for (const opt of langSelect.options) {
      opt.textContent = t(`options.lang.${opt.value}`);
    }
  }

  const styleSelect = settingsPanel.querySelector('#ai-opt-style');
  if (styleSelect) {
    for (const opt of styleSelect.options) {
      opt.textContent = t(`options.style.${opt.value}`);
    }
  }

  applyUiDirection();
  providerHintUpdater();
  providerMetaUpdater();
}

async function injectUI(textarea) {
  if (globalThis.i18nReady) {
    await globalThis.i18nReady.catch(() => {});
  }
  if (globalThis.settingsReady) {
    await globalThis.settingsReady.catch(() => {});
  }

  // Create Floating Button
  floatingBtn = document.createElement('button');
  floatingBtn.type = 'button';
  floatingBtn.className = 'ai-opt-floating-btn';
  floatingBtn.innerHTML = ICONS.sparkle;
  
  // Create Settings Panel
  settingsPanel = document.createElement('div');
  settingsPanel.className = 'ai-opt-settings-panel';
  settingsPanel.innerHTML = `
    <div class="ai-opt-settings-header">
      <h3 id="ai-opt-title"></h3>
      <button class="ai-opt-close-btn">${ICONS.close}</button>
    </div>
    
    <div class="ai-opt-form-group">
      <label id="ai-opt-label-ui-language"></label>
      <select id="ai-opt-ui-language">
        <option value="en"></option>
        <option value="zh-Hans"></option>
        <option value="zh-Hant"></option>
        <option value="es"></option>
        <option value="fr"></option>
        <option value="ar"></option>
        <option value="ru"></option>
        <option value="pt"></option>
        <option value="de"></option>
        <option value="ja"></option>
      </select>
    </div>

    <div class="ai-opt-form-group">
      <label id="ai-opt-label-provider"></label>
      <select id="ai-opt-provider">
        <option value="deepseek"></option>
        <option value="openai"></option>
        <option value="openrouter"></option>
        <option value="bailian"></option>
        <option value="zhipu"></option>
        <option value="zhipu_intl"></option>
        <option value="kimi"></option>
        <option value="kimi_intl"></option>
        <option value="doubao"></option>
        <option value="groq"></option>
        <option value="together"></option>
        <option value="gemini"></option>
        <option value="anthropic"></option>
        <option value="custom"></option>
      </select>
    </div>

    <div class="ai-opt-provider-hint" id="ai-opt-provider-hint" role="note">
      <span id="ai-opt-provider-hint-prefix"></span>
      <a id="ai-opt-provider-hint-link" target="_blank" rel="noopener noreferrer"></a>
    </div>

    <div class="ai-opt-form-group">
      <label id="ai-opt-label-api-key"></label>
      <input type="password" id="ai-opt-api-key" placeholder="sk-...">
    </div>

    <div class="ai-opt-form-group" id="ai-opt-base-url-group">
      <label id="ai-opt-label-base-url"></label>
      <input type="text" id="ai-opt-base-url" placeholder="https://...">
    </div>

    <div class="ai-opt-form-group" id="ai-opt-model-group">
      <label id="ai-opt-label-model"></label>
      <select id="ai-opt-model"></select>
      <button class="ai-opt-btn ai-opt-btn-secondary" id="ai-opt-refresh-models" type="button"></button>
      <span class="ai-opt-refresh-hint" id="ai-opt-refresh-models-hint"></span>
      <input type="text" id="ai-opt-model-custom" placeholder="${t('customModelPlaceholder')}" style="display:none;">
    </div>

    <div id="ai-opt-custom-config" style="display:none;">
      <div class="ai-opt-form-group">
        <label id="ai-opt-label-endpoint-url"></label>
        <input type="text" id="ai-opt-endpoint-url" placeholder="https://...">
      </div>
      <div class="ai-opt-form-group">
        <label id="ai-opt-label-headers-json"></label>
        <textarea id="ai-opt-headers-json" rows="3" placeholder='{"Authorization":"Bearer {{apiKey}}"}'></textarea>
      </div>
      <div class="ai-opt-form-group">
        <label id="ai-opt-label-body-json"></label>
        <textarea id="ai-opt-body-json" rows="4" placeholder='{"model":"{{model}}","messages":"{{messages}}","temperature":"{{temperature}}","top_p":"{{top_p}}"}'></textarea>
      </div>
      <div class="ai-opt-form-group">
        <label id="ai-opt-label-response-path"></label>
      <input type="text" id="ai-opt-response-path" placeholder="choices.0.message.content">
      </div>
    </div>

    <div class="ai-opt-actions ai-opt-actions-compact">
      <button class="ai-opt-btn ai-opt-btn-secondary" id="ai-opt-profile-save" type="button"></button>
    </div>

    <div class="ai-opt-meta" id="ai-opt-meta" role="status" aria-live="polite"></div>

    <div class="ai-opt-form-group">
      <label id="ai-opt-label-language"></label>
      <select id="ai-opt-language">
        <option value="auto"></option>
        <option value="en"></option>
        <option value="zh-Hans"></option>
        <option value="zh-Hant"></option>
        <option value="es"></option>
        <option value="fr"></option>
        <option value="ar"></option>
        <option value="ru"></option>
        <option value="pt"></option>
        <option value="de"></option>
        <option value="ja"></option>
      </select>
    </div>

    <div class="ai-opt-form-group">
      <label id="ai-opt-label-style"></label>
      <select id="ai-opt-style">
        <option value="Formal"></option>
        <option value="Casual"></option>
        <option value="Concise"></option>
        <option value="Technical"></option>
        <option value="Creative"></option>
        <option value="Research"></option>
        <option value="Coding"></option>
      </select>
    </div>

    <div class="ai-opt-actions">
      <button class="ai-opt-btn ai-opt-btn-primary" id="ai-opt-confirm"></button>
    </div>

    <div class="ai-opt-status" id="ai-opt-status"></div>
  `;

  // Append to body (to avoid container clipping)
  document.body.appendChild(floatingBtn);
  document.body.appendChild(settingsPanel);

  // Position logic (Attach to input element)
  const updatePosition = () => {
    // If user has moved the button, stop auto-positioning
    if (userHasMovedButton) return;

    let rect = textarea?.getBoundingClientRect?.();
    if (!rect || rect.width < 10 || rect.height < 10) {
      rect = textarea?.parentElement?.getBoundingClientRect?.();
    }
    if (!rect) return;
    floatingBtn.style.top = `${rect.bottom - 40 + window.scrollY}px`; // Adjust as needed
    floatingBtn.style.left = `${rect.right - 40 + window.scrollX}px`;
    
    // Panel follows button
    // settingsPanel.style.top ... (handled by fixed position in CSS for simplicity)
  };
  
  // Initial position and listener
  updatePosition();
  window.addEventListener('resize', updatePosition);
  const resizeObserver = new ResizeObserver(updatePosition);
  resizeObserver.observe(textarea);

  // Drag Logic
  let isDragging = false;
  let hasMoved = false; // To distinguish click vs drag
  let startX, startY, initialLeft, initialTop;

  floatingBtn.addEventListener('mousedown', (e) => {
    isDragging = true;
    hasMoved = false;
    startX = e.clientX;
    startY = e.clientY;
    
    // Get current computed position
    const rect = floatingBtn.getBoundingClientRect();
    // We need to set it to absolute coordinates relative to document
    initialLeft = rect.left + window.scrollX;
    initialTop = rect.top + window.scrollY;
    
    // Prevent text selection during drag
    e.preventDefault();
  });

  document.addEventListener('mousemove', (e) => {
    if (!isDragging) return;

    const dx = e.clientX - startX;
    const dy = e.clientY - startY;

    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      hasMoved = true;
    }

    floatingBtn.style.left = `${initialLeft + dx}px`;
    floatingBtn.style.top = `${initialTop + dy}px`;
    
    // Mark as manually moved to disable auto-positioning
    userHasMovedButton = true;
  });

  document.addEventListener('mouseup', () => {
    isDragging = false;
  });

  // Event Listeners
  setupEventListeners(textarea, () => hasMoved);
  const uiLangSelect = settingsPanel.querySelector('#ai-opt-ui-language');
  if (uiLangSelect && typeof getUiLanguage === 'function') {
    uiLangSelect.value = getUiLanguage();
  }
  applyI18nToUI();
}

function setupEventListeners(textarea, getHasMoved) {
  const closeBtn = settingsPanel.querySelector('.ai-opt-close-btn');
  const confirmBtn = settingsPanel.querySelector('#ai-opt-confirm');
  const uiLangSelect = settingsPanel.querySelector('#ai-opt-ui-language');
  const providerSelect = settingsPanel.querySelector('#ai-opt-provider');
  const providerHintEl = settingsPanel.querySelector('#ai-opt-provider-hint');
  const providerHintLinkEl = settingsPanel.querySelector('#ai-opt-provider-hint-link');
  const profileSaveBtn = settingsPanel.querySelector('#ai-opt-profile-save');

  const apiKeyInput = settingsPanel.querySelector('#ai-opt-api-key');
  const baseUrlInput = settingsPanel.querySelector('#ai-opt-base-url');
  const modelSelect = settingsPanel.querySelector('#ai-opt-model');
  const refreshModelsBtn = settingsPanel.querySelector('#ai-opt-refresh-models');
  const modelCustomInput = settingsPanel.querySelector('#ai-opt-model-custom');

  const customConfig = settingsPanel.querySelector('#ai-opt-custom-config');
  const endpointUrlInput = settingsPanel.querySelector('#ai-opt-endpoint-url');
  const headersJsonInput = settingsPanel.querySelector('#ai-opt-headers-json');
  const bodyJsonInput = settingsPanel.querySelector('#ai-opt-body-json');
  const responsePathInput = settingsPanel.querySelector('#ai-opt-response-path');

  const langSelect = settingsPanel.querySelector('#ai-opt-language');
  const styleSelect = settingsPanel.querySelector('#ai-opt-style');
  const metaEl = settingsPanel.querySelector('#ai-opt-meta');

  // Load UI values
  settings.language = normalizeOutputLanguage(settings.language);
  langSelect.value = settings.language;
  if (!langSelect.value) {
    settings.language = STORAGE_DEFAULTS.language;
    langSelect.value = settings.language;
  }
  styleSelect.value = settings.style;
  if (uiLangSelect && typeof getUiLanguage === 'function') uiLangSelect.value = getUiLanguage();

  let providerConfigs = {};

  function getProviderApiUrl(provider) {
    const normalized = normalizeProvider(provider);
    return PROVIDER_API_URLS[normalized] || '';
  }

  function updateProviderHint(provider = providerSelect?.value) {
    if (!providerHintEl || !providerHintLinkEl) return;
    const normalized = normalizeProvider(provider);
    const url = getProviderApiUrl(normalized);
    const shouldShow = Boolean(url) && normalized !== 'custom';
    providerHintEl.hidden = !shouldShow;
    if (!shouldShow) return;
    providerHintLinkEl.href = url;
    providerHintLinkEl.textContent = t('providerHintLinkText');
    providerHintLinkEl.setAttribute('aria-label', t('providerHintLinkText'));
  }

  function updateLocalOnlyNote() {
    if (!metaEl) return;
    metaEl.textContent = t('localOnlyNote');
    metaEl.hidden = false;
  }

  providerHintUpdater = () => updateProviderHint(providerSelect?.value);
  providerMetaUpdater = () => updateLocalOnlyNote();

  // Toggle Panel
  floatingBtn.addEventListener('click', (e) => {
    // If it was a drag, do not toggle
    if (getHasMoved && getHasMoved()) return;

    e.stopPropagation();
    settingsPanel.classList.toggle('visible');
  });

  closeBtn.addEventListener('click', () => {
    settingsPanel.classList.remove('visible');
  });

  function callBg(type, data) {
    return new Promise((resolve, reject) => {
      chrome.runtime.sendMessage({ type, data }, (response) => {
        if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
        else if (response?.success) resolve(response.data);
        else reject(new Error(response?.error || 'Unknown error'));
      });
    });
  }

  function setModelSelectOptions(models, selectedModel) {
    if (!modelSelect) return;
    const items = Array.isArray(models) ? models.filter(Boolean) : [];
    const uniq = Array.from(new Set(items));
    const selected = selectedModel || '';

    modelSelect.innerHTML = '';

    const customOpt = document.createElement('option');
    customOpt.value = '__custom__';
    customOpt.textContent = '__custom__';
    modelSelect.appendChild(customOpt);

    for (const m of uniq) {
      const opt = document.createElement('option');
      opt.value = m;
      opt.textContent = m;
      modelSelect.appendChild(opt);
    }

    if (uniq.includes(selected)) modelSelect.value = selected;
    else modelSelect.value = '__custom__';

    if (modelCustomInput) {
      modelCustomInput.style.display = modelSelect.value === '__custom__' ? 'block' : 'none';
      if (selected && modelSelect.value === '__custom__') modelCustomInput.value = selected;
    }
  }

  function updateCustomVisibility(provider) {
    const isCustom = normalizeProvider(provider) === 'custom';
    if (customConfig) customConfig.style.display = isCustom ? 'block' : 'none';
  }

  function fallbackModels(provider) {
    switch (normalizeProvider(provider)) {
      case 'deepseek':
        return ['deepseek-chat', 'deepseek-reasoner'];
      case 'openai':
        return ['gpt-4o-mini', 'gpt-4o', 'o1-mini', 'o1'];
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

  function defaultModel(provider) {
    const models = fallbackModels(provider);
    return models[0] || '';
  }

  function applyConfigToForm(config) {
    const provider = normalizeProvider(config?.provider || providerSelect?.value || 'deepseek');
    if (providerSelect) providerSelect.value = provider;
    updateCustomVisibility(provider);

    if (apiKeyInput) apiKeyInput.value = config?.apiKey || '';
    if (baseUrlInput) baseUrlInput.value = config?.baseUrl || defaultBaseUrl(provider);

    setModelSelectOptions(fallbackModels(provider), config?.model || defaultModel(provider));

    if (endpointUrlInput) endpointUrlInput.value = config?.endpointUrl || '';
    if (headersJsonInput) headersJsonInput.value = config?.headersJson || '';
    if (bodyJsonInput) bodyJsonInput.value = config?.bodyJson || '';
    if (responsePathInput) responsePathInput.value = config?.responsePath || '';
    updateProviderHint(provider);
    updateLocalOnlyNote();
  }

  function readConfigFromForm() {
    const provider = normalizeProvider(providerSelect?.value);
    const model = modelSelect?.value === '__custom__' ? (modelCustomInput?.value || '') : (modelSelect?.value || '');
    return {
      provider,
      apiKey: apiKeyInput?.value || '',
      baseUrl: baseUrlInput?.value || defaultBaseUrl(provider),
      model: model || defaultModel(provider),
      endpointUrl: endpointUrlInput?.value || '',
      headersJson: headersJsonInput?.value || '',
      bodyJson: bodyJsonInput?.value || '',
      responsePath: responsePathInput?.value || ''
    };
  }

  async function saveConfigToStorage() {
    const config = readConfigFromForm();
    providerConfigs[config.provider] = config;

    settings.apiKey = config.apiKey;
    settings.model = config.model;
    await storageSet({
      activeProvider: config.provider,
      providerConfigs,
      apiKey: settings.apiKey,
      model: settings.model
    }).catch(() => {});
    updateProviderHint(config.provider);
    updateLocalOnlyNote();
  }

  if (uiLangSelect) {
    uiLangSelect.addEventListener('change', async () => {
      const lang = uiLangSelect.value;
      try {
        await storageSet({ uiLanguage: lang });
      } catch (e) {
        console.warn('Failed to save uiLanguage:', e);
      }
      if (typeof setUiLanguage === 'function') {
        await setUiLanguage(lang).catch(() => {});
      }
      applyI18nToUI();
    });
  }

  langSelect.addEventListener('change', async () => {
    settings.language = normalizeOutputLanguage(langSelect.value);
    langSelect.value = settings.language;
    await storageSet({ language: settings.language }).catch(() => {});
  });
  styleSelect.addEventListener('change', async () => {
    settings.style = styleSelect.value;
    await storageSet({ style: settings.style }).catch(() => {});
  });

  if (providerSelect) {
    providerSelect.addEventListener('change', async () => {
      const provider = normalizeProvider(providerSelect.value);
      await storageSet({ activeProvider: provider }).catch(() => {});
      const config = providerConfigs?.[provider] || { provider, baseUrl: defaultBaseUrl(provider), model: defaultModel(provider) };
      applyConfigToForm(config);
      applyI18nToUI();
    });
  }

  if (modelSelect) {
    modelSelect.addEventListener('change', () => {
      if (modelCustomInput) modelCustomInput.style.display = modelSelect.value === '__custom__' ? 'block' : 'none';
    });
  }

  if (refreshModelsBtn) {
    refreshModelsBtn.addEventListener('click', async () => {
      const provider = normalizeProvider(providerSelect?.value);
      const apiKey = apiKeyInput?.value || '';
      const baseUrl = baseUrlInput?.value || defaultBaseUrl(provider);
      try {
        const models = await callBg('FETCH_MODELS', { provider, apiKey, baseUrl });
        const current = readConfigFromForm().model;
        setModelSelectOptions(models, current);
      } catch {
        showStatus(t('errorModelsFetch'), 'error');
      }
    });
  }

  if (profileSaveBtn) {
    profileSaveBtn.addEventListener('click', async () => {
      try {
        await saveConfigToStorage();
        showStatus(t('statusSuccess'), 'success');
      } catch (e) {
        showStatus(`Error: ${e.message}`, 'error');
      }
    });
  }
  (async () => {
    const stored = await storageGet({ providerConfigs: {}, activeProvider: 'deepseek' });
    providerConfigs = stored.providerConfigs && typeof stored.providerConfigs === 'object' ? stored.providerConfigs : {};
    const activeProvider = normalizeProvider(stored.activeProvider || providerSelect?.value || 'deepseek');
    const initial = providerConfigs?.[activeProvider] || { provider: activeProvider, baseUrl: defaultBaseUrl(activeProvider), model: defaultModel(activeProvider) };
    applyConfigToForm(initial);
    applyI18nToUI();
  })().catch(() => {});

  // Optimize Action
  confirmBtn.addEventListener('click', async () => {
    if (!chrome.runtime?.id) {
      showStatus('Extension invalidated. Refresh page.', 'error');
      return;
    }

    const active = readConfigFromForm();
    if (!active.apiKey && active.provider !== 'custom') {
      showStatus(t('errorApiKey'), 'error');
      return;
    }

    const currentText = getText(textarea);
    if (!currentText.trim()) {
      showStatus(t('errorEmpty'), 'error');
      return;
    }

    STATE.originalText = currentText;
    showStatus(t('statusLoading'), 'loading');
    
    try {
      const optimizedText = await requestOptimization(currentText, active);
      setText(textarea, optimizedText);
      showStatus(`${t('statusSuccess')} <span class="ai-opt-undo-btn">${t('statusUndo')}</span>`, 'success');
      
      // Bind Undo
      const undoBtn = settingsPanel.querySelector('.ai-opt-undo-btn');
      if (undoBtn) {
        undoBtn.addEventListener('click', () => {
          setText(textarea, STATE.originalText);
          showStatus(t('statusRestored'), 'success');
        });
      }
    } catch (err) {
      showStatus(`Error: ${err.message}`, 'error');
    }
  });
}

function showStatus(msg, type) {
  const statusEl = document.getElementById('ai-opt-status');
  statusEl.innerHTML = msg;
  statusEl.style.color = type === 'error' ? 'red' : (type === 'success' ? '#10a37f' : '#666');
}

function getText(element) {
  if (!element) return '';
  const tag = element.tagName?.toLowerCase();
  if (tag === 'textarea' || tag === 'input') return String(element.value || '');
  if (element.isContentEditable) return String(element.textContent || '');
  return String(element.innerText || element.textContent || '');
}

function setNativeValue(element, value) {
  const tag = element?.tagName?.toLowerCase();
  const proto =
    tag === 'textarea'
      ? globalThis.HTMLTextAreaElement?.prototype
      : tag === 'input'
        ? globalThis.HTMLInputElement?.prototype
        : null;
  const desc = proto ? Object.getOwnPropertyDescriptor(proto, 'value') : null;
  if (desc?.set) desc.set.call(element, value);
  else element.value = value;
}

function dispatchInputLikeEvents(element, value) {
  const next = String(value ?? '');
  try {
    const before = new InputEvent('beforeinput', { bubbles: true, cancelable: true, data: next, inputType: 'insertFromPaste' });
    element.dispatchEvent(before);
  } catch {}
  try {
    const input = new InputEvent('input', { bubbles: true, cancelable: true, data: next, inputType: 'insertFromPaste' });
    element.dispatchEvent(input);
  } catch {
    element.dispatchEvent(new Event('input', { bubbles: true }));
  }
  element.dispatchEvent(new Event('change', { bubbles: true }));
}

function selectAllContent(element) {
  try {
    if (element.isContentEditable || element.getAttribute?.('contenteditable') === 'true') {
      const sel = window.getSelection();
      if (!sel) return;
      const range = document.createRange();
      range.selectNodeContents(element);
      sel.removeAllRanges();
      sel.addRange(range);
      return;
    }
    if (typeof element.selectionStart === 'number' && typeof element.selectionEnd === 'number') {
      element.selectionStart = 0;
      element.selectionEnd = String(element.value || '').length;
    }
  } catch {}
}

function tryPasteEvent(element, text) {
  try {
    const dt = new DataTransfer();
    dt.setData('text/plain', text);
    const ev = new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true });
    element.dispatchEvent(ev);
    return true;
  } catch {
    return false;
  }
}

function tryExecCommandInsertText(text) {
  try {
    return document.execCommand('insertText', false, text);
  } catch {
    return false;
  }
}

function setText(element, text) {
  if (!element) return;
  const tag = element.tagName?.toLowerCase();
  const next = String(text ?? '');
  try {
    element.focus?.();
  } catch {}

  if (tag === 'textarea' || tag === 'input') {
    setNativeValue(element, next);
    dispatchInputLikeEvents(element, next);
    if (getText(element) === next) return;
    tryPasteEvent(element, next);
    dispatchInputLikeEvents(element, next);
    if (getText(element) === next) return;
    setNativeValue(element, next);
    dispatchInputLikeEvents(element, next);
    return;
  }

  if (element.isContentEditable || element.getAttribute?.('contenteditable') === 'true') {
    selectAllContent(element);
    if (tryPasteEvent(element, next) && getText(element) === next) {
      dispatchInputLikeEvents(element, next);
      return;
    }
    selectAllContent(element);
    if (tryExecCommandInsertText(next) && getText(element) === next) {
      dispatchInputLikeEvents(element, next);
      return;
    }
    element.textContent = next;
    dispatchInputLikeEvents(element, next);
    return;
  }

  element.textContent = next;
  dispatchInputLikeEvents(element, next);
}

function requestOptimization(text, profile) {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage({
      type: 'OPTIMIZE_PROMPT',
      data: {
        text,
        profile,
        language: settings.language,
        style: settings.style
      }
    }, (response) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
      } else if (response.success) {
        resolve(response.data);
      } else {
        reject(new Error(response.error));
      }
    });
  });
}
