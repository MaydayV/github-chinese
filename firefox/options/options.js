'use strict';

const DEFAULTS = {
  enable_readme_translation: false,
  enable_issue_pr_translation: false,
  enable_collaboration_helper: false,
  enable_repo_tldr: false,
  readme_enable_token_record: false,
  readme_enable_repo_cache: false,
  readme_enable_progressive: false,
  readme_enable_debug: false,
  readme_provider: 'index_translate',
  readme_deepl_api_url: 'https://api-free.deepl.com/v2/translate',
  readme_deepl_api_key: '',
  readme_google_api_url: 'https://translation.googleapis.com/language/translate/v2',
  readme_google_api_key: '',
  readme_azure_api_url: 'https://api.cognitive.microsofttranslator.com/translate',
  readme_azure_api_key: '',
  readme_azure_region: '',
  readme_openai_api_url: 'https://api.deepseek.com',
  readme_openai_api_key: '',
  readme_openai_model: 'deepseek-flash',
  readme_qwen_mt_api_url: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
  readme_qwen_mt_api_key: '',
  readme_qwen_mt_model: 'qwen-mt-turbo',
  readme_index_translate_api_url: 'http://127.0.0.1:8080/v1',
  readme_index_translate_api_key: '',
  readme_index_translate_model: 'Index-Translate-35B-A3B',
};

const LATEST_BRIDGE_VERSION = '1.1.0';
const LATEST_BRIDGE_DATE = '2026-12-16';

const LOCAL_STORAGE_KEYS = {
  TRANSLATION_RECORDS: 'ghcn_readme_translation_records',
  REPO_CACHE: 'ghcn_readme_repo_cache',
  DEBUG_LOGS: 'ghcn_readme_translation_debug_logs',
};

const ADVANCED_SWITCH_KEYS = [
  'readme_enable_token_record',
  'readme_enable_repo_cache',
  'readme_enable_progressive',
  'readme_enable_debug',
];

const RECORD_STATUS_META = {
  success: { label: '翻译成功', className: 'is-success' },
  cache_hit: { label: '缓存命中', className: 'is-cache' },
  failed: { label: '翻译失败', className: 'is-failed' },
  partial: { label: '部分完成', className: 'is-partial' },
};

const RECORDS_STATE = {
  records: [],
  cacheEntries: [],
  debugLogs: [],
  page: 1,
  pageSize: 8,
};

const AI_CHAT_PROVIDERS = ['index_translate', 'openai', 'openai_compatible', 'deepseek', 'qwen', 'minimax', 'kimi', 'zhipu', 'volcengine'];

