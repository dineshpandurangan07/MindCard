(function (root) {
  const TOKEN_KEY = 'mindcare_token';
  const LANG_KEY = 'mindcare_lang';
  const THEME_KEY = 'mindcare_theme';

  function safeGetStorage(key, fallback = '') {
    try {
      return root.localStorage ? root.localStorage.getItem(key) || fallback : fallback;
    } catch (_e) {
      return fallback;
    }
  }

  function safeSetStorage(key, value) {
    try {
      if (!root.localStorage) return;
      if (value === null || value === undefined || value === '') {
        root.localStorage.removeItem(key);
      } else {
        root.localStorage.setItem(key, value);
      }
    } catch (_e) {
      // ignore storage quota errors
    }
  }

  function safeGetSession(key, fallback = '') {
    try {
      return root.sessionStorage ? root.sessionStorage.getItem(key) || fallback : fallback;
    } catch (_e) {
      return fallback;
    }
  }

  function safeSetSession(key, value) {
    try {
      if (!root.sessionStorage) return;
      if (value === null || value === undefined || value === '') {
        root.sessionStorage.removeItem(key);
      } else {
        root.sessionStorage.setItem(key, value);
      }
    } catch (_e) {
      // ignore storage quota errors
    }
  }

  const savedLang = safeGetStorage(LANG_KEY, 'en');
  const savedTheme = safeGetStorage(THEME_KEY, 'light');

  const state = {
    token: safeGetStorage(TOKEN_KEY, '') || safeGetSession(TOKEN_KEY, ''),
    user: null,
    lang: ['en', 'ta', 'hi'].includes(savedLang) ? savedLang : 'en',
    theme: savedTheme === 'dark' ? 'dark' : 'light',
    route: 'login',
    publicConfig: null,
    activeChart: null
  };

  function setToken(token, rememberMe = true) {
    state.token = token || '';
    if (!state.token) {
      safeSetStorage(TOKEN_KEY, '');
      safeSetSession(TOKEN_KEY, '');
      return;
    }
    if (rememberMe) {
      safeSetStorage(TOKEN_KEY, state.token);
      safeSetSession(TOKEN_KEY, '');
    } else {
      safeSetSession(TOKEN_KEY, state.token);
      safeSetStorage(TOKEN_KEY, '');
    }
  }

  function setLang(lang) {
    if (!['en', 'ta', 'hi'].includes(lang)) return;
    state.lang = lang;
    safeSetStorage(LANG_KEY, lang);
    if (root.document && root.document.documentElement) {
      root.document.documentElement.lang = lang;
    }
  }

  function setTheme(theme) {
    state.theme = theme === 'dark' ? 'dark' : 'light';
    safeSetStorage(THEME_KEY, state.theme);
    if (root.document && root.document.documentElement) {
      root.document.documentElement.setAttribute('data-theme', state.theme);
    }
  }

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function t(key, vars) {
    return root.MindCareI18n.t(state.lang, key, vars);
  }

  function formatDate(iso, includeTime = true) {
    return root.MindCareI18n.formatDate(state.lang, iso, includeTime);
  }

  function showToast(message, isError = false) {
    const region = root.document.getElementById('toast-region');
    if (!region) return;
    const item = root.document.createElement('div');
    item.className = `toast${isError ? ' error' : ''}`;
    item.textContent = String(message || '');
    region.appendChild(item);
    root.setTimeout(() => {
      if (item.parentNode) item.parentNode.removeChild(item);
    }, 4200);
  }

  function destroyChart() {
    if (state.activeChart && typeof state.activeChart.destroy === 'function') {
      state.activeChart.destroy();
      state.activeChart = null;
    }
  }

  root.MindCareState = {
    state,
    setToken,
    setLang,
    setTheme,
    escapeHtml,
    t,
    formatDate,
    showToast,
    destroyChart
  };
})(window);
