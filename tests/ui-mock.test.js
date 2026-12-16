const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const PUBLIC_DIR = path.resolve(__dirname, '../public');

function makeMockFetch(activeRole = 'student') {
  const users = {
    student: {
      id: 'stu1',
      name: 'Arjun Student',
      email: 'student@mindcare.edu',
      role: 'student',
      department: 'CSE',
      yearOfStudy: '4',
      preferredLanguage: 'en',
      privacySettings: {
        shareMoodsDefault: false,
        shareAssessmentsWithCounsellor: false,
        shareSafetyPlanWithCounsellor: false,
        allowUrgentFollowUp: true,
        anonymousCampusPulse: true
      }
    },
    counsellor: {
      id: 'couns1',
      name: 'Dr. Ananya',
      email: 'counsellor@mindcare.edu',
      role: 'counsellor',
      specialization: 'Anxiety & Stress',
      modes: ['online', 'offline'],
      availableHours: 'Mon-Fri 9-5',
      officeLocation: 'Block B'
    },
    admin: {
      id: 'adm1',
      name: 'Campus Admin',
      email: 'admin@mindcare.edu',
      role: 'admin',
      department: 'Admin'
    }
  };

  let currentRole = activeRole;

  return async function mockFetch(url) {
    const u = String(url);
    const jsonRes = (data, status = 200) => ({
      ok: status >= 200 && status < 300,
      status,
      headers: { get: () => 'application/json' },
      json: async () => data,
      text: async () => JSON.stringify(data)
    });

    if (u.startsWith('/api/config/public')) {
      return jsonRes({
        helplines: {
          emergencyServices: {
            nameKey: 'helpline.india112.name',
            number: '112',
            hours: '24/7',
            descriptionKey: 'helpline.india112.desc'
          },
          mentalHealthHelplines: [
            {
              nameKey: 'helpline.teleManas.name',
              number: '14416',
              hours: '24/7',
              descriptionKey: 'helpline.teleManas.desc'
            }
          ],
          campusSupport: {
            nameKey: 'helpline.campus.name',
            number: '14416',
            hours: '9-5'
          }
        },
        integrations: { smtpConfigured: false, llmConfigured: false }
      });
    }

    if (u.startsWith('/api/auth/me')) return jsonRes({ user: users[currentRole] });
    if (u.startsWith('/api/auth/login')) {
      return jsonRes({ token: 'mock-jwt', user: users[currentRole] });
    }
    if (u.startsWith('/api/student/dashboard')) {
      return jsonRes({
        greetingName: users.student.name,
        todayMood: { mood: 'calm', entryDate: new Date().toISOString() },
        nextAppointment: null,
        suggestedNextStepKey: 'dashboard.suggest.resources'
      });
    }
    if (u.startsWith('/api/student/assessments/questions')) {
      return jsonRes({
        instruments: {
          phq9: {
            type: 'phq9',
            isValidatedInstrument: true,
            keepEnglishNote: true,
            timeframe: 'Last 2 weeks',
            questions: ['Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q6', 'Q7', 'Q8', 'Q9'],
            options: [
              { value: 0, label: 'Not at all' },
              { value: 1, label: 'Several days' },
              { value: 2, label: 'More than half' },
              { value: 3, label: 'Nearly every day' }
            ],
            maxScore: 27
          },
          gad7: {
            type: 'gad7',
            isValidatedInstrument: true,
            keepEnglishNote: true,
            questions: ['G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7'],
            options: [{ value: 0, label: 'Not at all' }],
            maxScore: 21
          },
          academic_pressure: {
            type: 'academic_pressure',
            isValidatedInstrument: false,
            keepEnglishNote: false,
            questions: [{ key: 'check.academic.q1' }],
            options: [{ value: 0, labelKey: 'check.academic.opt0' }],
            maxScore: 18
          }
        }
      });
    }
    if (u.startsWith('/api/student/assessments')) return jsonRes({ assessments: [] });
    if (u.startsWith('/api/student/moods')) return jsonRes({ entries: [], chart30Days: [] });
    if (u.startsWith('/api/student/safety-plan')) return jsonRes({ safetyPlan: {}, helplines: null });
    if (u.startsWith('/api/student/privacy')) {
      return jsonRes({
        privacySettings: users.student.privacySettings,
        accessLogs: [
          {
            counsellorName: 'Dr. Ananya',
            dataType: 'shared_moods',
            recordCount: 2,
            accessedAt: new Date().toISOString()
          }
        ]
      });
    }
    if (u.startsWith('/api/assistant/status')) return jsonRes({ llmConfigured: false, helplines: null });
    if (u.startsWith('/api/resources')) {
      return jsonRes({
        resources: [
          {
            _id: 'r1',
            title: 'Grounding Guide',
            summary: '5-4-3-2-1 method',
            content: 'Breathe slowly.',
            category: 'anxiety',
            readTimeMinutes: 3
          }
        ]
      });
    }
    if (u.startsWith('/api/appointments/counsellors')) {
      return jsonRes({
        counsellors: [
          {
            id: 'couns1',
            name: 'Dr. Ananya',
            specialization: 'Anxiety',
            modes: ['online', 'offline'],
            availableHours: 'Mon-Fri',
            officeLocation: 'Block B'
          }
        ]
      });
    }
    if (u.startsWith('/api/appointments')) return jsonRes({ appointments: [], reminders: [] });
    if (u.startsWith('/api/urgent/mine')) return jsonRes({ urgentRequests: [], helplines: null });
    if (u.startsWith('/api/urgent/queue')) return jsonRes({ urgentRequests: [] });
    if (u.startsWith('/api/counsellor/students')) return jsonRes({ students: [] });
    if (u.startsWith('/api/counsellor/notes')) return jsonRes({ notes: [] });
    if (u.startsWith('/api/admin/overview')) {
      return jsonRes({ counts: { students: 12, counsellors: 2, resources: 6 } });
    }
    if (u.startsWith('/api/admin/campus-pulse')) {
      return jsonRes({ minGroupSize: 10, suppressedGroupCount: 1, groups: [] });
    }
    if (u.startsWith('/api/admin/users')) return jsonRes({ users: [users.counsellor] });
    if (u.startsWith('/api/admin/escalations')) return jsonRes({ escalations: [] });

    return jsonRes({ ok: true });
  };
}