const AI_PROVIDER_DEFAULTS = {
  openai: { apiUrl: 'https://api.openai.com/v1', model: 'gpt-4.1-mini' },
  deepseek: { apiUrl: 'https://api.deepseek.com', model: 'deepseek-flash' },
  qwen: { apiUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1', model: 'qwen-flash' },
  minimax: { apiUrl: 'https://api.minimaxi.com/v1', model: 'MiniMax-M2.7-highspeed' },
  kimi: { apiUrl: 'https://api.moonshot.ai/v1', model: 'kimi-k2.6' },
  zhipu: { apiUrl: 'https://open.bigmodel.cn/api/paas/v4', model: 'glm-4.7-flash' },
  volcengine: { apiUrl: 'https://ark.cn-beijing.volces.com/api/v3', model: 'doubao-seed-1-6-flash-250615' },
};

let LAST_SAVED_VALUES = { ...DEFAULTS };
const FIXED_TARGET_LANG = 'zh-CN';

function byId(id) {
  return document.getElementById(id);
}

function getStatusEl() {
  return byId('status');
}

function updateStatusElement(el, message, type = '') {
  if (!el) return;

  el.textContent = message || '';
  el.classList.toggle('is-success', type === 'success');
  el.classList.toggle('is-error', type === 'error');
}

function setStatus(message, type = '') {
  updateStatusElement(getStatusEl(), message, type);
}

function setTestStatus(message, type = '') {
  updateStatusElement(byId('testStatus'), message, type);
}

function collectValues() {
  return Object.keys(DEFAULTS).reduce((result, key) => {
    const el = byId(key);
    if (!el) return result;

    if (el.type === 'checkbox') {
      result[key] = el.checked;
      return result;
    }

    const raw = (el.value || '').trim();
    result[key] = key.endsWith('_api_url') ? normalizeUrl(raw) : raw;
    return result;
  }, {});
}

const API_CONFIG_KEYS = [
  'readme_provider',
  'readme_deepl_api_url',
  'readme_deepl_api_key',
  'readme_google_api_url',
  'readme_google_api_key',
  'readme_azure_api_url',
  'readme_azure_api_key',
  'readme_azure_region',
  'readme_openai_api_url',
  'readme_openai_api_key',
  'readme_openai_model',
  'readme_qwen_mt_api_url',
  'readme_qwen_mt_api_key',
  'readme_qwen_mt_model',
  'readme_index_translate_api_url',
  'readme_index_translate_api_key',
  'readme_index_translate_model',
];

function hasUnsavedApiChanges(values, savedValues = LAST_SAVED_VALUES) {
  if (!values || !savedValues) return false;
  return API_CONFIG_KEYS.some((key) => {
    const nextVal = key.endsWith('_api_url')
      ? normalizeUrl(values[key])
      : String(values[key] || '').trim();
    const savedVal = key.endsWith('_api_url')
      ? normalizeUrl(savedValues[key])
      : String(savedValues[key] || '').trim();
    return nextVal !== savedVal;
  });
}

function updateAdvancedSwitchUi(mainEnabled) {
  ADVANCED_SWITCH_KEYS.forEach((key) => {
    const input = byId(key);
    if (!input) return;
    const row = input.closest('.switch-row');
    input.disabled = !mainEnabled;
    row?.classList.toggle('is-disabled', !mainEnabled);

    if (!mainEnabled) {
      input.checked = false;
    }
  });
}

function isAnyAiTranslationEnabled(values) {
  return Boolean(
    values.enable_readme_translation
    || values.enable_issue_pr_translation
    || values.enable_collaboration_helper
    || values.enable_repo_tldr
  );
}

function applyValues(values) {
  Object.keys(DEFAULTS).forEach((key) => {
    const el = byId(key);
    if (!el) return;

    const value = values[key];
    if (el.type === 'checkbox') {
      el.checked = Boolean(value);
      return;
    }

    el.value = typeof value === 'string' ? value : '';
  });

  refreshProviderPanel(values.readme_provider || DEFAULTS.readme_provider);
  updateAdvancedSwitchUi(isAnyAiTranslationEnabled(values));
}

function refreshProviderPanel(provider) {
  const normalizedProvider = (provider !== 'index_translate' && AI_CHAT_PROVIDERS.includes(provider))
    ? 'ai_chat'
    : provider;
  document.querySelectorAll('.provider').forEach((panel) => {
    panel.classList.toggle('is-active', panel.dataset.provider === normalizedProvider);
  });
}


function getAiProviderDefaults(provider) {
  return AI_PROVIDER_DEFAULTS[provider] ? { ...AI_PROVIDER_DEFAULTS[provider] } : null;
}

function getQwenMtDefaults() {
  return {
    apiUrl: DEFAULTS.readme_qwen_mt_api_url,
    model: DEFAULTS.readme_qwen_mt_model,
  };
}

function getIndexTranslateDefaults() {
  return {
    apiUrl: DEFAULTS.readme_index_translate_api_url,
    model: DEFAULTS.readme_index_translate_model,
  };
}

function getUrlOriginSafe(rawUrl) {
  try {
    const cleaned = normalizeUrl(rawUrl);
    return cleaned ? new URL(cleaned).origin : '';
  } catch {
    return '';
  }
}

function applyProviderDefaultsToValues(values) {
  const provider = (values.readme_provider || '').trim().toLowerCase();
  const nextValues = { ...values };

  if (provider === 'qwen_mt') {
    const defaults = getQwenMtDefaults();
    if (!normalizeUrl(nextValues.readme_qwen_mt_api_url)) {
      nextValues.readme_qwen_mt_api_url = defaults.apiUrl;
    }
    if (!(nextValues.readme_qwen_mt_model || '').trim()) {
      nextValues.readme_qwen_mt_model = defaults.model;
    }
    return nextValues;
  }

  if (provider === 'index_translate') {
    const defaults = getIndexTranslateDefaults();
    if (!normalizeUrl(nextValues.readme_index_translate_api_url)) {
      nextValues.readme_index_translate_api_url = defaults.apiUrl;
    }
    if (!(nextValues.readme_index_translate_model || '').trim()) {
      nextValues.readme_index_translate_model = defaults.model;
    }
    return nextValues;
  }

  const defaults = getAiProviderDefaults(provider);
  if (!defaults) return nextValues;

  const prevOrigin = getUrlOriginSafe(nextValues.readme_openai_api_url);
  const nextOrigin = getUrlOriginSafe(defaults.apiUrl);
  if (prevOrigin && nextOrigin && prevOrigin !== nextOrigin) {
    nextValues.readme_openai_api_key = '';
  }

  nextValues.readme_openai_api_url = defaults.apiUrl;
  nextValues.readme_openai_model = defaults.model;
  return nextValues;
}

function getAiProviderLabel(provider) {
  const labels = {
    index_translate: '哔哩哔哩翻译',
    openai: 'OpenAI 官方接口',
    openai_compatible: 'OpenAI 兼容接口',
    deepseek: 'DeepSeek',
    qwen: 'Qwen 对话模型',
    minimax: 'MiniMax',
    kimi: 'Kimi',
    zhipu: '智谱 GLM',
    volcengine: '火山方舟',
  };
  return labels[provider] || 'AI 对话接口';
}

function normalizeUrl(url) {
  return String(url || '').trim().replace(/\s+/g, '');
}

function parseApiUrl(url) {
  try {
    return new URL(url);
  } catch {
    return null;
  }
}

function getProviderDefaultBasePath(hostname) {
  if (hostname === 'api.deepseek.com') return '';
  if (/^dashscope(?:-(?:us|intl|finance))?\.aliyuncs\.com$/i.test(hostname)) return '/compatible-mode/v1';
  if (hostname === 'open.bigmodel.cn') return '/api/paas/v4';
  if (/^ark\.[^.]+\.volces\.com$/i.test(hostname)) return '/api/v3';
  if (
    hostname === 'api.openai.com'
    || hostname === 'api.minimaxi.com'
    || hostname === 'api.minimax.io'
    || hostname === 'api.moonshot.ai'
  ) {
    return '/v1';
  }

  return '/v1';
}

function getProviderHost(url) {
  return parseApiUrl(url)?.hostname.toLowerCase() || '';
}

function isDeepSeekEndpoint(url) {
  return getProviderHost(url) === 'api.deepseek.com';
}

function isQwenEndpoint(url) {
  return /^dashscope(?:-(?:us|intl|finance))?\.aliyuncs\.com$/i.test(getProviderHost(url));
}

function isMiniMaxEndpoint(url) {
  const host = getProviderHost(url);
  return host === 'api.minimaxi.com' || host === 'api.minimax.io';
}

function isKimiEndpoint(url) {
  const host = getProviderHost(url);
  return host === 'api.moonshot.ai' || host === 'api.moonshot.cn';
}

function isZhipuEndpoint(url) {
  return getProviderHost(url) === 'open.bigmodel.cn';
}

function isVolcengineEndpoint(url) {
  return /^ark\.[^.]+\.volces\.com$/i.test(getProviderHost(url));
}

function normalizeOpenAiEndpoint(url) {
  if (!url) return '';

  const parsedUrl = parseApiUrl(url);
  if (!parsedUrl) return url;

  const hostname = parsedUrl.hostname.toLowerCase();
  const path = parsedUrl.pathname.replace(/\/+$/, '');
  const search = parsedUrl.search || '';
  if (/\/chat\/completions$/i.test(path)) {
    return `${parsedUrl.origin}${path}${search}`;
  }

  if (!path) {
    return `${parsedUrl.origin}${getProviderDefaultBasePath(hostname)}/chat/completions${search}`;
  }

  return `${parsedUrl.origin}${path}/chat/completions${search}`;
}

function applyOpenAiCompatibleRequestOptions(payload, config) {
  if (!payload) return payload;

  const provider = String(config?.provider || '').trim().toLowerCase();
  const modelName = String(config?.model || payload?.model || '').trim();
  if (/^(?:o1|o3|o4|gpt-5)(?:[-_.]|$)/i.test(modelName) && Object.hasOwn(payload, 'temperature')) {
    delete payload.temperature;
  }

  // 兼容官方端点、本地桥接及使用原模型名的中转接口。
  const isIndexTranslate = provider === 'index_translate'
    || getProviderHost(config?.url) === 'index-translate.bilibili.com'
    || /(?:^|\/)Index-Translate(?:-|$)/i.test(modelName);
  if (isIndexTranslate) {
    payload.stream = false;
    payload.chat_template_kwargs = { ...payload.chat_template_kwargs, enable_thinking: false };
  } else if (provider === 'deepseek' || provider === 'kimi' || provider === 'volcengine'
    || isDeepSeekEndpoint(config?.url) || isKimiEndpoint(config?.url) || isVolcengineEndpoint(config?.url)) {
    payload.stream = false;
    payload.thinking = { type: 'disabled' };
  } else if (provider === 'qwen' || isQwenEndpoint(config?.url)) {
    payload.stream = false;
    payload.enable_thinking = false;
  } else if (provider === 'minimax' || isMiniMaxEndpoint(config?.url)) {
    payload.stream = false;
    payload.reasoning_split = true;
  } else if (provider === 'zhipu' || isZhipuEndpoint(config?.url)) {
    payload.stream = false;
    payload.thinking = { type: 'disabled' };
    payload.do_sample = false;
  }
  return payload;
}

function mapTargetLangForDeepL() {
  return 'ZH';
}

function mapTargetLangForAzure() {
  return 'zh-Hans';
}

function getProviderConfig(values) {
  const provider = (values.readme_provider || '').trim().toLowerCase();
  const targetLang = FIXED_TARGET_LANG;

  if (!provider) {
    return { ok: false, message: '请先选择翻译服务。' };
  }

  switch (provider) {
    case 'deepl': {
      const url = normalizeUrl(values.readme_deepl_api_url);
      const key = (values.readme_deepl_api_key || '').trim();
      if (!url || !key) {
        return { ok: false, message: 'DeepL 需要 API 地址和 API Key。' };
      }
      return { ok: true, provider, targetLang, url, key };
    }
    case 'google': {
      const url = normalizeUrl(values.readme_google_api_url);
      const key = (values.readme_google_api_key || '').trim();
      if (!url || !key) {
        return { ok: false, message: 'Google 需要 API 地址和 API Key。' };
      }
      return { ok: true, provider, targetLang, url, key };
    }
    case 'azure': {
      const url = normalizeUrl(values.readme_azure_api_url);
      const key = (values.readme_azure_api_key || '').trim();
      const region = (values.readme_azure_region || '').trim();
      if (!url || !key) {
        return { ok: false, message: 'Azure 需要 API 地址和 API Key。' };
      }
      return { ok: true, provider, targetLang, url, key, region };
    }
    case 'qwen_mt': {
      const url = normalizeOpenAiEndpoint(normalizeUrl(values.readme_qwen_mt_api_url));
      const key = (values.readme_qwen_mt_api_key || '').trim();
      const model = (values.readme_qwen_mt_model || '').trim();
      if (!url || !key || !model) {
        return { ok: false, message: 'Qwen-MT 需要 API 地址、API Key 和模型名。' };
      }
      return { ok: true, provider, targetLang, url, key, model };
    }
    case 'index_translate': {
      const url = normalizeOpenAiEndpoint(normalizeUrl(values.readme_index_translate_api_url));
      const key = (values.readme_index_translate_api_key || '').trim();
      const model = (values.readme_index_translate_model || '').trim();
      if (!url || !model) {
        return { ok: false, message: '哔哩哔哩翻译需要 API 地址和模型名（API Key 可留空）。' };
      }
      return { ok: true, provider, targetLang, url, key, model };
    }
    case 'openai':
    case 'openai_compatible':
    case 'deepseek':
    case 'qwen':
    case 'minimax':
    case 'kimi':
    case 'zhipu':
    case 'volcengine': {
      const url = normalizeOpenAiEndpoint(normalizeUrl(values.readme_openai_api_url));
      const key = (values.readme_openai_api_key || '').trim();
      const model = (values.readme_openai_model || '').trim();
      if (!url || !key || !model) {
        return { ok: false, message: `${getAiProviderLabel(provider)}需要 API 地址、API Key 和模型名。` };
      }
      return { ok: true, provider, targetLang, url, key, model };
    }
    default:
      return { ok: false, message: `不支持的服务类型：${provider}` };
  }
}

function getApiOriginPattern(url) {
  let parsedUrl;
  try {
    parsedUrl = new URL(url);
  } catch {
    return { ok: false, message: 'API 地址格式无效，请填写完整 URL。' };
  }

  const protocol = String(parsedUrl.protocol || '').toLowerCase();
  const hostname = String(parsedUrl.hostname || '').toLowerCase();
  const isLocalHttp = protocol === 'http:' && (hostname === 'localhost' || hostname === '127.0.0.1');

  if (protocol !== 'https:' && !isLocalHttp) {
    return { ok: false, message: '为降低权限风险，API 地址仅支持 HTTPS（localhost/127.0.0.1 可用 HTTP）。' };
  }

  return {
    ok: true,
    originPattern: `${protocol}//${hostname}/*`,
    hostLabel: parsedUrl.host,
  };
}

function permissionsContains(origins) {
  return new Promise((resolve, reject) => {
    chrome.permissions.contains({ origins }, (granted) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
        return;
      }
      resolve(Boolean(granted));
    });
  });
}

