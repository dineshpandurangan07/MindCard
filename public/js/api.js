(function (root) {
  async function apiFetch(path, options = {}) {
    const { state, setToken } = root.MindCareState;
    const headers = {
      Accept: 'application/json',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {})
    };

    if (state.token) {
      headers.Authorization = `Bearer ${state.token}`;
    }

    const res = await root.fetch(path, {
      method: options.method || 'GET',
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined
    });

    const contentType = res.headers.get('content-type') || '';
    const data = contentType.includes('application/json') ? await res.json() : await res.text();

    if (!res.ok) {
      if (res.status === 401 && state.token && !path.startsWith('/api/auth/login')) {
        setToken('');
        state.user = null;
      }
      const message =
        (data && data.error && data.error.message) ||
        (typeof data === 'string' && data) ||
        root.MindCareState.t('msg.errorGeneric');
      const err = new Error(message);
      err.status = res.status;
      err.code = data && data.error && data.error.code;
      err.payload = data;
      throw err;
    }

    return data;
  }

  root.MindCareApi = { apiFetch };
})(window);