function bootSpaForRole(role) {
  const html = fs.readFileSync(path.join(PUBLIC_DIR, 'index.html'), 'utf8');
  const dom = new JSDOM(html, {
    url: 'http://localhost:3000/',
    runScripts: 'outside-only'
  });

  const errors = [];
  const win = dom.window;
  win.console.error = (...args) => errors.push(args.join(' '));
  win.addEventListener('error', (e) => errors.push(e.message || 'Window error'));
  win.addEventListener('unhandledrejection', (e) => errors.push(String(e.reason)));

  if (role) {
    win.localStorage.setItem('mindcare_token', 'mock-jwt');
  }
  win.fetch = makeMockFetch(role || 'student');
  win.HTMLCanvasElement.prototype.getContext = () => ({});
  win.Chart = function MockChart() {
    this.destroy = () => {};
  };

  const scriptFiles = [
    'i18n.js',
    'state.js',
    'api.js',
    'components.js',
    'pages-auth.js',
    'pages-student.js',
    'pages-assistant.js',
    'pages-staff.js',
    'app.js'
  ];

  for (const file of scriptFiles) {
    const code = fs.readFileSync(path.join(PUBLIC_DIR, 'js', file), 'utf8');
    win.eval(code);
  }

  return { dom, win, errors };
}

async function flush() {
  await new Promise((r) => setTimeout(r, 40));
}