function permissionsRequest(origins) {
  return new Promise((resolve, reject) => {
    chrome.permissions.request({ origins }, (granted) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
        return;
      }
      resolve(Boolean(granted));
    });
  });
}

async function ensureProviderHostPermission(values, options = {}) {
  const { request = false } = options;
  const config = getProviderConfig(values);
  if (!config.ok) {
    return { ok: false, message: config.message };
  }

  const origin = getApiOriginPattern(config.url);
  if (!origin.ok) {
    return { ok: false, message: origin.message };
  }

  const origins = [origin.originPattern];
  if (request) {
    const granted = await permissionsRequest(origins);
    if (!granted) {
      return {
        ok: false,
        message: `你未授予 ${origin.hostLabel} 的访问权限，无法调用该翻译接口。`,
      };
    }

    return {
      ok: true,
      config,
      hostLabel: origin.hostLabel,
      originPattern: origin.originPattern,
      grantedByRequest: true,
    };
  }

  const alreadyGranted = await permissionsContains(origins);
  if (alreadyGranted) {
    return {
      ok: true,
      config,
      hostLabel: origin.hostLabel,
      originPattern: origin.originPattern,
      grantedByRequest: false,
    };
  }

  return {
    ok: false,
    message: `尚未授权访问 ${origin.hostLabel}。请在“翻译接口”点击“保存设置”或“测试连通性”完成授权。`,
  };
}

function enforceFeatureSwitchRules(values, options = {}) {
  const { requireApiConfig = true, resetAdvancedWhenEnable = false } = options;
  const nextValues = { ...values };
  const advancedSwitchKeys = [
    'readme_enable_token_record',
    'readme_enable_repo_cache',
    'readme_enable_progressive',
    'readme_enable_debug',
  ];

  if (!isAnyAiTranslationEnabled(nextValues)) {
    advancedSwitchKeys.forEach((key) => {
      nextValues[key] = false;
    });
  }

  if (resetAdvancedWhenEnable) {
    advancedSwitchKeys.forEach((key) => {
      nextValues[key] = false;
    });
  }

  const provider = String(nextValues.readme_provider || '').trim().toLowerCase();
  const needsChatModel = Boolean(nextValues.enable_collaboration_helper || nextValues.enable_repo_tldr);
  if (needsChatModel && !AI_CHAT_PROVIDERS.includes(provider)) {
    nextValues.enable_collaboration_helper = false;
    nextValues.enable_repo_tldr = false;
    if (requireApiConfig) {
      return {
        ok: false,
        values: nextValues,
        message: '协作润色助手和 AI 速读需要 OpenAI 兼容的对话模型，请选择 DeepSeek 等 AI 对话服务。',
      };
    }
  }

  if (requireApiConfig && isAnyAiTranslationEnabled(nextValues)) {
    const providerResult = getProviderConfig(nextValues);
    if (!providerResult.ok) {
      return {
        ok: false,
        values: nextValues,
        message: `请先填写并保存有效的翻译接口设置后再启用内容翻译功能。${providerResult.message}`,
      };
    }
  }

  return { ok: true, values: nextValues, message: '' };
}

function hasSettingDifference(a, b) {
  return Object.keys(DEFAULTS).some((key) => {
    return a[key] !== b[key];
  });
}

async function saveValues(values) {
  await chrome.storage.sync.set(values);
  LAST_SAVED_VALUES = { ...values };
}

async function savePartialValues(values) {
  await chrome.storage.sync.set(values);
  LAST_SAVED_VALUES = { ...LAST_SAVED_VALUES, ...values };
}

