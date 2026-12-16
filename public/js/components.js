(function (root) {
  function getNavItems(user) {
    if (!user) {
      return [
        { route: 'login', labelKey: 'nav.login' },
        { route: 'landing', labelKey: 'nav.landing' },
        { route: 'resources', labelKey: 'nav.resources' },
        { route: 'breathing', labelKey: 'nav.breathing' }
      ];
    }

    if (user.role === 'counsellor') {
      return [
        { route: 'counsellor', labelKey: 'nav.counsellor' },
        { route: 'resources', labelKey: 'nav.resources' },
        { route: 'profile', labelKey: 'nav.profile' }
      ];
    }

    if (user.role === 'admin') {
      return [
        { route: 'admin', labelKey: 'nav.admin' },
        { route: 'resources', labelKey: 'nav.resources' },
        { route: 'profile', labelKey: 'nav.profile' }
      ];
    }

    return [
      { route: 'dashboard', labelKey: 'nav.dashboard' },
      { route: 'self-check', labelKey: 'nav.selfCheck' },
      { route: 'mood', labelKey: 'nav.mood' },
      { route: 'assistant', labelKey: 'nav.assistant' },
      { route: 'booking', labelKey: 'nav.booking' },
      { route: 'urgent', labelKey: 'nav.urgent' },
      { route: 'safety-plan', labelKey: 'nav.safetyPlan' },
      { route: 'breathing', labelKey: 'nav.breathing' },
      { route: 'resources', labelKey: 'nav.resources' },
      { route: 'privacy', labelKey: 'nav.privacy' },
      { route: 'profile', labelKey: 'nav.profile' }
    ];
  }

  function renderChrome() {
    const { state, t, escapeHtml } = root.MindCareState;
    const doc = root.document;

    const isLoginScreen = state.route === 'login' && !state.user;
    if (doc.body) {
      doc.body.classList.toggle('is-login-screen', isLoginScreen);
    }

    // Move top controls into floating corner pill during full-screen login,
    // or back into header bar on all other pages so IDs remain unique & wired.
    const topControlsSlot = doc.getElementById('top-controls-slot');
    const floatingBar = doc.getElementById('login-floating-bar');
    const headerBar = doc.querySelector('.top-bar-inner');

    if (floatingBar && topControlsSlot && headerBar) {
      if (isLoginScreen) {
        if (topControlsSlot.parentNode !== floatingBar) {
          floatingBar.appendChild(topControlsSlot);
        }
        let resLink = /** @type {HTMLButtonElement | null} */ (
          floatingBar.querySelector('[data-nav-route="resources"]')
        );
        if (!resLink) {
          resLink = doc.createElement('button');
          resLink.type = 'button';
          resLink.className = 'btn btn-ghost btn-sm';
          resLink.setAttribute('data-nav-route', 'resources');
          floatingBar.insertBefore(resLink, topControlsSlot);
        }
        resLink.textContent = t('nav.resources');
        floatingBar.classList.remove('hidden');
      } else {
        floatingBar.classList.add('hidden');
        const extraRes = floatingBar.querySelector('[data-nav-route="resources"]');
        if (extraRes) extraRes.remove();
        if (topControlsSlot.parentNode !== headerBar) {
          headerBar.appendChild(topControlsSlot);
        }
      }
    }

    const skip = doc.getElementById('skip-link');
    if (skip) skip.textContent = t('app.skipToContent');
    const brandTitle = doc.getElementById('brand-title');
    if (brandTitle) brandTitle.textContent = t('app.title');
    const brandSub = doc.getElementById('brand-subtitle');
    if (brandSub) brandSub.textContent = t('app.subtitle');
    const langSelect = /** @type {HTMLSelectElement | null} */ (doc.getElementById('lang-select'));
    if (langSelect) langSelect.value = state.lang;
    const langLabel = doc.getElementById('lang-label');
    if (langLabel) langLabel.textContent = t('app.languageLabel');

    const themeBtn = doc.getElementById('theme-toggle-btn');
    if (themeBtn) {
      themeBtn.textContent = state.theme === 'dark' ? t('app.themeLight') : t('app.themeDark');
      themeBtn.setAttribute('aria-pressed', String(state.theme === 'dark'));
    }

    const emergencyBtn = doc.getElementById('emergency-open-btn');
    if (emergencyBtn) emergencyBtn.textContent = t('app.helplinesBtn');

    const modalTitle = doc.getElementById('emergency-modal-title');
    if (modalTitle) modalTitle.textContent = t('helpline.modalTitle');

    const items = getNavItems(state.user);
    const navHtml = items
      .map((item) => {
        const active = state.route === item.route ? ' active' : '';
        return `<button type="button" class="nav-pill${active}" data-nav-route="${item.route}">${escapeHtml(
          t(item.labelKey)
        )}</button>`;
      })
      .join('');

    const logoutBtn = state.user
      ? `<button type="button" class="nav-pill" data-action="logout">${escapeHtml(
          t('app.logout')
        )}</button>`
      : '';

    const desktopNav = doc.getElementById('desktop-nav');
    const mobileNav = doc.getElementById('mobile-nav');
    if (desktopNav) desktopNav.innerHTML = navHtml + logoutBtn;
    if (mobileNav) mobileNav.innerHTML = navHtml + logoutBtn;
  }

  function renderHelplinesBlock(helplines) {
    const { t, escapeHtml, state } = root.MindCareState;
    const h = helplines || (state.publicConfig && state.publicConfig.helplines);
    if (!h) {
      return `<div class="banner banner-danger">
        <strong>112</strong> — ${escapeHtml(t('helpline.india112.name'))}<br/>
        <strong>14416</strong> — ${escapeHtml(t('helpline.teleManas.name'))}
      </div>`;
    }

    const cards = [
      {
        name: t(h.emergencyServices.nameKey),
        number: h.emergencyServices.number,
        hours: h.emergencyServices.hours,
        desc: t(h.emergencyServices.descriptionKey)
      },
      ...h.mentalHealthHelplines.map((item) => ({
        name: t(item.nameKey),
        number: item.altNumber ? `${item.number} / ${item.altNumber}` : item.number,
        hours: item.hours,
        desc: t(item.descriptionKey)
      })),
      {
        name: t(h.campusSupport.nameKey),
        number: h.campusSupport.number,
        hours: h.campusSupport.hours,
        desc: ''
      }
    ];

    return `
      <div class="list-stack">
        <div class="banner banner-warn">${escapeHtml(t('helpline.verifyNote'))}</div>
        ${cards
          .map(
            (c) => `
          <div class="list-item">
            <div class="card-header" style="margin-bottom:0">
              <strong>${escapeHtml(c.name)}</strong>
              <span class="badge badge-danger">${escapeHtml(c.number)}</span>
            </div>
            ${c.desc ? `<div class="muted">${escapeHtml(c.desc)}</div>` : ''}
            <small class="muted">${escapeHtml(c.hours)}</small>
          </div>`
          )
          .join('')}
      </div>
    `;
  }

  function openEmergencyModal() {
    const doc = root.document;
    const modal = doc.getElementById('emergency-modal');
    const body = doc.getElementById('emergency-modal-body');
    if (!modal || !body) return;
    body.innerHTML = renderHelplinesBlock();
    modal.classList.remove('hidden');
  }

  function closeEmergencyModal() {
    const modal = root.document.getElementById('emergency-modal');
    if (modal) modal.classList.add('hidden');
  }

  root.MindCareComponents = {
    getNavItems,
    renderChrome,
    renderHelplinesBlock,
    openEmergencyModal,
    closeEmergencyModal
  };
})(window);
