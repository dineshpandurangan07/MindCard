(function (root) {
  async function renderCounsellor(container) {
    const { t, escapeHtml, formatDate, showToast } = root.MindCareState;
    const { apiFetch } = root.MindCareApi;

    container.innerHTML = `<section class="card glass-surface"><p>${escapeHtml(t('app.loading'))}</p></section>`;
    try {
      const [apptData, urgentData, studentData, notesData] = await Promise.all([
        apiFetch('/api/appointments'),
        apiFetch('/api/urgent/queue'),
        apiFetch('/api/counsellor/students'),
        apiFetch('/api/counsellor/notes')
      ]);

      let appointments = apptData.appointments || [];
      let urgentQueue = urgentData.urgentRequests || [];
      const students = studentData.students || [];
      let notes = notesData.notes || [];
      let selectedStudentId = students[0] ? students[0].id : '';
      let sharedPayload = null;

      function draw() {
        container.innerHTML = `
          <section class="card glass-surface">
            <span class="badge badge-mint">${escapeHtml(t('role.counsellor'))}</span>
            <h1 style="margin-top:8px">${escapeHtml(t('counsellor.title'))}</h1>
          </section>

          <section class="card glass-surface">
            <h2>${escapeHtml(t('counsellor.appointmentsTab'))}</h2>
            ${
              appointments.length === 0
                ? `<p class="muted">${escapeHtml(t('booking.none'))}</p>`
                : `<div class="list-stack">
                  ${appointments
                    .map(
                      (a) => `
                    <div class="list-item">
                      <div class="card-header" style="margin-bottom:0">
                        <strong>${escapeHtml(a.studentId ? a.studentId.name : '')} — ${escapeHtml(
                          formatDate(a.scheduledFor, true)
                        )}</strong>
                        <span class="badge">${escapeHtml(t(`status.${a.status}`))}</span>
                      </div>
                      <small class="muted">${escapeHtml(
                        a.studentId ? `${a.studentId.department || ''} (${a.studentId.yearOfStudy || ''})` : ''
                      )} • ${escapeHtml(a.mode === 'online' ? t('booking.modeOnline') : t('booking.modeOffline'))}</small>
                      ${a.reason ? `<div>${escapeHtml(a.reason)}</div>` : ''}
                      <div class="btn-row">
                        <button type="button" class="btn btn-mint btn-sm" data-appt-act="approve" data-appt-id="${escapeHtml(
                          a._id
                        )}">${escapeHtml(t('counsellor.approve'))}</button>
                        <button type="button" class="btn btn-danger btn-sm" data-appt-act="reject" data-appt-id="${escapeHtml(
                          a._id
                        )}">${escapeHtml(t('counsellor.reject'))}</button>
                        <button type="button" class="btn btn-secondary btn-sm" data-appt-act="complete" data-appt-id="${escapeHtml(
                          a._id
                        )}">${escapeHtml(t('counsellor.complete'))}</button>
                        <input type="datetime-local" class="resched-dt" data-resched-input="${escapeHtml(
                          a._id
                        )}" aria-label="${escapeHtml(t('booking.dateTimeLabel'))}" style="width:auto" />
                        <button type="button" class="btn btn-ghost btn-sm" data-appt-act="reschedule" data-appt-id="${escapeHtml(
                          a._id
                        )}">${escapeHtml(t('counsellor.reschedule'))}</button>
                      </div>
                    </div>`
                    )
                    .join('')}
                </div>`
            }
          </section>

          <section class="card glass-surface">
            <h2>${escapeHtml(t('counsellor.urgentTab'))}</h2>
            ${
              urgentQueue.length === 0
                ? `<p class="muted">${escapeHtml(t('urgent.noRequests'))}</p>`
                : `<div class="list-stack">
                  ${urgentQueue
                    .map(
                      (u) => `
                    <div class="list-item">
                      <div class="card-header" style="margin-bottom:0">
                        <strong>${escapeHtml(u.studentId ? u.studentId.name : '')} — ${escapeHtml(
                          formatDate(u.createdAt, true)
                        )}</strong>
                        <span class="badge badge-danger">${escapeHtml(t(`status.${u.status}`))}</span>
                      </div>
                      <small class="muted">${escapeHtml(u.studentId ? u.studentId.email : '')} • ${escapeHtml(
                        u.preferredContact
                      )}</small>
                      <p style="margin:0">${escapeHtml(u.message)}</p>
                      <div class="btn-row">
                        <button type="button" class="btn btn-secondary btn-sm" data-urg-status="acknowledged" data-urg-id="${escapeHtml(
                          u._id
                        )}">${escapeHtml(t('counsellor.acknowledge'))}</button>
                        <button type="button" class="btn btn-primary btn-sm" data-urg-status="in_progress" data-urg-id="${escapeHtml(
                          u._id
                        )}">${escapeHtml(t('counsellor.inProgress'))}</button>
                        <button type="button" class="btn btn-mint btn-sm" data-urg-status="resolved" data-urg-id="${escapeHtml(
                          u._id
                        )}">${escapeHtml(t('counsellor.resolve'))}</button>
                      </div>
                    </div>`
                    )
                    .join('')}
                </div>`
            }
          </section>

          <section class="grid grid-2">
            <article class="card glass-surface">
              <h2>${escapeHtml(t('counsellor.sharedTab'))}</h2>
              <div class="form-stack">
                <div class="field">
                  <label for="c-student-select">${escapeHtml(t('counsellor.selectStudent'))}</label>
                  <select id="c-student-select">
                    ${students
                      .map(
                        (s) =>
                          `<option value="${escapeHtml(s.id)}" ${
                            selectedStudentId === s.id ? 'selected' : ''
                          }>${escapeHtml(s.name)} (${escapeHtml(s.department || '')})</option>`
                      )
                      .join('')}
                  </select>
                </div>
                <button type="button" id="load-shared-btn" class="btn btn-primary" ${
                  students.length === 0 ? 'disabled' : ''
                }>${escapeHtml(t('counsellor.loadShared'))}</button>
              </div>
              ${
                sharedPayload
                  ? `<div class="list-stack" style="margin-top:14px">
                      <strong>${escapeHtml(sharedPayload.student.name)}</strong>
                      <div><span class="badge badge-mint">${escapeHtml(t('mood.title'))}: ${
                      sharedPayload.sharedMoods.length
                    }</span> <span class="badge">${escapeHtml(t('selfCheck.title'))}: ${
                      sharedPayload.sharedAssessments.length
                    }</span></div>
                      ${sharedPayload.sharedMoods
                        .map(
                          (m) =>
                            `<div class="list-item"><strong>${escapeHtml(t(`mood.${m.mood}`))}</strong>${
                              m.journal ? `<p style="margin:0">${escapeHtml(m.journal)}</p>` : ''
                            }<small class="muted">${escapeHtml(formatDate(m.entryDate, true))}</small></div>`
                        )
                        .join('')}
                      ${sharedPayload.sharedAssessments
                        .map(
                          (a) =>
                            `<div class="list-item"><strong>${escapeHtml(a.type.toUpperCase())}: ${
                              a.totalScore
                            }/${a.maxScore}</strong><span class="badge">${escapeHtml(
                              t(`severity.${a.severity}`)
                            )}</span></div>`
                        )
                        .join('')}
                    </div>`
                  : ''
              }
            </article>

            <article class="card glass-surface">
              <h2>${escapeHtml(t('counsellor.privateNotesTitle'))}</h2>
              <form id="note-form" class="form-stack">
                <div class="field">
                  <label for="note-body">${escapeHtml(t('counsellor.privateNotesTitle'))}</label>
                  <textarea id="note-body" placeholder="${escapeHtml(
                    t('counsellor.notePlaceholder')
                  )}" required></textarea>
                </div>
                <div class="field">
                  <label for="note-followup">${escapeHtml(t('app.optional'))}</label>
                  <input id="note-followup" type="text" placeholder="${escapeHtml(
                    t('counsellor.followUpPlaceholder')
                  )}" />
                </div>
                <button type="submit" class="btn btn-primary" ${
                  !selectedStudentId ? 'disabled' : ''
                }>${escapeHtml(t('counsellor.saveNote'))}</button>
              </form>
              <div class="list-stack" style="margin-top:14px">
                ${notes
                  .map(
                    (n) => `
                  <div class="list-item">
                    <strong>${escapeHtml(n.studentId ? n.studentId.name : '')}</strong>
                    <p style="margin:0">${escapeHtml(n.note)}</p>
                    ${n.followUpPlan ? `<small class="muted">${escapeHtml(n.followUpPlan)}</small>` : ''}
                    <small class="muted">${escapeHtml(formatDate(n.createdAt, true))}</small>
                  </div>`
                  )
                  .join('')}
              </div>
            </article>
          </section>
        `;

        container.querySelectorAll('[data-appt-act]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const id = btn.getAttribute('data-appt-id');
            const action = btn.getAttribute('data-appt-act');
            const body = { action };
            if (action === 'reschedule') {
              const dtInput = container.querySelector(`[data-resched-input="${id}"]`);
              if (!dtInput || !dtInput.value) {
                showToast(t('validation.required'), true);
                return;
              }
              body.newScheduledFor = new Date(dtInput.value).toISOString();
            }
            try {
              await apiFetch(`/api/appointments/${id}/decision`, { method: 'PATCH', body });
              const refreshed = await apiFetch('/api/appointments');
              appointments = refreshed.appointments || [];
              showToast(t('msg.saved'));
              draw();
            } catch (err) {
              showToast(err.message, true);
            }
          });
        });

        container.querySelectorAll('[data-urg-status]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const id = btn.getAttribute('data-urg-id');
            const status = btn.getAttribute('data-urg-status');
            try {
              await apiFetch(`/api/urgent/queue/${id}/status`, {
                method: 'PATCH',
                body: { status }
              });
              const refreshed = await apiFetch('/api/urgent/queue');
              urgentQueue = refreshed.urgentRequests || [];
              showToast(t('msg.saved'));
              draw();
            } catch (err) {
              showToast(err.message, true);
            }
          });
        });

        const sel = container.querySelector('#c-student-select');
        if (sel) {
          sel.addEventListener('change', (e) => {
            selectedStudentId = e.target.value;
          });
        }

        const loadSharedBtn = container.querySelector('#load-shared-btn');
        if (loadSharedBtn) {
          loadSharedBtn.addEventListener('click', async () => {
            if (!selectedStudentId) return;
            try {
              sharedPayload = await apiFetch(`/api/counsellor/students/${selectedStudentId}/shared`);
              draw();
            } catch (err) {
              showToast(err.message, true);
            }
          });
        }

        container.querySelector('#note-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const note = container.querySelector('#note-body').value.trim();
          const followUpPlan = container.querySelector('#note-followup').value.trim();
          if (!selectedStudentId || !note) {
            showToast(t('validation.required'), true);
            return;
          }
          try {
            await apiFetch('/api/counsellor/notes', {
              method: 'POST',
              body: { studentId: selectedStudentId, note, followUpPlan }
            });
            const refreshed = await apiFetch('/api/counsellor/notes');
            notes = refreshed.notes || [];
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

  async function renderAdmin(container) {
    const { state, t, escapeHtml, formatDate, showToast, destroyChart } = root.MindCareState;
    const { apiFetch } = root.MindCareApi;

    container.innerHTML = `<section class="card glass-surface"><p>${escapeHtml(t('app.loading'))}</p></section>`;
    try {
      const [overview, pulse, usersData, resData, escData] = await Promise.all([
        apiFetch('/api/admin/overview'),
        apiFetch('/api/admin/campus-pulse'),
        apiFetch('/api/admin/users'),
        apiFetch('/api/resources'),
        apiFetch('/api/admin/escalations')
      ]);

      let ov = overview;
      let cp = pulse;
      let users = usersData.users || [];
      let resources = resData.resources || [];
      let escalations = escData.escalations || [];

      const counsellors = () => users.filter((u) => u.role === 'counsellor' && u.isActive);

      function draw() {
        destroyChart();
        const c = ov.counts || {};
        container.innerHTML = `
          <section class="card glass-surface">
            <span class="badge">${escapeHtml(t('role.admin'))}</span>
            <h1 style="margin-top:8px">${escapeHtml(t('admin.title'))}</h1>
            <div class="banner banner-warn" style="margin-top:10px">${escapeHtml(
              t('admin.privacyBanner')
            )}</div>
          </section>

          <section class="grid grid-3">
            <article class="card glass-surface">
              <div class="muted">${escapeHtml(t('role.student'))}</div>
              <div class="stat-value">${c.students || 0}</div>
            </article>
            <article class="card glass-surface">
              <div class="muted">${escapeHtml(t('role.counsellor'))}</div>
              <div class="stat-value">${c.counsellors || 0}</div>
            </article>
            <article class="card glass-surface">
              <div class="muted">${escapeHtml(t('nav.resources'))}</div>
              <div class="stat-value">${c.resources || 0}</div>
            </article>
          </section>

          <section class="card glass-surface">
            <h2>${escapeHtml(t('admin.pulseTitle'))}</h2>
            ${
              cp.suppressedGroupCount > 0
                ? `<div class="banner" style="margin-bottom:12px">${escapeHtml(
                    t('admin.suppressedNote', { count: cp.suppressedGroupCount })
                  )}</div>`
                : ''
            }
            ${
              (cp.groups || []).length === 0
                ? `<p class="muted">—</p>`
                : `<div class="chart-wrap"><canvas id="pulse-chart-canvas"></canvas></div>`
            }
          </section>

          <section class="grid grid-2">
            <article class="card glass-surface">
              <h2>${escapeHtml(t('admin.usersTitle'))}</h2>
              <form id="admin-create-user" class="form-stack" style="margin-bottom:14px">
                <div class="field">
                  <label for="adm-u-name">${escapeHtml(t('auth.name'))}</label>
                  <input id="adm-u-name" type="text" required />
                </div>
                <div class="field">
                  <label for="adm-u-email">${escapeHtml(t('auth.email'))}</label>
                  <input id="adm-u-email" type="email" required />
                </div>
                <div class="field">
                  <label for="adm-u-pw">${escapeHtml(t('auth.password'))}</label>
                  <input id="adm-u-pw" type="password" minlength="8" required />
                </div>
                <div class="grid grid-2">
                  <div class="field">
                    <label for="adm-u-role">${escapeHtml(t('role.counsellor'))} / ${escapeHtml(
                      t('role.admin')
                    )}</label>
                    <select id="adm-u-role">
                      <option value="counsellor">${escapeHtml(t('role.counsellor'))}</option>
                      <option value="admin">${escapeHtml(t('role.admin'))}</option>
                    </select>
                  </div>
                  <div class="field">
                    <label for="adm-u-spec">${escapeHtml(t('profile.specialization'))}</label>
                    <input id="adm-u-spec" type="text" />
                  </div>
                </div>
                <button type="submit" class="btn btn-primary">${escapeHtml(
                  t('admin.createStaffBtn')
                )}</button>
              </form>

              <div class="list-stack">
                ${users
                  .map(
                    (u) => `
                  <div class="list-item">
                    <div class="card-header" style="margin-bottom:0">
                      <strong>${escapeHtml(u.name)} (${escapeHtml(t(`role.${u.role}`))})</strong>
                      <span class="badge ${u.isActive ? 'badge-mint' : 'badge-danger'}">${
                        u.isActive ? escapeHtml(t('app.yes')) : escapeHtml(t('app.no'))
                      }</span>
                    </div>
                    <small class="muted">${escapeHtml(u.email)} • ${escapeHtml(u.department || '')}</small>
                    <div>
                      <button type="button" class="btn btn-ghost btn-sm" data-user-toggle="${escapeHtml(
                        u.id
                      )}" data-next-active="${!u.isActive}">${escapeHtml(
                        u.isActive ? t('admin.deactivate') : t('admin.activate')
                      )}</button>
                    </div>
                  </div>`
                  )
                  .join('')}
              </div>
            </article>

            <article class="card glass-surface">
              <h2>${escapeHtml(t('admin.resourcesTitle'))}</h2>
              <form id="admin-create-res" class="form-stack" style="margin-bottom:14px">
                <div class="field">
                  <label for="adm-r-title">${escapeHtml(t('nav.resources'))}</label>
                  <input id="adm-r-title" type="text" required />
                </div>
                <div class="field">
                  <label for="adm-r-cat">${escapeHtml(t('resources.allCategories'))}</label>
                  <select id="adm-r-cat">
                    <option value="stress">${escapeHtml(t('cat.stress'))}</option>
                    <option value="sleep">${escapeHtml(t('cat.sleep'))}</option>
                    <option value="anxiety">${escapeHtml(t('cat.anxiety'))}</option>
                    <option value="study">${escapeHtml(t('cat.study'))}</option>
                    <option value="relationships">${escapeHtml(t('cat.relationships'))}</option>
                    <option value="crisis">${escapeHtml(t('cat.crisis'))}</option>
                    <option value="mindfulness">${escapeHtml(t('cat.mindfulness'))}</option>
                  </select>
                </div>
                <div class="field">
                  <label for="adm-r-sum">${escapeHtml(t('app.submit'))}</label>
                  <input id="adm-r-sum" type="text" required />
                </div>
                <div class="field">
                  <label for="adm-r-body">${escapeHtml(t('nav.resources'))}</label>
                  <textarea id="adm-r-body" required></textarea>
                </div>
                <button type="submit" class="btn btn-primary">${escapeHtml(
                  t('admin.createResourceBtn')
                )}</button>
              </form>

              <div class="list-stack">
                ${resources
                  .map(
                    (r) => `
                  <div class="list-item">
                    <strong>${escapeHtml(r.title)}</strong>
                    <span class="badge">${escapeHtml(t(`cat.${r.category}`))}</span>
                    <div><button type="button" class="btn btn-danger btn-sm" data-del-res="${escapeHtml(
                      r._id
                    )}">${escapeHtml(t('app.delete'))}</button></div>
                  </div>`
                  )
                  .join('')}
              </div>
            </article>
          </section>

          <section class="card glass-surface">
            <h2>${escapeHtml(t('admin.escalationsTitle'))}</h2>
            <div class="list-stack">
              ${escalations
                .map(
                  (esc) => `
                <div class="list-item">
                  <div class="card-header" style="margin-bottom:0">
                    <strong>${escapeHtml(esc.source)} — ${escapeHtml(formatDate(esc.createdAt, true))}</strong>
                    <span class="badge">${escapeHtml(t(`status.${esc.status}`))}</span>
                  </div>
                  <div class="btn-row">
                    <select class="esc-assign-select" data-esc-sel="${escapeHtml(
                      esc._id
                    )}" style="width:auto">
                      ${counsellors()
                        .map(
                          (co) =>
                            `<option value="${escapeHtml(co.id)}" ${
                              esc.assignedCounsellorId && esc.assignedCounsellorId._id === co.id
                                ? 'selected'
                                : ''
                            }>${escapeHtml(co.name)}</option>`
                        )
                        .join('')}
                    </select>
                    <button type="button" class="btn btn-secondary btn-sm" data-esc-assign="${escapeHtml(
                      esc._id
                    )}">${escapeHtml(t('admin.assignCounsellor'))}</button>
                  </div>
                </div>`
                )
                .join('')}
            </div>
          </section>
        `;

        const canvas = container.querySelector('#pulse-chart-canvas');
        if (canvas && typeof root.Chart === 'function' && (cp.groups || []).length > 0) {
          try {
            const ctx = canvas.getContext('2d');
            if (ctx) {
              state.activeChart = new root.Chart(ctx, {
                type: 'bar',
                data: {
                  labels: cp.groups.map((g) => g.department),
                  datasets: [
                    {
                      label: t('admin.pulseTitle'),
                      data: cp.groups.map((g) => g.avgMoodScore || 0),
                      backgroundColor: 'rgba(18, 128, 97, 0.55)'
                    }
                  ]
                },
                options: {
                  responsive: true,
                  maintainAspectRatio: false,
                  scales: { y: { min: 0, max: 7 } }
                }
              });
            }
          } catch (_e) {
            // ignore headless canvas issues
          }
        }

        container.querySelector('#admin-create-user').addEventListener('submit', async (e) => {
          e.preventDefault();
          const name = container.querySelector('#adm-u-name').value.trim();
          const email = container.querySelector('#adm-u-email').value.trim();
          const password = container.querySelector('#adm-u-pw').value;
          const role = container.querySelector('#adm-u-role').value;
          const specialization = container.querySelector('#adm-u-spec').value.trim();
          if (!name || !email || password.length < 8) {
            showToast(t('validation.passwordLength'), true);
            return;
          }
          try {
            await apiFetch('/api/admin/users', {
              method: 'POST',
              body: { name, email, password, role, specialization }
            });
            const [uRef, oRef] = await Promise.all([
              apiFetch('/api/admin/users'),
              apiFetch('/api/admin/overview')
            ]);
            users = uRef.users || [];
            ov = oRef;
            showToast(t('msg.saved'));
            draw();
          } catch (err) {
            showToast(err.message, true);
          }
        });

        container.querySelectorAll('[data-user-toggle]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const id = btn.getAttribute('data-user-toggle');
            const isActive = btn.getAttribute('data-next-active') === 'true';
            try {
              await apiFetch(`/api/admin/users/${id}/status`, {
                method: 'PATCH',
                body: { isActive }
              });
              const uRef = await apiFetch('/api/admin/users');
              users = uRef.users || [];
              showToast(t('msg.saved'));
              draw();
            } catch (err) {
              showToast(err.message, true);
            }
          });
        });

        container.querySelector('#admin-create-res').addEventListener('submit', async (e) => {
          e.preventDefault();
          const title = container.querySelector('#adm-r-title').value.trim();
          const category = container.querySelector('#adm-r-cat').value;
          const summary = container.querySelector('#adm-r-sum').value.trim();
          const content = container.querySelector('#adm-r-body').value.trim();
          if (!title || !summary || !content) {
            showToast(t('validation.required'), true);
            return;
          }
          try {
            await apiFetch('/api/resources', {
              method: 'POST',
              body: { title, category, summary, content, language: 'all' }
            });
            const rRef = await apiFetch('/api/resources');
            resources = rRef.resources || [];
            showToast(t('msg.saved'));
            draw();
          } catch (err) {
            showToast(err.message, true);
          }
        });

        container.querySelectorAll('[data-del-res]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const id = btn.getAttribute('data-del-res');
            try {
              await apiFetch(`/api/resources/${id}`, { method: 'DELETE' });
              const rRef = await apiFetch('/api/resources');
              resources = rRef.resources || [];
              showToast(t('msg.saved'));
              draw();
            } catch (err) {
              showToast(err.message, true);
            }
          });
        });

        container.querySelectorAll('[data-esc-assign]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const escId = btn.getAttribute('data-esc-assign');
            const sel = container.querySelector(`[data-esc-sel="${escId}"]`);
            if (!sel || !sel.value) return;
            try {
              await apiFetch(`/api/admin/escalations/${escId}/assign`, {
                method: 'PATCH',
                body: { counsellorId: sel.value }
              });
              const eRef = await apiFetch('/api/admin/escalations');
              escalations = eRef.escalations || [];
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

  root.MindCarePagesStaff = { renderCounsellor, renderAdmin };
})(window);