async function loadValues() {
  const rawValues = await chrome.storage.sync.get(DEFAULTS);
  const ruled = enforceFeatureSwitchRules(rawValues, { requireApiConfig: false });
  let normalized = ruled.values;

  let autoDisabledByPermission = false;
  if (isAnyAiTranslationEnabled(normalized)) {
    let permission = { ok: false };
    try {
      permission = await ensureProviderHostPermission(normalized, { request: false });
    } catch (error) {
      console.warn('检查接口权限失败，已回退关闭翻译开关:', error);
    }
    if (!permission.ok) {
      autoDisabledByPermission = true;
      normalized = enforceFeatureSwitchRules(
        {
          ...normalized,
          enable_readme_translation: false,
          enable_issue_pr_translation: false,
          enable_collaboration_helper: false,
          enable_repo_tldr: false,
        },
        { requireApiConfig: false },
      ).values;
    }
  }

  LAST_SAVED_VALUES = { ...normalized };

  applyValues(normalized);

  if (hasSettingDifference(rawValues, normalized)) {
    await chrome.storage.sync.set(normalized);
  }

  if (autoDisabledByPermission) {
    setStatus('接口域名权限未授权，已自动关闭内容翻译开关；请到“翻译接口”重新保存授权。', 'error');
  }
}

function truncateText(text, maxLength) {
  if (!text || text.length <= maxLength) return text || '';
  return `${text.slice(0, maxLength)}...`;
}

async function proxyFetchJson(request, options = {}) {
  const { withMeta = false } = options;
  const response = await new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(
      {
        type: 'ghcn-proxy-fetch',
        payload: request,
      },
      (message) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }

        resolve(message);
      },
    );
  });

  if (!response) {
    throw new Error('后台未返回响应。');
  }

  const { ok, status, statusText, body, error, userMessage, bridgeVersion = '', bridgeDate = '' } = response;
  if (userMessage) throw new Error(userMessage);
  if (!ok) {
    const details = body ? truncateText(body, 180) : (error || 'unknown error');
    throw new Error(`HTTP ${status} ${statusText} - ${details}`);
  }

  let data = null;
  if (body) {
    try {
      data = JSON.parse(body);
    } catch {
      throw new Error(`返回非 JSON 数据：${truncateText(body, 150)}`);
    }
  }

  return withMeta ? { data, bridgeVersion, bridgeDate } : data;
}

async function testDeepL(config) {
  const data = await proxyFetchJson({
    url: config.url,
    method: 'POST',
    headers: {
      Authorization: `DeepL-Auth-Key ${config.key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      text: ['翻译接口连通性测试。'],
      target_lang: mapTargetLangForDeepL(),
    }),
  });

  if (!Array.isArray(data?.translations) || !data.translations[0]?.text) {
    throw new Error('DeepL 响应格式异常。');
  }
}

async function testGoogle(config) {
  const url = new URL(config.url);
  url.searchParams.set('key', config.key);

  const data = await proxyFetchJson({
    url: url.toString(),
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=UTF-8' },
    body: JSON.stringify({
      q: ['翻译接口连通性测试。'],
      target: config.targetLang,
      format: 'text',
    }),
  });

  if (!Array.isArray(data?.data?.translations) || !data.data.translations[0]?.translatedText) {
    throw new Error('Google 响应格式异常。');
  }
}

async function testAzure(config) {
  const url = new URL(config.url);
  url.searchParams.set('api-version', '3.0');
  url.searchParams.set('to', mapTargetLangForAzure());

  const headers = {
    'Content-Type': 'application/json; charset=UTF-8',
    'Ocp-Apim-Subscription-Key': config.key,
    'X-ClientTraceId': crypto?.randomUUID?.() || String(Date.now()),
  };
  if (config.region) {
    headers['Ocp-Apim-Subscription-Region'] = config.region;
  }

  const data = await proxyFetchJson({
    url: url.toString(),
    method: 'POST',
    headers,
    body: JSON.stringify([{ text: '翻译接口连通性测试。' }]),
  });

  if (!Array.isArray(data) || !data[0]?.translations?.[0]?.text) {
    throw new Error('Azure 响应格式异常。');
  }
}

function isLocalBridgeUrl(urlString) {
  try {
    const hostname = new URL(urlString).hostname.toLowerCase();
    return hostname === '127.0.0.1' || hostname === 'localhost' || hostname === '::1' || hostname === '[::1]';
  } catch {
    return false;
  }
}

function compareBridgeSemver(a, b) {
  const pa = String(a || '').replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b || '').replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i += 1) {
    const diff = (pa[i] || 0) - (pb[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

async function testOpenAiCompatible(config) {
  const payload = {
    model: config.model,
    temperature: 0,
    max_tokens: 32,
    messages: [
      { role: 'system', content: '你是连通性检查器，只回复 OK。' },
      { role: 'user', content: '连通性测试' },
    ],
  };
  applyOpenAiCompatibleRequestOptions(payload, config);

  const headers = {
    'Content-Type': 'application/json',
  };
  if (config.key) {
    headers.Authorization = `Bearer ${config.key}`;
  }

  const result = await proxyFetchJson({
    url: config.url,
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  }, { withMeta: true });
  const data = result?.data;

  const choice = data?.choices?.[0] || {};
  const content = choice?.message?.content ?? choice?.text;
  const text = Array.isArray(content)
    ? content.map((part) => part?.text || '').join('')
    : String(content || '').trim();

  if (!text) {
    throw new Error('OpenAI 兼容接口未返回有效内容。');
  }

  return {
    bridgeVersion: result?.bridgeVersion || '',
    bridgeDate: result?.bridgeDate || '',
  };
}

async function testQwenMt(config) {
  const data = await proxyFetchJson({
    url: config.url,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.key}`,
    },
    body: JSON.stringify({
      model: config.model,
      messages: [{ role: 'user', content: '翻译接口连通性测试。' }],
      translation_options: {
        source_lang: 'auto',
        target_lang: 'Chinese',
      },
    }),
  });

  const choice = data?.choices?.[0] || {};
  const content = choice?.message?.content ?? choice?.text;
  const text = Array.isArray(content)
    ? content.map((part) => part?.text || '').join('')
    : String(content || '').trim();

  if (!text) {
    throw new Error('Qwen-MT 未返回有效翻译内容。');
  }
}

async function testProviderConnection(values) {
  const config = getProviderConfig(values);
  if (!config.ok) {
    throw new Error(config.message);
  }

  switch (config.provider) {
    case 'deepl':
      await testDeepL(config);
      return 'DeepL 连通性正常。';
    case 'google':
      await testGoogle(config);
      return 'Google Cloud Translation 连通性正常。';
    case 'azure':
      await testAzure(config);
      return 'Azure Translator 连通性正常。';
    case 'qwen_mt':
      await testQwenMt(config);
      return 'Qwen-MT 连通性正常。';
    case 'index_translate':
    case 'openai':
    case 'openai_compatible':
    case 'deepseek':
    case 'qwen':
    case 'minimax':
    case 'kimi':
    case 'zhipu':
    case 'volcengine': {
      const meta = await testOpenAiCompatible(config);
      if (config.provider === 'index_translate' && isLocalBridgeUrl(config.url)) {
        if (!meta.bridgeVersion) {
          return `哔哩哔哩翻译连通性正常。提示：未检测到本地桥接版本号，如仍在使用旧版托盘代理（v1.0.0），建议升级至 v${LATEST_BRIDGE_VERSION}（${LATEST_BRIDGE_DATE} 更新）。`;
        }
        if (compareBridgeSemver(meta.bridgeVersion, LATEST_BRIDGE_VERSION) < 0) {
          return `哔哩哔哩翻译连通性正常，但当前本地桥接为旧版 v${meta.bridgeVersion}，请退出旧版并升级至 v${LATEST_BRIDGE_VERSION}（${LATEST_BRIDGE_DATE} 更新）。`;
        }
        const dateSuffix = meta.bridgeDate ? ` · ${meta.bridgeDate}` : '';
        return `哔哩哔哩翻译连通性正常（本地桥接 v${meta.bridgeVersion}${dateSuffix}）。`;
      }
      return `${getAiProviderLabel(config.provider)}连通性正常。`;
    }
    default:
      throw new Error(`未知 provider: ${config.provider}`);
  }
}

