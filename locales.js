const SUPPORTED_UI_LANGS = ['en', 'zh-Hans', 'zh-Hant', 'es', 'fr', 'ar', 'ru', 'pt', 'de', 'ja'];
const DEFAULT_UI_LANG = 'en';
const RTL_UI_LANGS = new Set(['ar']);

let currentUiLang = DEFAULT_UI_LANG;
let currentDict = {};
const LOCALE_CACHE = {};

function normalizeUiLang(lang) {
  if (!lang) return DEFAULT_UI_LANG;
  if (SUPPORTED_UI_LANGS.includes(lang)) return lang;
  const lower = String(lang).toLowerCase();
  if (lower.startsWith('zh-hant')) return 'zh-Hant';
  if (lower.startsWith('zh-hans') || lower === 'zh') return 'zh-Hans';
  if (lower.startsWith('es')) return 'es';
  if (lower.startsWith('fr')) return 'fr';
  if (lower.startsWith('ar')) return 'ar';
  if (lower.startsWith('ru')) return 'ru';
  if (lower.startsWith('pt')) return 'pt';
  if (lower.startsWith('de')) return 'de';
  if (lower.startsWith('ja')) return 'ja';
  if (lower.startsWith('en')) return 'en';
  return DEFAULT_UI_LANG;
}

function getBrowserUiLang() {
  const lang = navigator.language || navigator.userLanguage || DEFAULT_UI_LANG;
  return normalizeUiLang(lang);
}

function resolveKey(obj, key) {
  const keys = key.split('.');
  let value = obj;
  for (const k of keys) value = value?.[k];
  return value;
}

async function loadLocale(lang) {
  const normalized = normalizeUiLang(lang);
  if (LOCALE_CACHE[normalized]) return LOCALE_CACHE[normalized];

  const url = chrome.runtime.getURL(`i18n/${normalized}.json`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to load locale: ${normalized}`);
  const json = await res.json();
  LOCALE_CACHE[normalized] = json;
  return json;
}

async function setUiLanguage(lang) {
  const normalized = normalizeUiLang(lang);
  const dict = await loadLocale(normalized).catch(async () => {
    const fallbackDict = await loadLocale(DEFAULT_UI_LANG);
    return fallbackDict;
  });
  currentUiLang = normalized;
  currentDict = dict || {};
  return { lang: currentUiLang };
}

async function initI18n() {
  const saved = await new Promise((resolve) => chrome.storage.local.get({ uiLanguage: null }, resolve));
  const initial = normalizeUiLang(saved?.uiLanguage || getBrowserUiLang());
  if (saved?.uiLanguage && saved.uiLanguage !== initial) {
    chrome.storage.local.set({ uiLanguage: initial }, () => {});
  }
  await setUiLanguage(initial);
  return { lang: currentUiLang };
}

const i18nReady = initI18n();
globalThis.i18nReady = i18nReady;
globalThis.setUiLanguage = setUiLanguage;
globalThis.getUiLanguage = getUiLanguage;
globalThis.t = t;
globalThis.formatNumber = formatNumber;
globalThis.formatDateTime = formatDateTime;
globalThis.isRtlUiLang = isRtlUiLang;

function t(key) {
  const value = resolveKey(currentDict, key);
  return value ?? key;
}

function getUiLanguage() {
  return currentUiLang;
}

function getIntlLocale(lang = currentUiLang) {
  return normalizeUiLang(lang);
}

function isRtlUiLang(lang = currentUiLang) {
  return RTL_UI_LANGS.has(getIntlLocale(lang));
}

function formatNumber(value, options) {
  try {
    return new Intl.NumberFormat(getIntlLocale(), options).format(value);
  } catch {
    return String(value ?? '');
  }
}

function formatDateTime(value, options = {}) {
  try {
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    const formatter = new Intl.DateTimeFormat(getIntlLocale(), {
      dateStyle: 'medium',
      timeStyle: 'short',
      ...options
    });
    return formatter.format(date);
  } catch {
    const fallback = value instanceof Date ? value : new Date(value);
    return Number.isNaN(fallback.getTime()) ? '' : fallback.toLocaleString();
  }
}