async function run() {
  // 1. Guest (Default Login Card + Landing) + Language Switching (en -> ta -> hi)
  {
    const { win, errors } = bootSpaForRole(null);
    await win.MindCareApp.initApp();
    await flush();
    assert(win.document.getElementById('login-email'), 'Login Mail ID input present on initial load');
    assert(win.document.getElementById('login-password'), 'Login Password input present on initial load');
    assert(win.document.getElementById('login-remember'), 'Remember me checkbox present');
    assert(win.document.body.textContent.includes('Forgot password?'), 'Forgot password link rendered');

    await win.MindCareApp.navigate('landing');
    await flush();
    assert(win.document.body.textContent.includes('A Calm, Confidential Space'), 'Landing English text');

    const langSelect = win.document.getElementById('lang-select');
    langSelect.value = 'ta';
    langSelect.dispatchEvent(new win.Event('change'));
    await flush();
    assert(win.document.body.textContent.includes('மைன்ட்கேர்'), 'Tamil text rendered');

    langSelect.value = 'hi';
    langSelect.dispatchEvent(new win.Event('change'));
    await flush();
    assert(win.document.body.textContent.includes('माइंडकेयर'), 'Hindi text rendered');

    // Open & close emergency dialog
    win.document.getElementById('emergency-open-btn').click();
    assert.strictEqual(win.document.getElementById('emergency-modal').classList.contains('hidden'), false);
    assert(win.document.getElementById('emergency-modal-body').textContent.includes('14416'));
    win.document.getElementById('emergency-close-btn').click();
    assert.strictEqual(win.document.getElementById('emergency-modal').classList.contains('hidden'), true);

    assert.strictEqual(errors.length, 0, `Guest UI errors: ${errors.join('; ')}`);
  }

  // 2. Student Role: traverse all student pages
  {
    const { win, errors } = bootSpaForRole('student');
    await win.MindCareApp.initApp();
    await flush();

    const routes = [
      'dashboard',
      'self-check',
      'mood',
      'assistant',
      'booking',
      'urgent',
      'safety-plan',
      'breathing',
      'resources',
      'privacy',
      'profile'
    ];

    for (const r of routes) {
      await win.MindCareApp.navigate(r);
      await flush();
      assert(win.document.getElementById('app-view').innerHTML.length > 50, `Empty view for ${r}`);
    }

    // Verify AI assistant disabled banner when llmConfigured is false
    await win.MindCareApp.navigate('assistant');
    await flush();
    assert(win.document.getElementById('assistant-disabled-banner'), 'AI disabled banner must be shown');
    assert.strictEqual(win.document.getElementById('assistant-input').disabled, true);

    // Verify PHQ-9 English note when Tamil is active
    win.MindCareState.setLang('ta');
    await win.MindCareApp.navigate('self-check');
    await flush();
    assert(
      win.document.body.textContent.includes('ஆங்கிலத்தில்'),
      'Tamil note explaining standardized English PHQ-9/GAD-7 items should be shown'
    );

    assert.strictEqual(errors.length, 0, `Student UI errors: ${errors.join('; ')}`);
  }

  // 3. Counsellor Role
  {
    const { win, errors } = bootSpaForRole('counsellor');
    await win.MindCareApp.initApp();
    await flush();
    assert(win.document.body.textContent.includes('Counsellor Workspace'));
    assert.strictEqual(errors.length, 0, `Counsellor UI errors: ${errors.join('; ')}`);
  }

  // 4. Admin Role
  {
    const { win, errors } = bootSpaForRole('admin');
    await win.MindCareApp.initApp();
    await flush();
    assert(win.document.body.textContent.includes('Admin Governance'));
    assert(win.document.body.textContent.includes('Strict Privacy Boundary'));
    assert.strictEqual(errors.length, 0, `Admin UI errors: ${errors.join('; ')}`);
  }

  console.log('PASS ui-mock: all 3 roles + guest + en/ta/hi language switching rendered with 0 JS errors.');
}

if (require.main === module) {
  run().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = { run };
