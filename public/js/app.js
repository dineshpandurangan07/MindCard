(function (root) {
  const PUBLIC_ROUTES = new Set(['landing', 'login', 'resources', 'breathing']);
  const STUDENT_ROUTES = new Set([
    'dashboard',
    'self-check',
    'mood',
    'assistant',
    'booking',
    'urgent',
    'safety-plan',
    'privacy',
    'profile',
    'resources',
    'breathing'
  ]);
  const COUNSELLOR_ROUTES = new Set(['counsellor', 'resources', 'profile']);
  const ADMIN_ROUTES = new Set(['admin', 'resources', 'profile']);

  function resolveRoute(requestedRoute) {
    const { state } = root.MindCareState;
    const clean = (requestedRoute || '').replace(/^#\/?/, '') || 'login';

    if (!state.user) {
      return PUBLIC_ROUTES.has(clean) ? clean : 'login';
    }
    if (state.user.role === 'student') {
      return STUDENT_ROUTES.has(clean) ? clean : 'dashboard';
    }
    if (state.user.role === 'counsellor') {
      return COUNSELLOR_ROUTES.has(clean) ? clean : 'counsellor';
    }
    if (state.user.role === 'admin') {
      return ADMIN_ROUTES.has(clean) ? clean : 'admin';
    }
    return 'login';
  }

  async function renderCurrentView() {
    const { state, destroyChart } = root.MindCareState;
    const doc = root.document;
    const view = doc.getElementById('app-view');
    if (!view) return;

    destroyChart();
    const route = resolveRoute(state.route);
    state.route = route;
    root.MindCareComponents.renderChrome();

    switch (route) {
      case 'landing':
        root.MindCarePagesAuth.renderLanding(view, navigate);
        break;
      case 'login':
        root.MindCarePagesAuth.renderLogin(view, navigate);
        break;
      case 'profile':
        root.MindCarePagesAuth.renderProfile(view, navigate);
        break;
      case 'dashboard':
        await root.MindCarePagesStudent.renderDashboard(view, navigate);
        break;
      case 'self-check':
        await root.MindCarePagesStudent.renderSelfCheck(view);
        break;
      case 'mood':
        await root.MindCarePagesStudent.renderMood(view);
        break;
      case 'breathing':
        root.MindCarePagesStudent.renderBreathing(view);
        break;
      case 'resources':
        await root.MindCarePagesStudent.renderResources(view);
        break;
      case 'booking':
        await root.MindCarePagesStudent.renderBooking(view);
        break;
      case 'urgent':
        await root.MindCarePagesStudent.renderUrgent(view);
        break;
      case 'safety-plan':
        await root.MindCarePagesStudent.renderSafetyPlan(view);
        break;
      case 'privacy':
        await root.MindCarePagesStudent.renderPrivacy(view, navigate);
        break;
      case 'assistant':
        await root.MindCarePagesAssistant.renderAssistant(view);
        break;
      case 'counsellor':
        await root.MindCarePagesStaff.renderCounsellor(view);
        break;
      case 'admin':
        await root.MindCarePagesStaff.renderAdmin(view);
        break;
      default:
        root.MindCarePagesAuth.renderLanding(view, navigate);
    }
  }

  function navigate(nextRoute) {
    const target = resolveRoute(nextRoute);
    root.MindCareState.state.route = target;
    if (root.location.hash !== `#/${target}`) {
      root.location.hash = `#/${target}`;
    }
    return renderCurrentView();
  }

  async function initApp() {
    const { state, setLang, setTheme, setToken } = root.MindCareState;
    const { apiFetch } = root.MindCareApi;
    const doc = root.document;

    setLang(state.lang);
    setTheme(state.theme);

    // Load public config (helplines + integration flags)
    try {
      state.publicConfig = await apiFetch('/api/config/public');
    } catch (_err) {
      state.publicConfig = null;
    }

    // Restore session if JWT exists
    if (state.token) {
      try {
        const me = await apiFetch('/api/auth/me');
        state.user = me.user;
      } catch (_err) {
        setToken('');
        state.user = null;
      }
    }

    // Wire global persistent UI controls (no inline handlers)
    doc.getElementById('lang-select').addEventListener('change', (e) => {
      const target = /** @type {HTMLSelectElement | null} */ (e.target);
      if (target) setLang(target.value);
      renderCurrentView();
    });

    doc.getElementById('theme-toggle-btn').addEventListener('click', () => {
      setTheme(state.theme === 'dark' ? 'light' : 'dark');
      root.MindCareComponents.renderChrome();
    });

    doc.getElementById('emergency-open-btn').addEventListener('click', () => {
      root.MindCareComponents.openEmergencyModal();
    });

    doc.getElementById('emergency-close-btn').addEventListener('click', () => {
      root.MindCareComponents.closeEmergencyModal();
    });

    doc.getElementById('brand-home-btn').addEventListener('click', () => {
      navigate(state.user ? (state.user.role === 'student' ? 'dashboard' : state.user.role) : 'landing');
    });

    doc.addEventListener('click', (e) => {
      const target = /** @type {HTMLElement | null} */ (e.target);
      if (!target || typeof target.closest !== 'function') return;
      const navTarget = target.closest('[data-nav-route]');
      if (navTarget) {
        navigate(navTarget.getAttribute('data-nav-route'));
        return;
      }
      const actionTarget = target.closest('[data-action="logout"]');
      if (actionTarget) {
        setToken('');
        state.user = null;
        navigate('login');
      }
    });

    root.addEventListener('hashchange', () => {
      const hashRoute = (root.location.hash || '').replace(/^#\/?/, '') || 'login';
      state.route = hashRoute;
      renderCurrentView();
    });

    const initialHash = (root.location.hash || '').replace(/^#\/?/, '');
    if (initialHash) {
      state.route = initialHash;
    } else if (root.location.pathname === '/reset-password') {
      state.route = 'login';
    } else if (state.user) {
      state.route = state.user.role === 'student' ? 'dashboard' : state.user.role;
    } else {
      state.route = 'login';
    }

    await renderCurrentView();
  }

  root.MindCareApp = { initApp, navigate, renderCurrentView };

  if (root.document.readyState === 'loading') {
    root.document.addEventListener('DOMContentLoaded', () => {
      initApp();
    });
  } else {
    initApp();
  }
})(window);
