(function (root) {
  const MOODS = ['joyful', 'calm', 'okay', 'tired', 'anxious', 'sad', 'overwhelmed'];

  async function renderDashboard(container, navigate) {
    const { state, t, escapeHtml, formatDate, showToast } = root.MindCareState;
    const { apiFetch } = root.MindCareApi;

    container.innerHTML = `<section class="card glass-surface"><p>${escapeHtml(t('app.loading'))}</p></section>`;
    try {
      const data = await apiFetch('/api/student/dashboard');
      const todayMoodText = data.todayMood
        ? `${t(`mood.${data.todayMood.mood}`)} (${formatDate(data.todayMood.entryDate, true)})`
        : t('dashboard.noMoodToday');

      const nextApptText = data.nextAppointment
        ? `${data.nextAppointment.counsellorId ? data.nextAppointment.counsellorId.name : ''} — ${formatDate(
            data.nextAppointment.scheduledFor,
            true
          )} (${t(`status.${data.nextAppointment.status}`)})`
        : t('dashboard.noAppointment');

      container.innerHTML = `
        <section class="card glass-surface">
          <span class="badge badge-mint">${escapeHtml(t('role.student'))}</span>
          <h1 style="margin-top:8px">${escapeHtml(t('dashboard.greeting', { name: data.greetingName || state.user.name }))}</h1>
          <div class="banner banner-mint" style="margin-top:12px">
            <strong>${escapeHtml(t('dashboard.suggestedTitle'))}:</strong>
            <span>${escapeHtml(t(data.suggestedNextStepKey || 'dashboard.suggest.mood'))}</span>
          </div>
        </section>

        <section class="grid grid-2">
          <article class="card glass-surface">
            <h2>${escapeHtml(t('dashboard.todayMood'))}</h2>
            <p class="muted">${escapeHtml(todayMoodText)}</p>
            <button type="button" class="btn btn-primary btn-sm" data-nav-route="mood">${escapeHtml(
              t('dashboard.logMoodNow')
            )}</button>
          </article>
          <article class="card glass-surface">
            <h2>${escapeHtml(t('dashboard.nextAppointment'))}</h2>
            <p class="muted">${escapeHtml(nextApptText)}</p>
            <button type="button" class="btn btn-secondary btn-sm" data-nav-route="booking">${escapeHtml(
              t('dashboard.bookSession')
            )}</button>
          </article>
        </section>

        <section class="card glass-surface">
          <h2>${escapeHtml(t('dashboard.quickActions'))}</h2>
          <div class="btn-row" style="margin-top:10px">
            <button type="button" class="btn btn-primary" data-nav-route="self-check">${escapeHtml(
              t('nav.selfCheck')
            )}</button>
            <button type="button" class="btn btn-mint" data-nav-route="breathing">${escapeHtml(
              t('nav.breathing')
            )}</button>
            <button type="button" class="btn btn-secondary" data-nav-route="assistant">${escapeHtml(
              t('nav.assistant')
            )}</button>
            <button type="button" class="btn btn-ghost" data-nav-route="safety-plan">${escapeHtml(
              t('nav.safetyPlan')
            )}</button>
            <button type="button" class="btn btn-danger" data-nav-route="urgent">${escapeHtml(
              t('nav.urgent')
            )}</button>
          </div>
        </section>
      `;
    } catch (err) {
      showToast(err.message, true);
      container.innerHTML = `<section class="card glass-surface"><p>${escapeHtml(err.message)}</p></section>`;
    }
  }

  async function renderSelfCheck(container) {
    const { state, t, escapeHtml, formatDate, showToast } = root.MindCareState;
    const { apiFetch } = root.MindCareApi;

    container.innerHTML = `<section class="card glass-surface"><p>${escapeHtml(t('app.loading'))}</p></section>`;
    try {
      const [qData, histData] = await Promise.all([
        apiFetch('/api/student/assessments/questions'),
        apiFetch('/api/student/assessments')
      ]);

      let selectedType = 'phq9';
      let lastResult = null;
      let history = histData.assessments || [];

      function draw() {
        const inst = qData.instruments[selectedType];
        const isEnglishLocked = inst.keepEnglishNote && state.lang !== 'en';
        const questions = inst.questions;
        const options = inst.options;

        container.innerHTML = `
          <section class="card glass-surface">
            <h1>${escapeHtml(t('selfCheck.title'))}</h1>
            <div class="banner banner-warn" style="margin:10px 0">${escapeHtml(t('selfCheck.disclaimer'))}</div>

            <div class="btn-row" style="margin:12px 0">
              <button type="button" class="btn ${selectedType === 'phq9' ? 'btn-primary' : 'btn-ghost'}" data-check-type="phq9">${escapeHtml(
                t('selfCheck.phq9Title')
              )}</button>
              <button type="button" class="btn ${selectedType === 'gad7' ? 'btn-primary' : 'btn-ghost'}" data-check-type="gad7">${escapeHtml(
                t('selfCheck.gad7Title')
              )}</button>
              <button type="button" class="btn ${
                selectedType === 'academic_pressure' ? 'btn-primary' : 'btn-ghost'
              }" data-check-type="academic_pressure">${escapeHtml(t('selfCheck.academicTitle'))}</button>
            </div>

            <div style="margin-bottom:12px">
              <span class="badge ${inst.isValidatedInstrument ? 'badge-mint' : 'badge-warn'}">${escapeHtml(
                inst.isValidatedInstrument ? t('selfCheck.validatedBadge') : t('selfCheck.nonValidatedBadge')
              )}</span>
            </div>

            ${
              isEnglishLocked
                ? `<div class="banner" style="margin-bottom:12px">${escapeHtml(t('selfCheck.englishNote'))}</div>`
                : ''
            }

            ${inst.timeframe ? `<p class="muted">${escapeHtml(inst.timeframe)}</p>` : ''}

            <form id="self-check-form" class="form-stack">
              ${questions
                .map((q, idx) => {
                  const qText = typeof q === 'string' ? q : t(q.key);
                  return `
                  <fieldset class="question-card" style="border:1px solid var(--surface-border)">
                    <legend style="font-weight:600">${idx + 1}. ${escapeHtml(qText)}</legend>
                    <div class="option-grid">
                      ${options
                        .map((opt) => {
                          const optText = opt.labelKey ? t(opt.labelKey) : opt.label;
                          const inputId = `q-${selectedType}-${idx}-${opt.value}`;
                          return `
                          <label class="option-label" for="${inputId}">
                            <input id="${inputId}" type="radio" name="q_${idx}" value="${opt.value}" />
                            <span>${escapeHtml(optText)}</span>
                          </label>
                        `;
                        })
                        .join('')}
                    </div>
                  </fieldset>
                `;
                })
                .join('')}

              <label class="checkbox-row" for="check-share-toggle">
                <input id="check-share-toggle" type="checkbox" ${
                  state.user && state.user.privacySettings && state.user.privacySettings.shareAssessmentsWithCounsellor
                    ? 'checked'
                    : ''
                } />
                <span>${escapeHtml(t('selfCheck.shareToggle'))}</span>
              </label>

              <button type="submit" class="btn btn-primary">${escapeHtml(t('selfCheck.submitCheck'))}</button>
            </form>
          </section>

          ${
            lastResult
              ? `
            <section class="card glass-surface" id="check-result-card">
              <h2>${escapeHtml(t('selfCheck.resultTitle'))}</h2>
              <p><strong>${escapeHtml(
                t('selfCheck.scoreLabel', {
                  score: lastResult.assessment.totalScore,
                  max: lastResult.assessment.maxScore
                })
              )}</strong></p>
              <p><span class="badge">${escapeHtml(
                t('selfCheck.severityLabel', { severity: t(`severity.${lastResult.assessment.severity}`) })
              )}</span></p>
              <p class="muted">${escapeHtml(t('selfCheck.disclaimer'))}</p>
              ${
                lastResult.item9Flagged
                  ? `
                <div class="banner banner-danger" style="margin-top:12px">
                  <p style="margin-top:0"><strong>${escapeHtml(t('selfCheck.item9Warning'))}</strong></p>
                  ${root.MindCareComponents.renderHelplinesBlock(lastResult.helplines)}
                  <div class="btn-row" style="margin-top:12px">
                    <button type="button" id="item9-escalate-btn" class="btn btn-danger">${escapeHtml(
                      t('selfCheck.askCounsellorBtn')
                    )}</button>
                  </div>
                </div>
              `
                  : ''
              }
            </section>
          `
              : ''
          }

          <section class="card glass-surface">
            <h2>${escapeHtml(t('selfCheck.historyTitle'))}</h2>
            ${
              history.length === 0
                ? `<p class="muted">${escapeHtml(t('selfCheck.noHistory'))}</p>`
                : `<div class="list-stack">
                  ${history
                    .map(
                      (item) => `
                    <div class="list-item">
                      <div class="card-header" style="margin-bottom:0">
                        <strong>${escapeHtml(item.type.toUpperCase())} — ${item.totalScore}/${item.maxScore}</strong>
                        <span class="badge">${escapeHtml(t(`severity.${item.severity}`))}</span>
                      </div>
                      <small class="muted">${escapeHtml(formatDate(item.createdAt, true))}</small>
                      <div class="btn-row">
                        <span class="badge ${item.sharedWithCounsellor ? 'badge-mint' : ''}">${escapeHtml(
                          item.sharedWithCounsellor ? t('mood.sharedBadge') : t('mood.privateBadge')
                        )}</span>
                        <button type="button" class="btn btn-ghost btn-sm" data-toggle-assess-share="${escapeHtml(
                          item._id
                        )}" data-next-share="${!item.sharedWithCounsellor}">${escapeHtml(
                          t('mood.toggleShare')
                        )}</button>
                      </div>
                    </div>`
                    )
                    .join('')}
                </div>`
            }
          </section>
        `;

        container.querySelectorAll('[data-check-type]').forEach((btn) => {
          btn.addEventListener('click', () => {
            selectedType = btn.getAttribute('data-check-type');
            lastResult = null;
            draw();
          });
        });

        container.querySelector('#self-check-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const answers = [];
          for (let i = 0; i < questions.length; i += 1) {
            const checked = container.querySelector(`input[name="q_${i}"]:checked`);
            if (!checked) {
              showToast(t('validation.answersIncomplete'), true);
              return;
            }
            answers.push(Number(checked.value));
          }
          const sharedWithCounsellor = container.querySelector('#check-share-toggle').checked;

          try {
            const res = await apiFetch('/api/student/assessments', {
              method: 'POST',
              body: { type: selectedType, answers, sharedWithCounsellor }
            });
            lastResult = res;
            history = [res.assessment, ...history];
            showToast(t('msg.saved'));
            draw();
          } catch (err) {
            showToast(err.message, true);
          }
        });

        const escBtn = container.querySelector('#item9-escalate-btn');
        if (escBtn) {
          escBtn.addEventListener('click', async () => {
            try {
              await apiFetch('/api/urgent', {
                method: 'POST',
                body: {
                  consentGiven: true,
                  source: 'phq9_item9',
                  preferredContact: 'phone',
                  message: 'Student requested counsellor follow-up after PHQ-9 screening item 9.'
                }
              });
              escBtn.disabled = true;
              showToast(t('selfCheck.escalationSent'));
            } catch (err) {
              showToast(err.message, true);
            }
          });
        }

        container.querySelectorAll('[data-toggle-assess-share]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const id = btn.getAttribute('data-toggle-assess-share');
            const nextVal = btn.getAttribute('data-next-share') === 'true';
            try {
              const res = await apiFetch(`/api/student/assessments/${id}/share`, {
                method: 'PATCH',
                body: { sharedWithCounsellor: nextVal }
              });
              history = history.map((h) => (h._id === id ? res.assessment : h));
              draw();
            } catch (err) {
              showToast(err.message, true);
            }
          });
        });
      }

      draw();
    } catch (err) {
      showToast(err.message, true);
    }
  }

  async function renderMood(container) {
    const { state, t, escapeHtml, formatDate, showToast, destroyChart } = root.MindCareState;
    const { apiFetch } = root.MindCareApi;

    container.innerHTML = `<section class="card glass-surface"><p>${escapeHtml(t('app.loading'))}</p></section>`;
    try {
      let data = await apiFetch('/api/student/moods');
      let selectedMood = 'calm';

      function draw() {
        destroyChart();
        const entries = data.entries || [];
        const chartRows = data.chart30Days || [];

        container.innerHTML = `
          <section class="card glass-surface">
            <h1>${escapeHtml(t('mood.title'))}</h1>
            <form id="mood-form" class="form-stack">
              <div class="field">
                <label>${escapeHtml(t('mood.pickLabel'))}</label>
                <div class="mood-grid">
                  ${MOODS.map(
                    (m) => `
                    <button type="button" class="mood-option${selectedMood === m ? ' selected' : ''}" data-mood-pick="${m}">
                      ${escapeHtml(t(`mood.${m}`))}
                    </button>`
                  ).join('')}
                </div>
              </div>
              <div class="field">
                <label for="mood-journal">${escapeHtml(t('mood.journalLabel'))}</label>
                <textarea id="mood-journal" placeholder="${escapeHtml(t('mood.journalPlaceholder'))}"></textarea>
              </div>
              <label class="checkbox-row" for="mood-share">
                <input id="mood-share" type="checkbox" ${
                  state.user && state.user.privacySettings && state.user.privacySettings.shareMoodsDefault
                    ? 'checked'
                    : ''
                } />
                <span>${escapeHtml(t('mood.shareToggle'))}</span>
              </label>
              <button type="submit" class="btn btn-primary">${escapeHtml(t('mood.saveBtn'))}</button>
            </form>
          </section>

          <section class="card glass-surface">
            <h2>${escapeHtml(t('mood.chartTitle'))}</h2>
            <div class="chart-wrap">
              <canvas id="mood-chart-canvas" aria-label="${escapeHtml(t('mood.chartTitle'))}"></canvas>
            </div>
          </section>

          <section class="card glass-surface">
            <h2>${escapeHtml(t('mood.historyTitle'))}</h2>
            ${
              entries.length === 0
                ? `<p class="muted">${escapeHtml(t('mood.noEntries'))}</p>`
                : `<div class="list-stack">
                  ${entries
                    .map(
                      (e) => `
                    <div class="list-item">
                      <div class="card-header" style="margin-bottom:0">
                        <strong>${escapeHtml(t(`mood.${e.mood}`))} (${e.moodScore}/7)</strong>
                        <span class="badge ${e.shareWithCounsellor ? 'badge-mint' : ''}">${escapeHtml(
                          e.shareWithCounsellor ? t('mood.sharedBadge') : t('mood.privateBadge')
                        )}</span>
                      </div>
                      ${e.journal ? `<p style="margin:0">${escapeHtml(e.journal)}</p>` : ''}
                      <small class="muted">${escapeHtml(formatDate(e.entryDate, true))}</small>
                      <div class="btn-row">
                        <button type="button" class="btn btn-ghost btn-sm" data-mood-share="${escapeHtml(
                          e._id
                        )}" data-next="${!e.shareWithCounsellor}">${escapeHtml(t('mood.toggleShare'))}</button>
                        <button type="button" class="btn btn-danger btn-sm" data-mood-del="${escapeHtml(
                          e._id
                        )}">${escapeHtml(t('app.delete'))}</button>
                      </div>
                    </div>`
                    )
                    .join('')}
                </div>`
            }
          </section>
        `;

        // Render Chart.js 30-day mood chart when Chart global is loaded
        const canvas = container.querySelector('#mood-chart-canvas');
        if (canvas && typeof root.Chart === 'function') {
          try {
            const ctx = canvas.getContext('2d');
            if (ctx) {
              state.activeChart = new root.Chart(ctx, {
                type: 'line',
                data: {
                  labels: chartRows.map((r) => formatDate(r.entryDate, false)),
                  datasets: [
                    {
                      label: t('mood.chartTitle'),
                      data: chartRows.map((r) => r.moodScore),
                      borderColor: '#5b4cc4',
                      backgroundColor: 'rgba(91, 76, 196, 0.16)',
                      tension: 0.3,
                      fill: true
                    }
                  ]
                },
                options: {
                  responsive: true,
                  maintainAspectRatio: false,
                  scales: {
                    y: { min: 1, max: 7, ticks: { stepSize: 1 } }
                  }
                }
              });
            }
          } catch (_chartErr) {
            // Non-blocking in headless environments without canvas context
          }
        }

        container.querySelectorAll('[data-mood-pick]').forEach((btn) => {
          btn.addEventListener('click', () => {
            selectedMood = btn.getAttribute('data-mood-pick');
            draw();
          });
        });

        container.querySelector('#mood-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const journal = container.querySelector('#mood-journal').value.trim();
          const shareWithCounsellor = container.querySelector('#mood-share').checked;
          try {
            await apiFetch('/api/student/moods', {
              method: 'POST',
              body: { mood: selectedMood, journal, shareWithCounsellor }
            });
            data = await apiFetch('/api/student/moods');
            showToast(t('msg.saved'));
            draw();
          } catch (err) {
            showToast(err.message, true);
          }
        });

        container.querySelectorAll('[data-mood-share]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const id = btn.getAttribute('data-mood-share');
            const next = btn.getAttribute('data-next') === 'true';
            try {
              await apiFetch(`/api/student/moods/${id}/share`, {
                method: 'PATCH',
                body: { shareWithCounsellor: next }
              });
              data = await apiFetch('/api/student/moods');
              draw();
            } catch (err) {
              showToast(err.message, true);
            }
          });
        });

        container.querySelectorAll('[data-mood-del]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const id = btn.getAttribute('data-mood-del');
            try {
              await apiFetch(`/api/student/moods/${id}`, { method: 'DELETE' });
              data = await apiFetch('/api/student/moods');
              showToast(t('msg.saved'));
              draw();
            } catch (err) {
              showToast(err.message, true);
            }
          });
        });
      }

      draw();
    } catch (err) {
      showToast(err.message, true);
    }
  }

  let breathingTimer = null;
  function clearBreathingTimer() {
    if (breathingTimer) {
      root.clearInterval(breathingTimer);
      breathingTimer = null;
    }
  }

  function renderBreathing(container) {
    clearBreathingTimer();
    const { t, escapeHtml } = root.MindCareState;
    let pattern = 'box';
    let running = false;
    let cycles = 0;
    let stepIndex = 0;
    let secondsLeft = 0;

    function getSteps() {
      if (pattern === '478') {
        return [
          { phase: 'inhale', label: t('breathing.inhale'), sec: 4 },
          { phase: 'hold', label: t('breathing.hold'), sec: 7 },
          { phase: 'exhale', label: t('breathing.exhale'), sec: 8 }
        ];
      }
      return [
        { phase: 'inhale', label: t('breathing.inhale'), sec: 4 },
        { phase: 'hold', label: t('breathing.hold'), sec: 4 },
        { phase: 'exhale', label: t('breathing.exhale'), sec: 4 },
        { phase: 'hold', label: t('breathing.hold'), sec: 4 }
      ];
    }

    function updateOrbUI() {
      const orb = container.querySelector('#breathing-orb');
      const cycleText = container.querySelector('#breathing-cycles');
      if (!orb || !cycleText) {
        clearBreathingTimer();
        return;
      }
      const steps = getSteps();
      const current = steps[stepIndex];
      if (!running && secondsLeft === 0) {
        orb.className = 'breathing-orb';
        orb.textContent = t('breathing.ready');
      } else {
        orb.className = `breathing-orb phase-${current.phase}`;
        orb.textContent = `${current.label} (${secondsLeft}s)`;
      }
      cycleText.textContent = t('breathing.cycles', { count: cycles });
    }

    function draw() {
      container.innerHTML = `
        <section class="card glass-surface" style="max-width:640px;margin:0 auto;width:100%">
          <h1>${escapeHtml(t('breathing.title'))}</h1>
          <p class="muted">${escapeHtml(t('breathing.subtitle'))}</p>
          <div class="btn-row" style="margin:10px 0">
            <button type="button" class="btn ${pattern === 'box' ? 'btn-primary' : 'btn-ghost'}" data-breath-pat="box">${escapeHtml(
              t('breathing.patternBox')
            )}</button>
            <button type="button" class="btn ${pattern === '478' ? 'btn-primary' : 'btn-ghost'}" data-breath-pat="478">${escapeHtml(
              t('breathing.pattern478')
            )}</button>
          </div>
          <div class="breathing-stage">
            <div id="breathing-orb" class="breathing-orb" aria-live="polite">${escapeHtml(
              t('breathing.ready')
            )}</div>
            <div id="breathing-cycles" class="muted">${escapeHtml(
              t('breathing.cycles', { count: cycles })
            )}</div>
            <div class="btn-row">
              <button type="button" id="breath-start-btn" class="btn btn-primary">${escapeHtml(
                running ? t('breathing.pause') : t('breathing.start')
              )}</button>
              <button type="button" id="breath-reset-btn" class="btn btn-ghost">${escapeHtml(
                t('breathing.reset')
              )}</button>
            </div>
          </div>
        </section>
      `;

      container.querySelectorAll('[data-breath-pat]').forEach((btn) => {
        btn.addEventListener('click', () => {
          clearBreathingTimer();
          running = false;
          pattern = btn.getAttribute('data-breath-pat');
          stepIndex = 0;
          secondsLeft = 0;
          cycles = 0;
          draw();
        });
      });

      container.querySelector('#breath-start-btn').addEventListener('click', () => {
        if (running) {
          running = false;
          clearBreathingTimer();
          container.querySelector('#breath-start-btn').textContent = t('breathing.start');
          return;
        }
        const steps = getSteps();
        if (secondsLeft === 0) secondsLeft = steps[stepIndex].sec;
        running = true;
        container.querySelector('#breath-start-btn').textContent = t('breathing.pause');
        updateOrbUI();

        breathingTimer = root.setInterval(() => {
          const activeSteps = getSteps();
          secondsLeft -= 1;
          if (secondsLeft <= 0) {
            stepIndex = (stepIndex + 1) % activeSteps.length;
            if (stepIndex === 0) cycles += 1;
            secondsLeft = activeSteps[stepIndex].sec;
          }
          updateOrbUI();
        }, 1000);
      });

      container.querySelector('#breath-reset-btn').addEventListener('click', () => {
        clearBreathingTimer();
        running = false;
        stepIndex = 0;
        secondsLeft = 0;
        cycles = 0;
        draw();
      });
    }

    draw();
  }

  async function renderResources(container) {
    const { t, escapeHtml, showToast } = root.MindCareState;
    const { apiFetch } = root.MindCareApi;

    const categories = ['stress', 'sleep', 'anxiety', 'study', 'relationships', 'crisis', 'mindfulness'];
    let q = '';
    let category = '';

    async function loadAndDraw() {
      const params = new URLSearchParams();
      if (q) params.set('q', q);
      if (category) params.set('category', category);
      try {
        const data = await apiFetch(`/api/resources?${params.toString()}`);
        const list = data.resources || [];

        container.innerHTML = `
          <section class="card glass-surface">
            <h1>${escapeHtml(t('resources.title'))}</h1>
            <p class="muted">${escapeHtml(t('resources.subtitle'))}</p>
            <form id="res-filter-form" class="grid grid-2" style="margin-top:12px">
              <div class="field">
                <label for="res-search" class="sr-only">${escapeHtml(t('resources.searchPlaceholder'))}</label>
                <input id="res-search" type="search" value="${escapeHtml(q)}" placeholder="${escapeHtml(
                  t('resources.searchPlaceholder')
                )}" />
              </div>
              <div class="field">
                <label for="res-cat" class="sr-only">${escapeHtml(t('resources.allCategories'))}</label>
                <select id="res-cat">
                  <option value="">${escapeHtml(t('resources.allCategories'))}</option>
                  ${categories
                    .map(
                      (c) => `<option value="${c}" ${category === c ? 'selected' : ''}>${escapeHtml(
                        t(`cat.${c}`)
                      )}</option>`
                    )
                    .join('')}
                </select>
              </div>
            </form>
          </section>

          <section class="grid grid-2">
            ${
              list.length === 0
                ? `<div class="card glass-surface"><p class="muted">${escapeHtml(t('resources.empty'))}</p></div>`
                : list
                    .map(
                      (r) => `
                  <article class="card glass-surface">
                    <div class="card-header">
                      <span class="badge">${escapeHtml(t(`cat.${r.category}`))}</span>
                      <small class="muted">${escapeHtml(
                        t('resources.readMinutes', { min: r.readTimeMinutes || 4 })
                      )}</small>
                    </div>
                    <h2>${escapeHtml(r.title)}</h2>
                    <p><strong>${escapeHtml(r.summary)}</strong></p>
                    <p class="muted">${escapeHtml(r.content)}</p>
                  </article>
                `
                    )
                    .join('')
            }
          </section>
        `;

        container.querySelector('#res-search').addEventListener('input', (e) => {
          q = e.target.value.trim();
        });
        container.querySelector('#res-filter-form').addEventListener('submit', (e) => {
          e.preventDefault();
          q = container.querySelector('#res-search').value.trim();
          category = container.querySelector('#res-cat').value;
          loadAndDraw();
        });
        container.querySelector('#res-cat').addEventListener('change', (e) => {
          category = e.target.value;
          loadAndDraw();
        });
      } catch (err) {
        showToast(err.message, true);
      }
    }

    await loadAndDraw();
  }

  async function renderBooking(container) {
    const { t, escapeHtml, formatDate, showToast } = root.MindCareState;
    const { apiFetch } = root.MindCareApi;

    container.innerHTML = `<section class="card glass-surface"><p>${escapeHtml(t('app.loading'))}</p></section>`;
    try {
      const [cData, aData] = await Promise.all([
        apiFetch('/api/appointments/counsellors'),
        apiFetch('/api/appointments')
      ]);

      const counsellors = cData.counsellors || [];
      let appointments = aData.appointments || [];
      let reminders = aData.reminders || [];

      function draw() {
        container.innerHTML = `
          <section class="card glass-surface">
            <h1>${escapeHtml(t('booking.title'))}</h1>
            ${
              reminders.length > 0
                ? `<div class="banner banner-mint" style="margin-top:10px">
                  <strong>${escapeHtml(t('booking.remindersTitle'))}</strong>
                  <ul style="margin:6px 0 0 18px">
                    ${reminders
                      .map(
                        (r) =>
                          `<li>${escapeHtml(r.counsellorId ? r.counsellorId.name : '')} — ${escapeHtml(
                            formatDate(r.scheduledFor, true)
                          )} (${escapeHtml(t(`status.${r.status}`))})</li>`
                      )
                      .join('')}
                  </ul>
                </div>`
                : ''
            }
          </section>

          <section class="grid grid-2">
            <article class="card glass-surface">
              <h2>${escapeHtml(t('booking.formTitle'))}</h2>
              <form id="booking-form" class="form-stack">
                <div class="field">
                  <label for="book-counsellor">${escapeHtml(t('booking.counsellorLabel'))}</label>
                  <select id="book-counsellor" required>
                    ${counsellors
                      .map(
                        (c) =>
                          `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)} (${escapeHtml(
                            c.specialization || ''
                          )})</option>`
                      )
                      .join('')}
                  </select>
                </div>
                <div class="field">
                  <label for="book-mode">${escapeHtml(t('booking.modeLabel'))}</label>
                  <select id="book-mode">
                    <option value="online">${escapeHtml(t('booking.modeOnline'))}</option>
                    <option value="offline">${escapeHtml(t('booking.modeOffline'))}</option>
                  </select>
                </div>
                <div class="field">
                  <label for="book-dt">${escapeHtml(t('booking.dateTimeLabel'))}</label>
                  <input id="book-dt" type="datetime-local" required />
                </div>
                <div class="field">
                  <label for="book-reason">${escapeHtml(t('booking.reasonLabel'))}</label>
                  <textarea id="book-reason"></textarea>
                </div>
                <button type="submit" class="btn btn-primary" ${
                  counsellors.length === 0 ? 'disabled' : ''
                }>${escapeHtml(t('booking.bookBtn'))}</button>
              </form>
            </article>

            <article class="card glass-surface">
              <h2>${escapeHtml(t('booking.directoryTitle'))}</h2>
              <div class="list-stack">
                ${counsellors
                  .map(
                    (c) => `
                  <div class="list-item">
                    <strong>${escapeHtml(c.name)}</strong>
                    <div class="muted">${escapeHtml(c.specialization || '')}</div>
                    <small class="muted">${escapeHtml(c.availableHours || '')} • ${escapeHtml(
                      c.officeLocation || ''
                    )}</small>
                  </div>`
                  )
                  .join('')}
              </div>
            </article>
          </section>

          <section class="card glass-surface">
            <h2>${escapeHtml(t('booking.historyTitle'))}</h2>
            ${
              appointments.length === 0
                ? `<p class="muted">${escapeHtml(t('booking.none'))}</p>`
                : `<div class="list-stack">
                  ${appointments
                    .map(
                      (a) => `
                    <div class="list-item">
                      <div class="card-header" style="margin-bottom:0">
                        <strong>${escapeHtml(a.counsellorId ? a.counsellorId.name : '')} — ${escapeHtml(
                          formatDate(a.scheduledFor, true)
                        )}</strong>
                        <span class="badge">${escapeHtml(t(`status.${a.status}`))}</span>
                      </div>
                      <small class="muted">${escapeHtml(
                        a.mode === 'online' ? t('booking.modeOnline') : t('booking.modeOffline')
                      )}</small>
                      ${a.reason ? `<div>${escapeHtml(a.reason)}</div>` : ''}
                      ${
                        ['pending', 'approved', 'rescheduled'].includes(a.status)
                          ? `<div><button type="button" class="btn btn-danger btn-sm" data-cancel-appt="${escapeHtml(
                              a._id
                            )}">${escapeHtml(t('booking.cancelBtn'))}</button></div>`
                          : ''
                      }
                    </div>`
                    )
                    .join('')}
                </div>`
            }
          </section>
        `;

        container.querySelector('#booking-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const counsellorId = container.querySelector('#book-counsellor').value;
          const mode = container.querySelector('#book-mode').value;
          const dtVal = container.querySelector('#book-dt').value;
          const reason = container.querySelector('#book-reason').value.trim();

          if (!counsellorId || !dtVal) {
            showToast(t('validation.required'), true);
            return;
          }
          try {
            await apiFetch('/api/appointments', {
              method: 'POST',
              body: {
                counsellorId,
                mode,
                scheduledFor: new Date(dtVal).toISOString(),
                reason
              }
            });
            const refreshed = await apiFetch('/api/appointments');
            appointments = refreshed.appointments || [];
            reminders = refreshed.reminders || [];
            showToast(t('msg.saved'));
            draw();
          } catch (err) {
            showToast(err.message, true);
          }
        });

        container.querySelectorAll('[data-cancel-appt]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const id = btn.getAttribute('data-cancel-appt');
            try {
              await apiFetch(`/api/appointments/${id}/cancel`, { method: 'PATCH' });
              const refreshed = await apiFetch('/api/appointments');
              appointments = refreshed.appointments || [];
              reminders = refreshed.reminders || [];
              showToast(t('msg.saved'));
              draw();
            } catch (err) {
              showToast(err.message, true);
            }
          });
        });
      }

      draw();
    } catch (err) {
      showToast(err.message, true);
    }
  }

  async function renderUrgent(container) {
    const { t, escapeHtml, formatDate, showToast } = root.MindCareState;
    const { apiFetch } = root.MindCareApi;

    container.innerHTML = `<section class="card glass-surface"><p>${escapeHtml(t('app.loading'))}</p></section>`;
    try {
      let data = await apiFetch('/api/urgent/mine');

      function draw() {
        const list = data.urgentRequests || [];
        container.innerHTML = `
          <section class="card glass-surface">
            <h1>${escapeHtml(t('urgent.title'))}</h1>
            <div class="banner banner-danger" style="margin:10px 0">${escapeHtml(
              t('urgent.confidentialityNotice')
            )}</div>
            ${root.MindCareComponents.renderHelplinesBlock(data.helplines)}
          </section>

          <section class="card glass-surface">
            <form id="urgent-form" class="form-stack">
              <div class="field">
                <label for="urgent-contact">${escapeHtml(t('urgent.contactMethod'))}</label>
                <select id="urgent-contact">
                  <option value="phone">${escapeHtml(t('urgent.contactPhone'))}</option>
                  <option value="campus_callback">${escapeHtml(t('urgent.contactCallback'))}</option>
                  <option value="email">${escapeHtml(t('urgent.contactEmail'))}</option>
                  <option value="in_person">${escapeHtml(t('urgent.contactInPerson'))}</option>
                </select>
              </div>
              <div class="field">
                <label for="urgent-msg">${escapeHtml(t('urgent.messageLabel'))}</label>
                <textarea id="urgent-msg" required></textarea>
              </div>
              <label class="checkbox-row" for="urgent-consent">
                <input id="urgent-consent" type="checkbox" />
                <span>${escapeHtml(t('urgent.consentLabel'))}</span>
              </label>
              <button type="submit" class="btn btn-danger">${escapeHtml(t('urgent.submitBtn'))}</button>
            </form>
          </section>

          <section class="card glass-surface">
            <h2>${escapeHtml(t('urgent.trackerTitle'))}</h2>
            ${
              list.length === 0
                ? `<p class="muted">${escapeHtml(t('urgent.noRequests'))}</p>`
                : `<div class="list-stack">
                  ${list
                    .map(
                      (r) => `
                    <div class="list-item">
                      <div class="card-header" style="margin-bottom:0">
                        <strong>${escapeHtml(formatDate(r.createdAt, true))}</strong>
                        <span class="badge">${escapeHtml(t(`status.${r.status}`))}</span>
                      </div>
                      <p style="margin:0">${escapeHtml(r.message)}</p>
                    </div>`
                    )
                    .join('')}
                </div>`
            }
          </section>
        `;

        container.querySelector('#urgent-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const preferredContact = container.querySelector('#urgent-contact').value;
          const message = container.querySelector('#urgent-msg').value.trim();
          const consentGiven = container.querySelector('#urgent-consent').checked;

          if (!message) {
            showToast(t('validation.required'), true);
            return;
          }
          if (!consentGiven) {
            showToast(t('validation.consentRequired'), true);
            return;
          }
          try {
            await apiFetch('/api/urgent', {
              method: 'POST',
              body: { consentGiven: true, preferredContact, message, source: 'urgent_form' }
            });
            data = await apiFetch('/api/urgent/mine');
            showToast(t('msg.saved'));
            draw();
          } catch (err) {
            showToast(err.message, true);
          }
        });
      }

      draw();
    } catch (err) {
      showToast(err.message, true);
    }
  }

  async function renderSafetyPlan(container) {
    const { t, escapeHtml, showToast } = root.MindCareState;
    const { apiFetch } = root.MindCareApi;

    container.innerHTML = `<section class="card glass-surface"><p>${escapeHtml(t('app.loading'))}</p></section>`;
    try {
      const res = await apiFetch('/api/student/safety-plan');
      const sp = res.safetyPlan || {};

      const contactsText = (sp.trustedContacts || [])
        .map((c) => `${c.name} | ${c.relationOrRole || ''} | ${c.phone}`)
        .join('\n');

      container.innerHTML = `
        <section class="card glass-surface">
          <h1>${escapeHtml(t('safetyPlan.title'))}</h1>
          <p class="muted">${escapeHtml(t('safetyPlan.subtitle'))}</p>
          <form id="safety-plan-form" class="form-stack">
            <div class="field">
              <label for="sp-warnings">${escapeHtml(t('safetyPlan.warningSigns'))}</label>
              <textarea id="sp-warnings">${escapeHtml((sp.warningSigns || []).join('\n'))}</textarea>
            </div>
            <div class="field">
              <label for="sp-coping">${escapeHtml(t('safetyPlan.copingSteps'))}</label>
              <textarea id="sp-coping">${escapeHtml((sp.copingSteps || []).join('\n'))}</textarea>
            </div>
            <div class="field">
              <label for="sp-distract">${escapeHtml(t('safetyPlan.distractions'))}</label>
              <textarea id="sp-distract">${escapeHtml((sp.distractionPlacesOrPeople || []).join('\n'))}</textarea>
            </div>
            <div class="field">
              <label for="sp-contacts">${escapeHtml(t('safetyPlan.trustedContacts'))}</label>
              <textarea id="sp-contacts">${escapeHtml(contactsText)}</textarea>
            </div>
            <div class="field">
              <label for="sp-env">${escapeHtml(t('safetyPlan.safeEnvironment'))}</label>
              <textarea id="sp-env">${escapeHtml((sp.safeEnvironmentSteps || []).join('\n'))}</textarea>
            </div>
            <label class="checkbox-row" for="sp-share">
              <input id="sp-share" type="checkbox" ${sp.shareWithCounsellor ? 'checked' : ''} />
              <span>${escapeHtml(t('safetyPlan.shareToggle'))}</span>
            </label>
            <button type="submit" class="btn btn-primary">${escapeHtml(t('safetyPlan.saveBtn'))}</button>
          </form>
        </section>

        <section class="card glass-surface">
          ${root.MindCareComponents.renderHelplinesBlock(res.helplines)}
        </section>
      `;

      container.querySelector('#safety-plan-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const splitLines = (id) =>
          container
            .querySelector(id)
            .value.split('\n')
            .map((s) => s.trim())
            .filter(Boolean);

        const trustedContacts = splitLines('#sp-contacts')
          .map((line) => {
            const parts = line.split('|').map((p) => p.trim());
            return {
              name: parts[0] || '',
              relationOrRole: parts[1] || '',
              phone: parts[2] || parts[1] || ''
            };
          })
          .filter((c) => c.name && c.phone);

        try {
          await apiFetch('/api/student/safety-plan', {
            method: 'PUT',
            body: {
              warningSigns: splitLines('#sp-warnings'),
              copingSteps: splitLines('#sp-coping'),
              distractionPlacesOrPeople: splitLines('#sp-distract'),
              trustedContacts,
              professionalContacts: sp.professionalContacts || [],
              safeEnvironmentSteps: splitLines('#sp-env'),
              shareWithCounsellor: container.querySelector('#sp-share').checked
            }
          });
          showToast(t('safetyPlan.saved'));
        } catch (err) {
          showToast(err.message, true);
        }
      });
    } catch (err) {
      showToast(err.message, true);
    }
  }

  async function renderPrivacy(container, navigate) {
    const { state, t, escapeHtml, formatDate, showToast, setToken } = root.MindCareState;
    const { apiFetch } = root.MindCareApi;

    container.innerHTML = `<section class="card glass-surface"><p>${escapeHtml(t('app.loading'))}</p></section>`;
    try {
      const data = await apiFetch('/api/student/privacy');
      const ps = data.privacySettings || {};
      const logs = data.accessLogs || [];

      container.innerHTML = `
        <section class="card glass-surface">
          <h1>${escapeHtml(t('privacy.title'))}</h1>
          <p class="muted">${escapeHtml(t('privacy.subtitle'))}</p>
          <form id="privacy-form" class="form-stack">
            <label class="checkbox-row" for="priv-moods">
              <input id="priv-moods" type="checkbox" ${ps.shareMoodsDefault ? 'checked' : ''} />
              <span>${escapeHtml(t('privacy.shareMoodsDefault'))}</span>
            </label>
            <label class="checkbox-row" for="priv-assess">
              <input id="priv-assess" type="checkbox" ${ps.shareAssessmentsWithCounsellor ? 'checked' : ''} />
              <span>${escapeHtml(t('privacy.shareAssessments'))}</span>
            </label>
            <label class="checkbox-row" for="priv-safety">
              <input id="priv-safety" type="checkbox" ${ps.shareSafetyPlanWithCounsellor ? 'checked' : ''} />
              <span>${escapeHtml(t('privacy.shareSafetyPlan'))}</span>
            </label>
            <label class="checkbox-row" for="priv-urgent">
              <input id="priv-urgent" type="checkbox" ${ps.allowUrgentFollowUp !== false ? 'checked' : ''} />
              <span>${escapeHtml(t('privacy.allowUrgent'))}</span>
            </label>
            <label class="checkbox-row" for="priv-pulse">
              <input id="priv-pulse" type="checkbox" ${ps.anonymousCampusPulse !== false ? 'checked' : ''} />
              <span>${escapeHtml(t('privacy.campusPulse'))}</span>
            </label>
            <div class="btn-row">
              <button type="submit" class="btn btn-primary">${escapeHtml(t('privacy.saveSettings'))}</button>
              <button type="button" id="export-data-btn" class="btn btn-secondary">${escapeHtml(
                t('privacy.exportBtn')
              )}</button>
            </div>
          </form>
        </section>

        <section class="card glass-surface">
          <h2>${escapeHtml(t('privacy.accessLogTitle'))}</h2>
          ${
            logs.length === 0
              ? `<p class="muted">${escapeHtml(t('privacy.accessLogEmpty'))}</p>`
              : `<div class="list-stack">
                ${logs
                  .map(
                    (l) => `
                  <div class="list-item">
                    <strong>${escapeHtml(l.counsellorName)}</strong>
                    <span class="badge">${escapeHtml(l.dataType)} (${l.recordCount})</span>
                    <small class="muted">${escapeHtml(formatDate(l.accessedAt, true))}</small>
                  </div>`
                  )
                  .join('')}
              </div>`
          }
        </section>

        <section class="card glass-surface">
          <h2>${escapeHtml(t('privacy.deleteTitle'))}</h2>
          <p class="muted">${escapeHtml(t('privacy.deleteWarn'))}</p>
          <form id="delete-account-form" class="form-stack">
            <div class="field">
              <label for="del-pw">${escapeHtml(t('auth.currentPassword'))}</label>
              <input id="del-pw" type="password" required />
            </div>
            <button type="submit" class="btn btn-danger">${escapeHtml(t('privacy.deleteBtn'))}</button>
          </form>
        </section>
      `;

      container.querySelector('#privacy-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const res = await apiFetch('/api/student/privacy', {
            method: 'PATCH',
            body: {
              shareMoodsDefault: container.querySelector('#priv-moods').checked,
              shareAssessmentsWithCounsellor: container.querySelector('#priv-assess').checked,
              shareSafetyPlanWithCounsellor: container.querySelector('#priv-safety').checked,
              allowUrgentFollowUp: container.querySelector('#priv-urgent').checked,
              anonymousCampusPulse: container.querySelector('#priv-pulse').checked
            }
          });
          if (state.user) state.user.privacySettings = res.privacySettings;
          showToast(t('msg.saved'));
        } catch (err) {
          showToast(err.message, true);
        }
      });

      container.querySelector('#export-data-btn').addEventListener('click', async () => {
        try {
          const payload = await apiFetch('/api/student/export');
          const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = root.document.createElement('a');
          a.href = url;
          a.download = 'mindcare-data-export.json';
          root.document.body.appendChild(a);
          a.click();
          a.remove();
          URL.revokeObjectURL(url);
        } catch (err) {
          showToast(err.message, true);
        }
      });

      container.querySelector('#delete-account-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const password = container.querySelector('#del-pw').value;
        if (!password) {
          showToast(t('validation.required'), true);
          return;
        }
        try {
          await apiFetch('/api/student/account', {
            method: 'DELETE',
            body: { password }
          });
          setToken('');
          state.user = null;
          showToast(t('msg.saved'));
          navigate('landing');
        } catch (err) {
          showToast(err.message, true);
        }
      });
    } catch (err) {
      showToast(err.message, true);
    }
  }

  root.MindCarePagesStudent = {
    renderDashboard,
    renderSelfCheck,
    renderMood,
    renderBreathing,
    renderResources,
    renderBooking,
    renderUrgent,
    renderSafetyPlan,
    renderPrivacy
  };
})(window);
