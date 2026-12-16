(function (root) {
  const SCENE_SVG = `
    <svg class="auth-scene-art" viewBox="0 0 1200 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#c6d6e1"/>
          <stop offset="55%" stop-color="#9cb5c5"/>
          <stop offset="100%" stop-color="#698596"/>
        </linearGradient>
        <linearGradient id="mistGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="rgba(226,236,243,0.05)"/>
          <stop offset="100%" stop-color="rgba(226,236,243,0.45)"/>
        </linearGradient>
      </defs>
      <rect width="1200" height="720" fill="url(#skyGrad)"/>
      <!-- Distant misty mountains -->
      <path d="M0 440 L170 210 L320 340 L510 180 L710 360 L920 220 L1100 320 L1200 260 L1200 720 L0 720 Z" fill="#8ca6b6" opacity="0.72"/>
      <path d="M0 490 L220 320 L420 420 L650 260 L870 390 L1050 280 L1200 370 L1200 720 L0 720 Z" fill="#6d8a9c" opacity="0.8"/>
      <rect y="360" width="1200" height="220" fill="url(#mistGrad)"/>
      <!-- Central silhouette canopy tree behind the glass card -->
      <g fill="#152632" opacity="0.9">
        <rect x="560" y="250" width="52" height="390" rx="14"/>
        <path d="M565 290 L460 190 L485 180 L578 265 Z"/>
        <path d="M602 275 L710 175 L730 190 L608 300 Z"/>
        <circle cx="420" cy="180" r="88"/>
        <circle cx="515" cy="125" r="108"/>
        <circle cx="625" cy="120" r="112"/>
        <circle cx="725" cy="185" r="90"/>
        <circle cx="330" cy="240" r="76"/>
        <circle cx="790" cy="250" r="74"/>
        <ellipse cx="575" cy="180" rx="235" ry="95"/>
      </g>
      <!-- Secondary trees & hills -->
      <path d="M0 575 Q280 515 580 565 T1200 545 L1200 720 L0 720 Z" fill="#3c5666"/>
      <g fill="#2d4654" opacity="0.85">
        <rect x="195" y="470" width="10" height="80"/>
        <ellipse cx="200" cy="465" rx="68" ry="24"/>
        <rect x="975" y="455" width="12" height="90"/>
        <ellipse cx="981" cy="450" rx="76" ry="26"/>
        <rect x="855" y="485" width="8" height="65"/>
        <ellipse cx="859" cy="482" rx="48" ry="18"/>
      </g>
      <!-- Foreground calm hill & gentle botanicals -->
      <path d="M0 625 Q340 570 670 615 T1200 590 L1200 720 L0 720 Z" fill="#182b37"/>
      <g fill="#0f1d26">
        <circle cx="95" cy="685" r="46"/>
        <circle cx="170" cy="698" r="34"/>
        <circle cx="1060" cy="682" r="48"/>
        <circle cx="1140" cy="694" r="38"/>
      </g>
    </svg>
  `;

  const USER_ICON = `
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="12" cy="8" r="4"/>
      <path d="M4 20c1.8-4 14.2-4 16 0"/>
    </svg>
  `;

  const LOCK_ICON = `
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect x="5" y="11" width="14" height="9" rx="2"/>
      <path d="M8 11V7a4 4 0 0 1 8 0v4"/>
    </svg>
  `;

  const EYE_ICON = `
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M2 12s3.8-6 10-6 10 6 10 6-3.8 6-10 6-10-6-10-6z"/>
      <circle cx="12" cy="12" r="2.6"/>
    </svg>
  `;

  function renderLanding(container) {
    const { t, escapeHtml, state } = root.MindCareState;
    container.innerHTML = `
      <section class="card glass-surface">
        <span class="badge badge-mint">${escapeHtml(t('app.subtitle'))}</span>
        <h1 style="margin-top:10px">${escapeHtml(t('landing.heroTitle'))}</h1>
        <p class="muted">${escapeHtml(t('landing.heroDesc'))}</p>
        <div class="btn-row" style="margin-top:14px">
          <button type="button" class="btn btn-primary" data-nav-route="${
            state.user ? (state.user.role === 'student' ? 'dashboard' : state.user.role) : 'login'
          }">${escapeHtml(t('landing.ctaStart'))}</button>
          <button type="button" class="btn btn-secondary" data-nav-route="resources">${escapeHtml(
            t('landing.ctaResources')
          )}</button>
          <button type="button" class="btn btn-ghost" data-nav-route="breathing">${escapeHtml(
            t('landing.ctaBreathing')
          )}</button>
        </div>
      </section>

      <section class="banner banner-mint">
        <strong>${escapeHtml(t('landing.privacyPromiseTitle'))}</strong>
        <p style="margin:6px 0 0">${escapeHtml(t('landing.privacyPromiseBody'))}</p>
      </section>

      <section class="grid grid-3">
        <article class="card glass-surface">
          <h2>${escapeHtml(t('landing.featureChecks'))}</h2>
          <p class="muted">${escapeHtml(t('landing.featureChecksDesc'))}</p>
        </article>
        <article class="card glass-surface">
          <h2>${escapeHtml(t('landing.featureMoods'))}</h2>
          <p class="muted">${escapeHtml(t('landing.featureMoodsDesc'))}</p>
        </article>
        <article class="card glass-surface">
          <h2>${escapeHtml(t('landing.featureBooking'))}</h2>
          <p class="muted">${escapeHtml(t('landing.featureBookingDesc'))}</p>
        </article>
      </section>
    `;
  }

  function wireFloatingChips(scope) {
    scope.querySelectorAll('.auth-pill-field').forEach((field) => {
      const input = field.querySelector('input');
      if (!input) return;
      const sync = () => {
        field.classList.toggle('has-value', input.value.trim().length > 0);
      };
      sync();
      input.addEventListener('input', sync);
      input.addEventListener('change', sync);
    });
  }

  function renderLogin(container, navigate) {
    const { t, escapeHtml, state, showToast, setToken } = root.MindCareState;
    const { apiFetch } = root.MindCareApi;
    let activeTab = 'login';
    let inlineError = '';
    let showPassword = false;

    const smtpConfigured = Boolean(
      state.publicConfig &&
        state.publicConfig.integrations &&
        state.publicConfig.integrations.smtpConfigured
    );

    const urlParams = new URLSearchParams(root.location.search || '');
    const resetTokenFromUrl = urlParams.get('token') || '';
    if (resetTokenFromUrl) activeTab = 'forgot';

    function setError(msg) {
      inlineError = msg || '';
      const box = container.querySelector('#auth-inline-error');
      if (box) {
        if (inlineError) {
          box.textContent = inlineError;
          box.classList.remove('hidden');
        } else {
          box.textContent = '';
          box.classList.add('hidden');
        }
      }
      if (inlineError) showToast(inlineError, true);
    }

    function draw() {
      const headingKey =
        activeTab === 'register'
          ? 'auth.registerHeading'
          : activeTab === 'forgot'
            ? 'auth.forgotHeading'
            : 'auth.loginHeading';

      container.innerHTML = `
        <section class="auth-scene" aria-label="${escapeHtml(t(headingKey))}">
          ${SCENE_SVG}
          <div class="auth-glass-card">
            <div class="auth-notch-wrap">
              <div class="auth-notch-pill">${escapeHtml(t(headingKey))}</div>
            </div>

            <div id="auth-inline-error" class="auth-error-box${inlineError ? '' : ' hidden'}" role="alert">
              ${escapeHtml(inlineError)}
            </div>

            ${
              activeTab === 'login'
                ? `
              <form id="login-form" novalidate>
                <div class="auth-pill-field">
                  <label class="sr-only" for="login-email">${escapeHtml(t('auth.mailId'))}</label>
                  <span class="auth-floating-chip">${escapeHtml(t('auth.mailId'))}</span>
                  <input
                    id="login-email"
                    class="auth-pill-input"
                    type="email"
                    autocomplete="email"
                    placeholder="${escapeHtml(t('auth.mailId'))}"
                    required
                  />
                  <span class="auth-input-icon">${USER_ICON}</span>
                </div>

                <div class="auth-pill-field">
                  <label class="sr-only" for="login-password">${escapeHtml(t('auth.password'))}</label>
                  <span class="auth-floating-chip">${escapeHtml(t('auth.password'))}</span>
                  <input
                    id="login-password"
                    class="auth-pill-input"
                    type="${showPassword ? 'text' : 'password'}"
                    autocomplete="current-password"
                    placeholder="${escapeHtml(t('auth.password'))}"
                    required
                  />
                  <button
                    type="button"
                    id="toggle-login-pw"
                    class="auth-input-icon"
                    aria-label="${escapeHtml(showPassword ? t('auth.hidePassword') : t('auth.showPassword'))}"
                  >${showPassword ? EYE_ICON : LOCK_ICON}</button>
                </div>

                <div class="auth-meta-row">
                  <label class="auth-remember-label" for="login-remember">
                    <input id="login-remember" type="checkbox" checked />
                    <span>${escapeHtml(t('auth.rememberMe'))}</span>
                  </label>
                  <button type="button" class="auth-link-btn" data-auth-tab="forgot">
                    ${escapeHtml(t('auth.forgotLink'))}
                  </button>
                </div>

                <button type="submit" id="login-submit-btn" class="auth-pill-cta">
                  ${escapeHtml(t('auth.loginHeading'))}
                </button>
              </form>

              <div class="auth-switch-row">
                <span>${escapeHtml(t('auth.noAccount'))}</span>
                <button type="button" class="auth-link-btn" data-auth-tab="register">
                  ${escapeHtml(t('auth.registerLink'))}
                </button>
              </div>
            `
                : activeTab === 'register'
                  ? `
              <p style="margin:0 0 14px;font-size:0.84rem;color:#e2e8f0">${escapeHtml(t('auth.staffNote'))}</p>
              <form id="register-form" novalidate>
                <div class="auth-pill-field">
                  <label class="sr-only" for="reg-name">${escapeHtml(t('auth.name'))}</label>
                  <span class="auth-floating-chip">${escapeHtml(t('auth.name'))}</span>
                  <input id="reg-name" class="auth-pill-input" type="text" placeholder="${escapeHtml(t('auth.name'))}" required />
                  <span class="auth-input-icon">${USER_ICON}</span>
                </div>

                <div class="auth-pill-field">
                  <label class="sr-only" for="reg-email">${escapeHtml(t('auth.mailId'))}</label>
                  <span class="auth-floating-chip">${escapeHtml(t('auth.mailId'))}</span>
                  <input id="reg-email" class="auth-pill-input" type="email" autocomplete="email" placeholder="${escapeHtml(t('auth.mailId'))}" required />
                  <span class="auth-input-icon">${USER_ICON}</span>
                </div>

                <div class="auth-pill-field">
                  <label class="sr-only" for="reg-password">${escapeHtml(t('auth.password'))}</label>
                  <span class="auth-floating-chip">${escapeHtml(t('auth.password'))}</span>
                  <input id="reg-password" class="auth-pill-input" type="password" minlength="8" autocomplete="new-password" placeholder="${escapeHtml(t('auth.password'))}" required />
                  <span class="auth-input-icon">${LOCK_ICON}</span>
                </div>

                <div class="grid grid-2" style="margin-bottom:14px">
                  <div class="auth-pill-field" style="margin-bottom:0">
                    <label class="sr-only" for="reg-dept">${escapeHtml(t('auth.department'))}</label>
                    <span class="auth-floating-chip">${escapeHtml(t('auth.department'))}</span>
                    <input id="reg-dept" class="auth-pill-input" type="text" value="Computer Science" placeholder="${escapeHtml(t('auth.department'))}" />
                  </div>
                  <div>
                    <label class="sr-only" for="reg-year">${escapeHtml(t('auth.yearOfStudy'))}</label>
                    <select id="reg-year" class="auth-sub-select">
                      <option value="1">1</option>
                      <option value="2">2</option>
                      <option value="3">3</option>
                      <option value="4" selected>4</option>
                      <option value="PG">PG</option>
                    </select>
                  </div>
                </div>

                <label class="checkbox-row" for="reg-consent">
                  <input id="reg-consent" type="checkbox" />
                  <span>${escapeHtml(t('auth.consentLabel'))}</span>
                </label>

                <button type="submit" class="auth-pill-cta">${escapeHtml(t('auth.registerBtn'))}</button>
              </form>

              <div class="auth-switch-row">
                <span>${escapeHtml(t('auth.haveAccount'))}</span>
                <button type="button" class="auth-link-btn" data-auth-tab="login">
                  ${escapeHtml(t('auth.loginLink'))}
                </button>
              </div>
            `
                  : `
              ${
                !smtpConfigured
                  ? `<div class="banner banner-warn" style="margin-bottom:14px;color:#161b26">${escapeHtml(
                      t('auth.smtpUnavailable')
                    )}</div>`
                  : ''
              }
              <form id="forgot-form" style="margin-bottom:14px" novalidate>
                <div class="auth-pill-field">
                  <label class="sr-only" for="forgot-email">${escapeHtml(t('auth.mailId'))}</label>
                  <span class="auth-floating-chip">${escapeHtml(t('auth.mailId'))}</span>
                  <input id="forgot-email" class="auth-pill-input" type="email" placeholder="${escapeHtml(t('auth.mailId'))}" required />
                  <span class="auth-input-icon">${USER_ICON}</span>
                </div>
                <button type="submit" class="auth-pill-cta" ${!smtpConfigured ? 'disabled' : ''}>
                  ${escapeHtml(t('auth.forgotBtn'))}
                </button>
              </form>

              <form id="reset-form" novalidate>
                <div class="auth-pill-field">
                  <label class="sr-only" for="reset-token">${escapeHtml(t('auth.resetTokenLabel'))}</label>
                  <span class="auth-floating-chip">${escapeHtml(t('auth.resetTokenLabel'))}</span>
                  <input id="reset-token" class="auth-pill-input" type="text" value="${escapeHtml(resetTokenFromUrl)}" placeholder="${escapeHtml(t('auth.resetTokenLabel'))}" required />
                </div>
                <div class="auth-pill-field">
                  <label class="sr-only" for="reset-password">${escapeHtml(t('auth.newPassword'))}</label>
                  <span class="auth-floating-chip">${escapeHtml(t('auth.newPassword'))}</span>
                  <input id="reset-password" class="auth-pill-input" type="password" minlength="8" placeholder="${escapeHtml(t('auth.newPassword'))}" required />
                  <span class="auth-input-icon">${LOCK_ICON}</span>
                </div>
                <button type="submit" class="auth-pill-cta">${escapeHtml(t('auth.resetConfirmBtn'))}</button>
              </form>

              <div class="auth-switch-row">
                <span>${escapeHtml(t('auth.haveAccount'))}</span>
                <button type="button" class="auth-link-btn" data-auth-tab="login">
                  ${escapeHtml(t('auth.loginLink'))}
                </button>
              </div>
            `
            }
          </div>
        </section>
      `;

      wireFloatingChips(container);

      container.querySelectorAll('[data-auth-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeTab = btn.getAttribute('data-auth-tab');
          inlineError = '';
          draw();
        });
      });

      const togglePwBtn = container.querySelector('#toggle-login-pw');
      if (togglePwBtn) {
        togglePwBtn.addEventListener('click', () => {
          const emailVal = container.querySelector('#login-email').value;
          const pwVal = container.querySelector('#login-password').value;
          const remVal = container.querySelector('#login-remember').checked;
          showPassword = !showPassword;
          draw();
          container.querySelector('#login-email').value = emailVal;
          container.querySelector('#login-password').value = pwVal;
          container.querySelector('#login-remember').checked = remVal;
          wireFloatingChips(container);
        });
      }

      const loginForm = container.querySelector('#login-form');
      if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
          e.preventDefault();
          setError('');
          const email = loginForm.querySelector('#login-email').value.trim();
          const password = loginForm.querySelector('#login-password').value;
          const rememberMe = loginForm.querySelector('#login-remember').checked;

          if (!email || !password) {
            setError(t('validation.required'));
            return;
          }
          const btn = loginForm.querySelector('#login-submit-btn');
          btn.disabled = true;
          try {
            const data = await apiFetch('/api/auth/login', {
              method: 'POST',
              body: { email, password, rememberMe }
            });
            setToken(data.token, rememberMe);
            state.user = data.user;
            showToast(t('msg.saved'));
            if (data.user.role === 'counsellor') navigate('counsellor');
            else if (data.user.role === 'admin') navigate('admin');
            else navigate('dashboard');
          } catch (err) {
            btn.disabled = false;
            setError(err.message);
          }
        });
      }

      const regForm = container.querySelector('#register-form');
      if (regForm) {
        regForm.addEventListener('submit', async (e) => {
          e.preventDefault();
          setError('');
          const name = regForm.querySelector('#reg-name').value.trim();
          const email = regForm.querySelector('#reg-email').value.trim();
          const password = regForm.querySelector('#reg-password').value;
          const department = regForm.querySelector('#reg-dept').value.trim();
          const yearOfStudy = regForm.querySelector('#reg-year').value;
          const consentAccepted = regForm.querySelector('#reg-consent').checked;

          if (!name || !email) {
            setError(t('validation.required'));
            return;
          }
          if (password.length < 8) {
            setError(t('validation.passwordLength'));
            return;
          }
          if (!consentAccepted) {
            setError(t('validation.consentRequired'));
            return;
          }

          try {
            const data = await apiFetch('/api/auth/register', {
              method: 'POST',
              body: {
                name,
                email,
                password,
                department,
                yearOfStudy,
                preferredLanguage: state.lang,
                consentAccepted: true
              }
            });
            setToken(data.token, true);
            state.user = data.user;
            showToast(t('msg.saved'));
            navigate('dashboard');
          } catch (err) {
            setError(err.message);
          }
        });
      }

      const forgotForm = container.querySelector('#forgot-form');
      if (forgotForm) {
        forgotForm.addEventListener('submit', async (e) => {
          e.preventDefault();
          setError('');
          const email = forgotForm.querySelector('#forgot-email').value.trim();
          if (!email) {
            setError(t('validation.email'));
            return;
          }
          try {
            const res = await apiFetch('/api/auth/forgot-password', {
              method: 'POST',
              body: { email }
            });
            showToast(res.message || t('auth.forgotSuccess'));
          } catch (err) {
            setError(err.message);
          }
        });
      }

      const resetForm = container.querySelector('#reset-form');
      if (resetForm) {
        resetForm.addEventListener('submit', async (e) => {
          e.preventDefault();
          setError('');
          const token = resetForm.querySelector('#reset-token').value.trim();
          const password = resetForm.querySelector('#reset-password').value;
          if (!token || password.length < 8) {
            setError(t('validation.passwordLength'));
            return;
          }
          try {
            await apiFetch('/api/auth/reset-password', {
              method: 'POST',
              body: { token, password }
            });
            showToast(t('auth.resetSuccess'));
            activeTab = 'login';
            inlineError = '';
            draw();
          } catch (err) {
            setError(err.message);
          }
        });
      }
    }

    draw();
  }

  function renderProfile(container) {
    const { state, t, escapeHtml, showToast, setLang } = root.MindCareState;
    const { apiFetch } = root.MindCareApi;
    const u = state.user;
    if (!u) return;

    container.innerHTML = `
      <section class="card glass-surface">
        <div class="card-header">
          <div>
            <h1>${escapeHtml(t('profile.title'))}</h1>
            <span class="badge">${escapeHtml(t(`role.${u.role}`))}</span>
          </div>
        </div>
        <form id="profile-form" class="form-stack">
          <div class="grid grid-2">
            <div class="field">
              <label for="prof-name">${escapeHtml(t('auth.name'))}</label>
              <input id="prof-name" type="text" value="${escapeHtml(u.name)}" required />
            </div>
            <div class="field">
              <label for="prof-dept">${escapeHtml(t('auth.department'))}</label>
              <input id="prof-dept" type="text" value="${escapeHtml(u.department || '')}" />
            </div>
            <div class="field">
              <label for="prof-year">${escapeHtml(t('auth.yearOfStudy'))}</label>
              <input id="prof-year" type="text" value="${escapeHtml(u.yearOfStudy || '')}" />
            </div>
            <div class="field">
              <label for="prof-lang">${escapeHtml(t('app.languageLabel'))}</label>
              <select id="prof-lang">
                <option value="en" ${u.preferredLanguage === 'en' ? 'selected' : ''}>English</option>
                <option value="ta" ${u.preferredLanguage === 'ta' ? 'selected' : ''}>தமிழ் (Tamil)</option>
                <option value="hi" ${u.preferredLanguage === 'hi' ? 'selected' : ''}>हिन्दी (Hindi)</option>
              </select>
            </div>
          </div>
          ${
            u.role === 'counsellor'
              ? `
            <div class="grid grid-2">
              <div class="field">
                <label for="prof-spec">${escapeHtml(t('profile.specialization'))}</label>
                <input id="prof-spec" type="text" value="${escapeHtml(u.specialization || '')}" />
              </div>
              <div class="field">
                <label for="prof-hours">${escapeHtml(t('profile.availableHours'))}</label>
                <input id="prof-hours" type="text" value="${escapeHtml(u.availableHours || '')}" />
              </div>
              <div class="field">
                <label for="prof-loc">${escapeHtml(t('profile.officeLocation'))}</label>
                <input id="prof-loc" type="text" value="${escapeHtml(u.officeLocation || '')}" />
              </div>
              <div class="field">
                <label for="prof-bio">${escapeHtml(t('profile.bio'))}</label>
                <input id="prof-bio" type="text" value="${escapeHtml(u.bio || '')}" />
              </div>
            </div>
          `
              : ''
          }
          <button type="submit" class="btn btn-primary">${escapeHtml(t('profile.saveProfile'))}</button>
        </form>
      </section>

      <section class="card glass-surface">
        <h2>${escapeHtml(t('profile.changePassword'))}</h2>
        <form id="pw-form" class="form-stack">
          <div class="grid grid-2">
            <div class="field">
              <label for="pw-current">${escapeHtml(t('auth.currentPassword'))}</label>
              <input id="pw-current" type="password" required />
            </div>
            <div class="field">
              <label for="pw-new">${escapeHtml(t('auth.newPassword'))}</label>
              <input id="pw-new" type="password" minlength="8" required />
            </div>
          </div>
          <button type="submit" class="btn btn-secondary">${escapeHtml(t('profile.changePassword'))}</button>
        </form>
      </section>
    `;

    container.querySelector('#profile-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const body = {
        name: container.querySelector('#prof-name').value.trim(),
        department: container.querySelector('#prof-dept').value.trim(),
        yearOfStudy: container.querySelector('#prof-year').value.trim(),
        preferredLanguage: container.querySelector('#prof-lang').value
      };
      if (u.role === 'counsellor') {
        body.specialization = container.querySelector('#prof-spec').value.trim();
        body.availableHours = container.querySelector('#prof-hours').value.trim();
        body.officeLocation = container.querySelector('#prof-loc').value.trim();
        body.bio = container.querySelector('#prof-bio').value.trim();
      }
      try {
        const res = await apiFetch('/api/auth/profile', { method: 'PATCH', body });
        state.user = res.user;
        setLang(res.user.preferredLanguage);
        root.MindCareComponents.renderChrome();
        showToast(t('msg.saved'));
      } catch (err) {
        showToast(err.message, true);
      }
    });

    container.querySelector('#pw-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const currentPassword = container.querySelector('#pw-current').value;
      const newPassword = container.querySelector('#pw-new').value;
      if (!currentPassword || newPassword.length < 8) {
        showToast(t('validation.passwordLength'), true);
        return;
      }
      try {
        await apiFetch('/api/auth/change-password', {
          method: 'POST',
          body: { currentPassword, newPassword }
        });
        container.querySelector('#pw-form').reset();
        showToast(t('msg.saved'));
      } catch (err) {
        showToast(err.message, true);
      }
    });
  }

  root.MindCarePagesAuth = { renderLanding, renderLogin, renderProfile };
})(window);
