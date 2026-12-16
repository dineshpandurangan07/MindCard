(function (root) {
  async function renderAssistant(container) {
    const { state, t, escapeHtml, showToast } = root.MindCareState;
    const { apiFetch } = root.MindCareApi;

    container.innerHTML = `<section class="card glass-surface"><p>${escapeHtml(t('app.loading'))}</p></section>`;
    try {
      const status = await apiFetch('/api/assistant/status');
      const llmConfigured = Boolean(status.llmConfigured);
      const messages = [];
      let crisisBannerData = null;

      function draw() {
        container.innerHTML = `
          <section class="card glass-surface">
            <h1>${escapeHtml(t('assistant.title'))}</h1>
            <div class="banner" style="margin:10px 0">${escapeHtml(t('assistant.disclosure'))}</div>
            ${
              !llmConfigured
                ? `<div class="banner banner-warn" id="assistant-disabled-banner" style="margin-bottom:12px">${escapeHtml(
                    t('assistant.disabledBanner')
                  )}</div>`
                : ''
            }
            ${
              crisisBannerData
                ? `<div class="banner banner-danger" id="assistant-crisis-box" style="margin-bottom:12px">
                    <h2 style="margin-top:0">${escapeHtml(t('assistant.crisisAlertTitle'))}</h2>
                    ${root.MindCareComponents.renderHelplinesBlock(crisisBannerData.helplines)}
                    <div class="btn-row" style="margin-top:12px">
                      <button type="button" id="assistant-escalate-btn" class="btn btn-danger">${escapeHtml(
                        t('assistant.escalateBtn')
                      )}</button>
                    </div>
                  </div>`
                : ''
            }

            <div class="chat-log" id="assistant-chat-log" aria-live="polite">
              ${messages
                .map(
                  (m) => `
                <div class="chat-bubble ${m.role === 'user' ? 'user' : 'assistant'}">${escapeHtml(
                    m.content
                  )}</div>`
                )
                .join('')}
            </div>

            <form id="assistant-form" class="form-stack" style="margin-top:12px">
              <div class="field">
                <label for="assistant-input" class="sr-only">${escapeHtml(t('assistant.placeholder'))}</label>
                <input
                  id="assistant-input"
                  type="text"
                  placeholder="${escapeHtml(t('assistant.placeholder'))}"
                  ${!llmConfigured ? 'disabled' : ''}
                />
              </div>
              <div class="btn-row">
                <button type="submit" class="btn btn-primary" ${!llmConfigured ? 'disabled' : ''}>${escapeHtml(
                  t('assistant.send')
                )}</button>
                <button type="button" class="btn btn-ghost" data-nav-route="breathing">${escapeHtml(
                  t('nav.breathing')
                )}</button>
                <button type="button" class="btn btn-danger" data-nav-route="urgent">${escapeHtml(
                  t('nav.urgent')
                )}</button>
              </div>
            </form>
          </section>
        `;

        const escBtn = container.querySelector('#assistant-escalate-btn');
        if (escBtn) {
          escBtn.addEventListener('click', async () => {
            try {
              await apiFetch('/api/urgent', {
                method: 'POST',
                body: {
                  consentGiven: true,
                  source: 'assistant_escalation',
                  preferredContact: 'phone',
                  message: 'Student requested counsellor callback after crisis safety check in assistant.'
                }
              });
              escBtn.disabled = true;
              showToast(t('assistant.escalatedOk'));
            } catch (err) {
              showToast(err.message, true);
            }
          });
        }

        container.querySelector('#assistant-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const input = container.querySelector('#assistant-input');
          const text = input.value.trim();
          if (!text) return;

          messages.push({ role: 'user', content: text });
          input.value = '';
          draw();

          try {
            const res = await apiFetch('/api/assistant/chat', {
              method: 'POST',
              body: {
                message: text,
                language: state.lang,
                history: messages.slice(-6)
              }
            });

            if (res.crisisTriggered) {
              crisisBannerData = res;
              messages.push({
                role: 'assistant',
                content: t(res.replyKey || 'assistant.crisisFallbackReply')
              });
            } else if (res.reply) {
              messages.push({ role: 'assistant', content: res.reply });
            }
            draw();
          } catch (err) {
            showToast(err.message, true);
            draw();
          }
        });
      }

      draw();
    } catch (err) {
      showToast(err.message, true);
    }
  }

  root.MindCarePagesAssistant = { renderAssistant };
})(window);
