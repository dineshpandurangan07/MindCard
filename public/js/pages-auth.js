(function (root) {
  const SCENE_SVG = `
    <svg class="auth-scene-art" viewBox="0 0 1200 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#c3d3de"/>
          <stop offset="52%" stop-color="#9cb5c4"/>
          <stop offset="100%" stop-color="#6c899a"/>
        </linearGradient>
        <linearGradient id="mistGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="rgba(220,232,240,0.06)"/>
          <stop offset="100%" stop-color="rgba(220,232,240,0.48)"/>
        </linearGradient>
      </defs>
      <rect width="1200" height="720" fill="url(#skyGrad)"/>
      <!-- Distant misty mountains -->
      <path d="M0 430 L165 225 L315 350 L505 185 L715 355 L915 215 L1100 325 L1200 250 L1200 720 L0 720 Z" fill="#8ca6b6" opacity="0.72"/>
      <path d="M0 495 L220 330 L430 430 L660 265 L865 395 L1065 290 L1200 375 L1200 720 L0 720 Z" fill="#6b899b" opacity="0.84"/>
      <rect y="365" width="1200" height="225" fill="url(#mistGrad)"/>

      <!-- Giant central silhouette canopy tree behind glass card -->
      <g fill="#122430" opacity="0.96">
        <rect x="572" y="255" width="44" height="420" rx="12"/>
        <path d="M575 305 L445 190 L470 176 L588 275 Z"/>
        <path d="M602 285 L725 170 L748 186 L610 315 Z"/>
        <path d="M584 260 L545 135 L575 130 L600 255 Z"/>
        <circle cx="385" cy="175" r="76"/>
        <circle cx="468" cy="128" r="96"/>
        <circle cx="575" cy="108" r="108"/>
        <circle cx="688" cy="122" r="98"/>
        <circle cx="776" cy="178" r="78"/>
        <circle cx="315" cy="238" r="68"/>
        <circle cx="835" cy="235" r="64"/>
        <circle cx="290" cy="298" r="46"/>
        <circle cx="852" cy="292" r="44"/>
        <ellipse cx="585" cy="186" rx="255" ry="96"/>
      </g>

      <!-- Mid-ground hills & flat-topped acacia trees -->
      <path d="M0 578 Q295 512 605 568 T1200 544 L1200 720 L0 720 Z" fill="#466272"/>
      <g fill="#2b4554" opacity="0.9">
        <rect x="218" y="486" width="8" height="62"/>
        <path d="M150 488 Q222 454 294 488 Q222 496 150 488 Z"/>
        <rect x="874" y="492" width="7" height="58"/>
        <path d="M824 494 Q877 464 932 494 Q877 500 824 494 Z"/>
        <rect x="996" y="458" width="10" height="84"/>
        <path d="M918 460 Q1001 420 1084 460 Q1001 470 918 460 Z"/>
      </g>

      <!-- Left & Right Antelope/Deer silhouettes framing the card -->
      <g fill="#122430">
        <!-- Left antelope facing right with curved horns -->
        <path d="M275 720 L292 605 C292 580 302 560 326 542 L344 504 C346 492 340 480 330 470 C314 446 300 412 318 378 C312 406 322 436 338 462 C346 452 356 430 368 412 C372 406 364 432 356 458 L382 472 C394 478 392 488 378 492 L360 494 L356 544 C378 564 388 594 388 632 L392 720 Z"/>
        <!-- Right antelope facing slightly left -->
        <path d="M748 720 L744 635 C744 592 756 565 776 546 L776 496 L758 490 C748 486 748 476 760 470 L784 456 C776 430 770 404 776 410 C786 426 794 448 802 460 C818 434 826 404 820 376 C838 410 824 444 808 468 C800 480 794 492 798 504 L816 544 C844 568 854 600 854 646 L854 720 Z"/>
      </g>

      <!-- Foreground dark ridge & botanical foliage -->
      <path d="M0 628 Q350 572 680 618 T1200 592 L1200 720 L0 720 Z" fill="#182b37"/>
      <g fill="#0c1a23">
        <path d="M0 720 L0 645 Q45 615 72 652 Q98 618 135 660 Q180 632 225 680 L255 720 Z"/>
        <path d="M965 720 L995 665 Q1038 625 1072 662 Q1115 615 1158 652 L1200 630 L1200 720 Z"/>
        <circle cx="655" cy="656" r="18" opacity="0.55"/>
        <rect x="653" y="672" width="4" height="48" opacity="0.7"/>
        <circle cx="715" cy="672" r="14" opacity="0.5"/>
        <rect x="713" y="684" width="3" height="36" opacity="0.7"/>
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