function formatTime(timestamp) {
  if (!timestamp) return '--';
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return '--';

  return new Intl.DateTimeFormat('zh-CN', {
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(date);
}

function formatNumber(value) {
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) return '0';
  return number.toLocaleString('zh-CN');
}

function buildRepoUrl(repoFullName) {
  const match = String(repoFullName || '').trim().match(/^([^/\s]+)\/([^/\s]+)$/);
  if (!match) return '';

  return `https://github.com/${encodeURIComponent(match[1])}/${encodeURIComponent(match[2])}`;
}

function formatRecordDetail(detail) {
  const text = String(detail || '').trim();
  if (!text) return '';

  const formatPart = (part) => {
    const value = String(part || '').trim();
    if (!value) return '';

    let match = value.match(/^(?:nodes|translated_nodes|discussion_translated_nodes|issue_translated_nodes|pull_translated_nodes|release_translated_nodes|about_translated_nodes)=(\d+)$/i);
    if (match) return `已翻译节点：${match[1]}`;

    match = value.match(/^retry_missed=(\d+)$/i);
    if (match) return `重试未翻译：${match[1]}`;

    match = value.match(/^remaining=(\d+)$/i);
    if (match) return `剩余未翻译：${match[1]}`;

    if (value === 'discussion_cache_hit') return '命中讨论内容缓存';
    if (/^(?:issue|pull|release)_cache_hit$/i.test(value)) return '命中正文缓存';
    if (value === 'about_cache_hit') return '命中简介缓存';
    if (value === 'tldr_cache_hit') return '命中速读缓存';
    if (value === 'tldr_generated') return '生成速读胶囊';

    match = value.match(/^(?:collab_mode)=(.+)$/i);
    if (match) {
      const modeMap = {
        bug: 'Bug 反馈',
        feature: '功能建议',
        reply: '讨论回复',
        general: '通用润色',
      };
      return `润色模式：${modeMap[match[1]] || match[1]}`;
    }

    match = value.match(/^(?:reason|cache_reason|trigger)=(.+)$/i);
    if (match) {
      const reasonLabels = {
        manual: '手动触发',
        observer: '页面变化',
        mutation: '页面内容变化',
        navigation: '页面导航',
        turbo: '页面导航',
        storage: '设置更新',
        unknown: '未知来源',
      };
      const reason = match[1];
      const label = reasonLabels[reason]
        || (reason.startsWith('setting:') ? '设置更新' : '')
        || (reason.endsWith(':pageTypeChanged') ? '页面切换' : '')
        || (reason === 'turbo:load' ? '页面导航' : '')
        || (reason === 'DOMContentLoaded' ? '页面加载' : '')
        || reason;
      return `触发来源：${label}`;
    }

    return value;
  };

  return text.split(';').map(formatPart).filter(Boolean).join('；');
}

function normalizeRecordSourceType(sourceType) {
  const value = String(sourceType || '').trim().toLowerCase();
  if (value === 'issue' || value === 'pull' || value === 'discussion' || value === 'release' || value === 'readme' || value === 'about' || value === 'collab' || value === 'tldr') return value;
  return 'readme';
}

function getRecordSourceMeta(sourceType) {
  const value = normalizeRecordSourceType(sourceType);
  const map = {
    readme: { label: '说明文档', className: 'is-readme' },
    about: { label: '仓库简介', className: 'is-about' },
    issue: { label: '议题', className: 'is-issue' },
    pull: { label: '拉取请求', className: 'is-pull' },
    discussion: { label: '讨论', className: 'is-discussion' },
    release: { label: '发行版', className: 'is-release' },
    collab: { label: '协作润色', className: 'is-collab' },
    tldr: { label: '速读胶囊', className: 'is-tldr' },
  };
  return map[value];
}

function normalizeRecords(records) {
  const list = Array.isArray(records) ? records : [];

  return list
    .filter((item) => item && typeof item === 'object')
    .map((item) => ({
      id: String(item.id || ''),
      repo: String(item.repo || 'unknown/unknown'),
      sourceType: normalizeRecordSourceType(item.sourceType),
      status: String(item.status || 'success'),
      tokens: Math.max(0, Number(item.tokens) || 0),
      provider: String(item.provider || ''),
      createdAt: Number(item.createdAt || 0),
      detail: String(item.detail || ''),
    }))
    .sort((a, b) => b.createdAt - a.createdAt);
}

function normalizeCacheEntries(cacheEntries) {
  const list = Array.isArray(cacheEntries) ? cacheEntries : [];
  return list.filter((item) => item && typeof item === 'object' && typeof item.key === 'string');
}

function getStatusMeta(status) {
  return RECORD_STATUS_META[status] || { label: '未知状态', className: '' };
}

function getRecordsPageCount() {
  return Math.max(1, Math.ceil(RECORDS_STATE.records.length / RECORDS_STATE.pageSize));
}

function clampRecordsPage(page) {
  const totalPages = getRecordsPageCount();
  return Math.min(Math.max(1, page), totalPages);
}

function setRecordsPage(page) {
  RECORDS_STATE.page = clampRecordsPage(page);
  renderRecords();
}

function createRecordSpan(text, className = '') {
  const span = document.createElement('span');
  if (className) span.className = className;
  span.textContent = text;
  return span;
}

function formatRecordProviderLabel(provider) {
  const raw = String(provider || '').trim();
  if (!raw) return '未知';

  const labels = {
    index_translate: '哔哩哔哩翻译',
    deepseek: 'DeepSeek',
    deepl: 'DeepL',
    google: 'Google Cloud Translation',
    azure: 'Azure Translator',
    qwen_mt: 'Qwen-MT',
    openai: 'OpenAI',
    qwen: 'Qwen',
    minimax: 'MiniMax',
    kimi: 'Kimi',
    zhipu: '智谱 GLM',
    volcengine: '火山方舟',
    openai_compatible: 'OpenAI 兼容接口',
  };
  return labels[raw.toLowerCase()] || raw;
}

function createRecordListItem(item) {
  const meta = getStatusMeta(item.status);
  const sourceMeta = getRecordSourceMeta(item.sourceType);
  const detailText = formatRecordDetail(item.detail);
  const repoUrl = buildRepoUrl(item.repo);

  const itemEl = document.createElement('li');
  itemEl.className = 'history-item';

  const topEl = document.createElement('div');
  topEl.className = 'history-top';

  if (repoUrl) {
    const linkEl = document.createElement('a');
    linkEl.className = 'history-repo-link';
    linkEl.href = repoUrl;
    linkEl.target = '_blank';
    linkEl.rel = 'noopener noreferrer';
    linkEl.textContent = item.repo || '';
    topEl.append(linkEl);
  } else {
    topEl.append(createRecordSpan(item.repo || '', 'history-repo'));
  }

  const badgesEl = document.createElement('span');
  badgesEl.className = 'history-badges';
  badgesEl.append(
    createRecordSpan(sourceMeta.label, `history-source ${sourceMeta.className}`.trim()),
    createRecordSpan(meta.label, `history-status ${meta.className}`.trim())
  );
  topEl.append(badgesEl);

  const metaEl = document.createElement('div');
  metaEl.className = 'history-meta';
  metaEl.append(
    createRecordSpan(`Tokens：${formatNumber(item.tokens)}`),
    createRecordSpan(`时间：${formatTime(item.createdAt)}`),
    createRecordSpan(`服务：${formatRecordProviderLabel(item.provider)}`)
  );
  if (detailText) metaEl.append(createRecordSpan(detailText));

  itemEl.append(topEl, metaEl);
  return itemEl;
}

function renderRecords() {
  const listEl = byId('recordsList');
  const summaryEl = byId('recordsSummary');
  const pagerEl = byId('recordsPager');
  const pageInfoEl = byId('recordsPageInfo');
  const prevEl = byId('recordsPrev');
  const nextEl = byId('recordsNext');
  const clearRecordsEl = byId('clearRecords');
  const clearRepoCacheEl = byId('clearRepoCache');
  const exportDebugLogsEl = byId('exportDebugLogs');
  const clearDebugLogsEl = byId('clearDebugLogs');

  if (!listEl || !summaryEl || !pagerEl || !pageInfoEl || !prevEl || !nextEl) return;

  const allRecords = RECORDS_STATE.records;
  const cacheEntries = RECORDS_STATE.cacheEntries;
  const totalPages = getRecordsPageCount();
  const currentPage = clampRecordsPage(RECORDS_STATE.page);
  RECORDS_STATE.page = currentPage;

  if (clearRecordsEl) clearRecordsEl.disabled = allRecords.length === 0;
  if (clearRepoCacheEl) clearRepoCacheEl.disabled = cacheEntries.length === 0;
  if (exportDebugLogsEl) exportDebugLogsEl.disabled = RECORDS_STATE.debugLogs.length === 0;
  if (clearDebugLogsEl) clearDebugLogsEl.disabled = RECORDS_STATE.debugLogs.length === 0;

  if (!allRecords.length) {
    const emptyEl = document.createElement('li');
    emptyEl.className = 'history-empty';
    emptyEl.textContent = '暂无翻译记录，开启“记录翻译消耗”后会自动累积。';
    listEl.replaceChildren(emptyEl);
    summaryEl.textContent = `暂无记录。当前缓存条目：${cacheEntries.length}，调试日志：${RECORDS_STATE.debugLogs.length} 条`;
    pagerEl.hidden = true;
    pageInfoEl.textContent = '';
    prevEl.disabled = true;
    nextEl.disabled = true;
    return;
  }

  const tokenTotal = allRecords.reduce((sum, item) => sum + (Number.isFinite(item.tokens) ? item.tokens : 0), 0);
  summaryEl.textContent = `共 ${allRecords.length} 条记录，累计 Tokens：${formatNumber(tokenTotal)}，缓存条目：${cacheEntries.length}，调试日志：${RECORDS_STATE.debugLogs.length} 条`;

  const start = (currentPage - 1) * RECORDS_STATE.pageSize;
  const end = start + RECORDS_STATE.pageSize;
  const pagedRecords = allRecords.slice(start, end);

  listEl.replaceChildren(...pagedRecords.map(createRecordListItem));

  pagerEl.hidden = totalPages <= 1;
  pageInfoEl.textContent = `${currentPage} / ${totalPages}`;
  prevEl.disabled = currentPage <= 1;
  nextEl.disabled = currentPage >= totalPages;
}

async function refreshRecordsView() {
  const data = await chrome.storage.local.get({
    [LOCAL_STORAGE_KEYS.TRANSLATION_RECORDS]: [],
    [LOCAL_STORAGE_KEYS.REPO_CACHE]: [],
    [LOCAL_STORAGE_KEYS.DEBUG_LOGS]: [],
  });

  RECORDS_STATE.records = normalizeRecords(data[LOCAL_STORAGE_KEYS.TRANSLATION_RECORDS]);
  RECORDS_STATE.cacheEntries = normalizeCacheEntries(data[LOCAL_STORAGE_KEYS.REPO_CACHE]);
  RECORDS_STATE.debugLogs = Array.isArray(data[LOCAL_STORAGE_KEYS.DEBUG_LOGS])
    ? data[LOCAL_STORAGE_KEYS.DEBUG_LOGS]
    : [];
  RECORDS_STATE.page = clampRecordsPage(RECORDS_STATE.page);

  renderRecords();
}

async function clearTranslationRecords() {
  await chrome.storage.local.set({ [LOCAL_STORAGE_KEYS.TRANSLATION_RECORDS]: [] });
}

async function clearRepoCache() {
  await chrome.storage.local.set({ [LOCAL_STORAGE_KEYS.REPO_CACHE]: [] });
}

async function clearDebugLogs() {
  await chrome.storage.local.set({ [LOCAL_STORAGE_KEYS.DEBUG_LOGS]: [] });
}

function exportDebugLogs() {
  if (!RECORDS_STATE.debugLogs.length) return false;

  const payload = JSON.stringify(RECORDS_STATE.debugLogs, null, 2);
  const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `github-chinese-readme-debug-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

function setActiveTab(tabId) {
  const normalizedTabId = ['features', 'api', 'records', 'maintenance'].includes(tabId) ? tabId : 'features';
  document.querySelectorAll('.tab-btn').forEach((button) => {
    const isActive = button.dataset.tabTarget === normalizedTabId;
    button.classList.toggle('is-active', isActive);
    button.setAttribute('aria-selected', isActive ? 'true' : 'false');
    button.setAttribute('tabindex', isActive ? '0' : '-1');
  });

  document.querySelectorAll('.tab-panel').forEach((panel) => {
    panel.classList.toggle('is-active', panel.dataset.tabPanel === normalizedTabId);
  });
}

function bindEvents() {
  let testConnectionSeq = 0;
  let switchWriteQueue = Promise.resolve();
  const enqueueSwitchWrite = (task) => {
    const run = switchWriteQueue.catch(() => {}).then(task);
    switchWriteQueue = run.catch(() => {});
    return run;
  };

  const tabButtons = [...document.querySelectorAll('.tab-btn')];
  tabButtons.forEach((button, index) => {
    button.addEventListener('click', () => {
      setActiveTab(button.dataset.tabTarget || 'features');
      setStatus('');
      updateStatusElement(byId('maintenanceStatus'), '', '');
    });
    button.addEventListener('keydown', (event) => {
      let nextIndex = -1;
      if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabButtons.length;
      else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabButtons.length) % tabButtons.length;
      else if (event.key === 'Home') nextIndex = 0;
      else if (event.key === 'End') nextIndex = tabButtons.length - 1;
      if (nextIndex === -1) return;
      event.preventDefault();
      const target = tabButtons[nextIndex];
      target.click();
      target.focus();
    });
  });

  const testButton = byId('testConnection');
  const providerEl = byId('readme_provider');
  providerEl?.addEventListener('change', () => {
    testConnectionSeq += 1;
    if (testButton) testButton.disabled = false;
    const prevKey = byId('readme_openai_api_key')?.value || '';
    const nextValues = applyProviderDefaultsToValues(collectValues());
    const clearedKey = Boolean(prevKey && !nextValues.readme_openai_api_key);
    ['readme_openai_api_url', 'readme_openai_model', 'readme_openai_api_key',
      'readme_qwen_mt_api_url', 'readme_qwen_mt_model',
      'readme_index_translate_api_url', 'readme_index_translate_model'].forEach((id) => {
      const el = byId(id);
      if (el && Object.hasOwn(nextValues, id)) el.value = nextValues[id] || '';
    });
    refreshProviderPanel(nextValues.readme_provider || DEFAULTS.readme_provider);
    setStatus(
      clearedKey ? '已切换服务商，为防止密钥泄露已清空原 API Key，请重新填写并保存。' : '',
      clearedKey ? 'error' : '',
    );
    setTestStatus('');
  });

  const FEATURE_SWITCH_SPECS = [
    {
      id: 'enable_readme_translation',
      label: 'README 翻译',
      enableMessage: 'README 翻译已开启。高级功能默认关闭，可按需手动开启。',
      disableMessage: 'README 翻译已关闭。',
      resetAdvancedOnEnable: true,
    },
    {
      id: 'enable_issue_pr_translation',
      label: '正文翻译',
      enableMessage: '正文翻译已开启并保存。进入 Issue、PR 或 Release 页面后，可手动翻译当前内容。',
      disableMessage: '正文翻译已关闭并保存。',
    },
    {
      id: 'enable_collaboration_helper',
      label: '协作润色助手',
      enableMessage: '协作润色助手已开启并保存。进入 Issue / PR / 讨论输入框，可使用“润色转为英文”。',
      disableMessage: '协作润色助手已关闭并保存。',
    },
    {
      id: 'enable_repo_tldr',
      label: 'AI 速读胶囊',
      enableMessage: '仓库首页 AI 速读胶囊已开启并保存。访问项目主页时可一键速读。',
      disableMessage: '仓库首页 AI 速读胶囊已关闭并保存。',
    },
  ];

  const syncSwitchInputsFromSaved = () => {
    ['enable_readme_translation', 'enable_issue_pr_translation', 'enable_collaboration_helper', 'enable_repo_tldr', ...ADVANCED_SWITCH_KEYS]
      .forEach((key) => {
        const el = byId(key);
        if (el) el.checked = Boolean(LAST_SAVED_VALUES[key]);
      });
    updateAdvancedSwitchUi(isAnyAiTranslationEnabled(LAST_SAVED_VALUES));
  };

  FEATURE_SWITCH_SPECS.forEach(({ id, label, enableMessage, disableMessage, resetAdvancedOnEnable }) => {
    const switchEl = byId(id);
    switchEl?.addEventListener('change', () => enqueueSwitchWrite(async () => {
      const checked = Boolean(switchEl.checked);
      const candidateValues = { ...LAST_SAVED_VALUES, [id]: checked };

      if (checked) {
        const ruled = enforceFeatureSwitchRules(candidateValues, {
          requireApiConfig: true,
          resetAdvancedWhenEnable: Boolean(resetAdvancedOnEnable),
        });
        if (!ruled.ok) {
          switchEl.checked = false;
          updateAdvancedSwitchUi(isAnyAiTranslationEnabled(LAST_SAVED_VALUES));
          setStatus(ruled.message, 'error');
          return;
        }
        try {
          const permission = await ensureProviderHostPermission(LAST_SAVED_VALUES, { request: false });
          if (!permission.ok) {
            switchEl.checked = false;
            updateAdvancedSwitchUi(isAnyAiTranslationEnabled(LAST_SAVED_VALUES));
            setStatus(permission.message, 'error');
            return;
          }
        } catch (error) {
          console.error(error);
          switchEl.checked = false;
          updateAdvancedSwitchUi(isAnyAiTranslationEnabled(LAST_SAVED_VALUES));
          setStatus('读取接口权限失败，请重新点击“保存设置”或“测试连通性”。', 'error');
          return;
        }

        const patch = { [id]: true };
        if (resetAdvancedOnEnable) {
          ADVANCED_SWITCH_KEYS.forEach((key) => {
            patch[key] = false;
            const advEl = byId(key);
            if (advEl) advEl.checked = false;
          });
        }
        try {
          updateAdvancedSwitchUi(true);
          await savePartialValues(patch);
          setStatus(enableMessage, 'success');
        } catch (error) {
          console.error(error);
          syncSwitchInputsFromSaved();
          setStatus(`保存${label}设置失败，请重试。`, 'error');
        }
        return;
      }

      const nextAfterDisable = { ...LAST_SAVED_VALUES, [id]: false };
      const stillAnyEnabled = isAnyAiTranslationEnabled(nextAfterDisable);
      const patch = { [id]: false };
      if (!stillAnyEnabled) {
        ADVANCED_SWITCH_KEYS.forEach((key) => {
          patch[key] = false;
        });
      }
      try {
        updateAdvancedSwitchUi(stillAnyEnabled);
        await savePartialValues(patch);
        setStatus(
          stillAnyEnabled ? disableMessage : `${disableMessage.replace(/。$/, '')}，相关高级开关已自动关闭。`,
          'success',
        );
      } catch (error) {
        console.error(error);
        syncSwitchInputsFromSaved();
        setStatus(`保存${label}设置失败，请重试。`, 'error');
      }
    }));
  });

  const closeAllTips = () => {
    document.querySelectorAll('.feature-tip-trigger.is-open').forEach((el) => {
      el.classList.remove('is-open');
      el.setAttribute('aria-expanded', 'false');
    });
  };

  document.querySelectorAll('.feature-tip-trigger').forEach((btn) => {
    btn.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      const wasOpen = btn.classList.contains('is-open');
      closeAllTips();
      if (!wasOpen) {
        btn.classList.add('is-open');
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  });

  document.addEventListener('click', (event) => {
    if (!event.target.closest('.feature-tip-trigger')) {
      closeAllTips();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeAllTips();
    }
  });

  ADVANCED_SWITCH_KEYS.forEach((key) => {
    const input = byId(key);
    input?.addEventListener('change', () => enqueueSwitchWrite(async () => {
      const nextChecked = Boolean(input.checked);
      if (!isAnyAiTranslationEnabled(LAST_SAVED_VALUES)) {
        input.checked = false;
        setStatus('请先开启任意一项翻译或 AI 增强功能。', 'error');
        return;
      }
      try {
        await savePartialValues({ [key]: nextChecked });
        setStatus(nextChecked ? '高级设置已开启并保存。' : '高级设置已关闭并保存。', 'success');
      } catch (error) {
        console.error(error);
        input.checked = Boolean(LAST_SAVED_VALUES[key]);
        setStatus('保存高级设置失败，请重试。', 'error');
      }
    }));
  });

  byId('settingsForm')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
      const values = collectValues();
      const ruled = enforceFeatureSwitchRules(values, { requireApiConfig: true });
      if (!ruled.ok) {
        setStatus(ruled.message, 'error');
        return;
      }

      const providerConfig = getProviderConfig(ruled.values);
      if (providerConfig.ok) {
        const permission = await ensureProviderHostPermission(ruled.values, { request: true });
        if (!permission.ok) {
          setStatus(permission.message, 'error');
          return;
        }
      } else {
        const urlKeyByProvider = {
          deepl: 'readme_deepl_api_url',
          google: 'readme_google_api_url',
          azure: 'readme_azure_api_url',
          qwen_mt: 'readme_qwen_mt_api_url',
          index_translate: 'readme_index_translate_api_url',
        };
        const activeUrlKey = urlKeyByProvider[ruled.values.readme_provider] || 'readme_openai_api_url';
        const activeUrl = normalizeUrl(ruled.values[activeUrlKey]);
        if (activeUrl) {
          const urlCheck = getApiOriginPattern(activeUrl);
          if (!urlCheck.ok) {
            setStatus(urlCheck.message, 'error');
            return;
          }
        }
      }

      applyValues(ruled.values);
      await saveValues(ruled.values);
      setTestStatus('');
      setStatus(
        providerConfig.ok
          ? '设置已保存，接口域名权限已就绪。'
          : '设置已保存。',
        'success',
      );
    } catch (error) {
      console.error(error);
      setStatus('保存失败，请检查输入内容或稍后重试。', 'error');
    }
  });

  testButton?.addEventListener('click', async () => {
    const requestSeq = ++testConnectionSeq;
    try {
      setStatus('');
      setTestStatus('正在测试连通性，请稍候...');
      const values = collectValues();
      testButton.disabled = true;
      const permission = await ensureProviderHostPermission(values, { request: true });
      if (requestSeq !== testConnectionSeq) return;
      if (!permission.ok) {
        setTestStatus(permission.message, 'error');
        return;
      }
      const message = await testProviderConnection(values);
      if (requestSeq !== testConnectionSeq) return;
      const unsavedSuffix = hasUnsavedApiChanges(values)
        ? '请点击右侧“保存设置”使其生效。'
        : '当前配置已保存生效。';
      setTestStatus(`测试成功：${message} ${unsavedSuffix}`, 'success');
    } catch (error) {
      if (requestSeq !== testConnectionSeq) return;
      console.error(error);
      setTestStatus(`测试失败：${error instanceof Error ? error.message : String(error)}`, 'error');
    } finally {
      if (requestSeq === testConnectionSeq) {
        testButton.disabled = false;
      }
    }
  });

  document.querySelectorAll('[data-reset-readme-defaults]').forEach((button) => {
    button.addEventListener('click', async () => {
      if (typeof confirm === 'function' && !confirm('确定要恢复所有内容翻译与接口设置为默认值吗？这将清空已保存的 API Key。')) {
        return;
      }
      try {
        testConnectionSeq += 1;
        if (testButton) testButton.disabled = false;
        await chrome.storage.sync.set({ ...DEFAULTS });
        LAST_SAVED_VALUES = { ...DEFAULTS };
        applyValues({ ...DEFAULTS });
        setTestStatus('');
        setStatus('内容翻译设置已恢复默认值。', 'success');
      } catch (error) {
        console.error(error);
        setStatus('恢复默认值失败，请稍后重试。', 'error');
      }
    });
  });

  byId('refreshRecords')?.addEventListener('click', async () => {
    try {
      await refreshRecordsView();
      setStatus('翻译记录已刷新。', 'success');
    } catch (error) {
      console.error(error);
      setStatus('刷新翻译记录失败。', 'error');
    }
  });

  byId('clearRecords')?.addEventListener('click', async () => {
    try {
      await clearTranslationRecords();
      RECORDS_STATE.page = 1;
      await refreshRecordsView();
      setStatus('翻译记录已清空。', 'success');
    } catch (error) {
      console.error(error);
      setStatus('清空记录失败。', 'error');
    }
  });

  byId('clearRepoCache')?.addEventListener('click', async () => {
    try {
      await clearRepoCache();
      await refreshRecordsView();
      setStatus('仓库翻译缓存已清空。', 'success');
    } catch (error) {
      console.error(error);
      setStatus('清空缓存失败。', 'error');
    }
  });

  byId('exportDebugLogs')?.addEventListener('click', () => {
    if (exportDebugLogs()) {
      setStatus('调试日志已导出。', 'success');
    }
  });

  byId('clearDebugLogs')?.addEventListener('click', async () => {
    try {
      await clearDebugLogs();
      await refreshRecordsView();
      setStatus('调试日志已清空。', 'success');
    } catch (error) {
      console.error(error);
      setStatus('清空调试日志失败。', 'error');
    }
  });

  byId('recordsPrev')?.addEventListener('click', () => {
    setRecordsPage(RECORDS_STATE.page - 1);
  });

  byId('recordsNext')?.addEventListener('click', () => {
    setRecordsPage(RECORDS_STATE.page + 1);
  });

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'sync') {
      const changedKeys = Object.keys(changes).filter((key) => key in DEFAULTS);
      if (!changedKeys.length) return;

      const nextValues = { ...LAST_SAVED_VALUES };
      changedKeys.forEach((key) => {
        const nextValue = Object.hasOwn(changes[key], 'newValue') && changes[key].newValue !== undefined
          ? changes[key].newValue
          : DEFAULTS[key];
        nextValues[key] = nextValue;
      });

      const ruled = enforceFeatureSwitchRules(nextValues, { requireApiConfig: false });
      LAST_SAVED_VALUES = { ...ruled.values };

      // 仅按变更键局部回写 DOM，避免全量 applyValues 覆盖用户未保存的接口配置草稿
      changedKeys.forEach((key) => {
        const el = byId(key);
        if (!el) return;
        const val = LAST_SAVED_VALUES[key];
        if (el.type === 'checkbox') el.checked = Boolean(val);
        else el.value = typeof val === 'string' ? val : '';
      });
      if (changedKeys.includes('readme_provider')) {
        refreshProviderPanel(LAST_SAVED_VALUES.readme_provider || DEFAULTS.readme_provider);
      }
      ['enable_readme_translation', 'enable_issue_pr_translation', 'enable_collaboration_helper', 'enable_repo_tldr', ...ADVANCED_SWITCH_KEYS]
        .forEach((switchKey) => {
          const el = byId(switchKey);
          if (el) el.checked = Boolean(LAST_SAVED_VALUES[switchKey]);
        });
      updateAdvancedSwitchUi(isAnyAiTranslationEnabled(LAST_SAVED_VALUES));
      return;
    }

    if (areaName === 'local') {
      if (changes[LOCAL_STORAGE_KEYS.TRANSLATION_RECORDS]
        || changes[LOCAL_STORAGE_KEYS.REPO_CACHE]
        || changes[LOCAL_STORAGE_KEYS.DEBUG_LOGS]) {
        refreshRecordsView().catch((error) => {
          console.error(error);
        });
      }
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  bindEvents();
  const hashTab = String(window.location?.hash || '').replace(/^#/, '');
  setActiveTab(hashTab || 'features');
  Promise.all([loadValues(), refreshRecordsView()]).catch((error) => {
    console.error(error);
    setStatus('设置加载失败。', 'error');
  });
});
