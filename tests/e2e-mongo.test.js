const assert = require('assert');
const http = require('http');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');

async function resolveMongoServer() {
  if (process.env.MONGODB_URI) {
    return { uri: process.env.MONGODB_URI, stop: async () => {} };
  }

  // Try mongodb-memory-server from parent workspace if installed
  let MongoMemoryServer;
  try {
    ({ MongoMemoryServer } = require('mongodb-memory-server'));
  } catch (_e) {
    try {
      ({ MongoMemoryServer } = require('../../node_modules/mongodb-memory-server'));
    } catch (_e2) {
      return null;
    }
  }

  const mongod = await MongoMemoryServer.create();
  return {
    uri: mongod.getUri('mindcare_test'),
    stop: async () => mongod.stop()
  };
}

/**
 * @param {string} baseUrl
 * @param {string} path
 * @param {{ method?: string, token?: string, body?: any }} [options]
 */
async function api(baseUrl, path, { method = 'GET', token, body } = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json();
  return { status: res.status, data };
}

async function run() {
  const mongoInfo = await resolveMongoServer();
  if (!mongoInfo) {
    console.log('SKIP e2e-mongo: no MONGODB_URI and no mongodb-memory-server available.');
    return { skipped: true };
  }

  process.env.JWT_SECRET = 'test-e2e-jwt-secret-must-be-long-enough-12345';
  delete process.env.SMTP_HOST;
  delete process.env.LLM_API_KEY;

  const { connectDB } = require('../src/config/db');
  const { createApp } = require('../src/app');
  const User = require('../src/models/User');
  const MoodEntry = require('../src/models/MoodEntry');
  const Assessment = require('../src/models/Assessment');

  await connectDB(mongoInfo.uri);
  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(undefined)));
  const { port } = /** @type {import('net').AddressInfo} */ (server.address());
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // Seed admin directly in DB
    const adminUser = await User.create({
      name: 'E2E Admin',
      email: 'e2eadmin@mindcare.edu',
      passwordHash: await bcrypt.hash('AdminPass123!', 12),
      role: 'admin',
      consent: { accepted: true, acceptedAt: new Date(), version: '1.0' }
    });

    // 1. Admin login & provisioning 2 counsellors
    const admLogin = await api(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: adminUser.email, password: 'AdminPass123!' }
    });
    assert.strictEqual(admLogin.status, 200);
    const adminToken = admLogin.data.token;

    const c1Res = await api(baseUrl, '/api/admin/users', {
      method: 'POST',
      token: adminToken,
      body: {
        name: 'Counsellor One',
        email: 'c1@mindcare.edu',
        password: 'CounsellorPass123!',
        role: 'counsellor',
        specialization: 'Stress'
      }
    });
    assert.strictEqual(c1Res.status, 201);
    const c1Id = c1Res.data.user.id;

    const c2Res = await api(baseUrl, '/api/admin/users', {
      method: 'POST',
      token: adminToken,
      body: {
        name: 'Counsellor Two',
        email: 'c2@mindcare.edu',
        password: 'CounsellorPass123!',
        role: 'counsellor'
      }
    });
    assert.strictEqual(c2Res.status, 201);

    // 2. Student self-registration (role spoofing rejected/forced to student)
    const stuReg = await api(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Priya Student',
        email: 'priya@mindcare.edu',
        password: 'StudentPass123!',
        department: 'ECE',
        yearOfStudy: '4',
        role: 'admin',
        consentAccepted: true
      }
    });
    assert.strictEqual(stuReg.status, 201);
    assert.strictEqual(stuReg.data.user.role, 'student');
    const studentToken = stuReg.data.token;
    const studentId = stuReg.data.user.id;

    // 3. PHQ-9 with item 9 > 0 -> helplines shown, autoAlertSent: false
    const phqRes = await api(baseUrl, '/api/student/assessments', {
      method: 'POST',
      token: studentToken,
      body: {
        type: 'phq9',
        answers: [1, 1, 1, 1, 1, 0, 0, 0, 1],
        sharedWithCounsellor: false
      }
    });
    assert.strictEqual(phqRes.status, 201);
    assert.strictEqual(phqRes.data.item9Flagged, true);
    assert.strictEqual(phqRes.data.autoAlertSent, false);
    assert.strictEqual(phqRes.data.helplines.emergencyServices.number, '112');

    // 4. Mood entries: one private, one shared
    await api(baseUrl, '/api/student/moods', {
      method: 'POST',
      token: studentToken,
      body: { mood: 'sad', journal: 'Private secret journal', shareWithCounsellor: false }
    });
    await api(baseUrl, '/api/student/moods', {
      method: 'POST',
      token: studentToken,
      body: { mood: 'anxious', journal: 'Shared exam worry', shareWithCounsellor: true }
    });

    // 5. Counsellor views shared student data -> sees ONLY shared mood, NOT private journal; AccessLog created
    const c1Login = await api(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'c1@mindcare.edu', password: 'CounsellorPass123!' }
    });
    const c1Token = c1Login.data.token;

    const sharedView = await api(baseUrl, `/api/counsellor/students/${studentId}/shared`, {
      token: c1Token
    });
    assert.strictEqual(sharedView.status, 200);
    assert.strictEqual(sharedView.data.sharedMoods.length, 1);
    assert.strictEqual(sharedView.data.sharedMoods[0].journal, 'Shared exam worry');
    assert.strictEqual(sharedView.data.sharedAssessments.length, 0);

    const privCheck = await api(baseUrl, '/api/student/privacy', { token: studentToken });
    assert(privCheck.data.accessLogs.length >= 1, 'Access log should record counsellor access');

    // 6. Double-booking prevention
    const slotIso = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const book1 = await api(baseUrl, '/api/appointments', {
      method: 'POST',
      token: studentToken,
      body: { counsellorId: c1Id, mode: 'online', scheduledFor: slotIso, reason: 'Check-in' }
    });
    assert.strictEqual(book1.status, 201);

    const book2 = await api(baseUrl, '/api/appointments', {
      method: 'POST',
      token: studentToken,
      body: { counsellorId: c1Id, mode: 'online', scheduledFor: slotIso, reason: 'Duplicate' }
    });
    assert.strictEqual(book2.status, 409);

    // 7. Urgent request + status progression + Admin privacy boundary
    const urgRes = await api(baseUrl, '/api/urgent', {
      method: 'POST',
      token: studentToken,
      body: {
        consentGiven: true,
        preferredContact: 'phone',
        message: 'Confidential urgent message text for counsellor only'
      }
    });
    assert.strictEqual(urgRes.status, 201);

    const admEsc = await api(baseUrl, '/api/admin/escalations', { token: adminToken });
    assert.strictEqual(admEsc.status, 200);
    assert.strictEqual(admEsc.data.escalations.length, 1);
    assert.strictEqual(admEsc.data.escalations[0].message, undefined, 'Admin MUST NOT see urgent message text');

    // 8. Private session note author-only enforcement
    const noteRes = await api(baseUrl, '/api/counsellor/notes', {
      method: 'POST',
      token: c1Token,
      body: { studentId, note: 'Private clinical note by Counsellor 1' }
    });
    assert.strictEqual(noteRes.status, 201);
    const noteId = noteRes.data.note._id;

    const c2Login = await api(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'c2@mindcare.edu', password: 'CounsellorPass123!' }
    });
    const c2Notes = await api(baseUrl, '/api/counsellor/notes', { token: c2Login.data.token });
    assert.strictEqual(c2Notes.data.notes.length, 0, 'Counsellor 2 must not see Counsellor 1 notes');
    const c2Patch = await api(baseUrl, `/api/counsellor/notes/${noteId}`, {
      method: 'PATCH',
      token: c2Login.data.token,
      body: { note: 'Tamper attempt' }
    });
    assert.strictEqual(c2Patch.status, 404);

    // 9. Campus pulse k-anonymity (<10 hidden vs >=10 visible)
    // ECE currently has 1 student (<10 -> suppressed). Create 10 students in IT (>=10 -> visible).
    const itUsers = [];
    for (let i = 0; i < 10; i += 1) {
      itUsers.push({
        name: `IT Student ${i}`,
        email: `it${i}@mindcare.edu`,
        passwordHash: 'prehashed-dummy',
        role: 'student',
        department: 'IT',
        consent: { accepted: true, acceptedAt: new Date(), version: '1.0' }
      });
    }
    const createdIt = await User.insertMany(itUsers);
    await MoodEntry.create({
      userId: createdIt[0]._id,
      mood: 'calm',
      moodScore: 6,
      journal: 'Should never appear in pulse',
      entryDate: new Date()
    });
    await Assessment.create({
      userId: createdIt[0]._id,
      type: 'gad7',
      answers: [1, 1, 1, 1, 1, 0, 0],
      totalScore: 5,
      maxScore: 21,
      severity: 'mild',
      isValidatedInstrument: true
    });

    const pulse = await api(baseUrl, '/api/admin/campus-pulse', { token: adminToken });
    assert.strictEqual(pulse.status, 200);
    assert.strictEqual(pulse.data.suppressedGroupCount, 1, 'ECE (1 student) must be suppressed');
    assert.strictEqual(pulse.data.groups.length, 1, 'IT (10 students) must be visible');
    assert.strictEqual(pulse.data.groups[0].department, 'IT');
    assert.strictEqual(pulse.data.groups[0].studentCount, 10);

    // 10. Honest unconfigured SMTP & LLM responses + pre-LLM crisis check
    const forgotRes = await api(baseUrl, '/api/auth/forgot-password', {
      method: 'POST',
      body: { email: 'priya@mindcare.edu' }
    });
    assert.strictEqual(forgotRes.status, 503);
    assert.strictEqual(forgotRes.data.error.code, 'SMTP_NOT_CONFIGURED');

    const aiNormal = await api(baseUrl, '/api/assistant/chat', {
      method: 'POST',
      token: studentToken,
      body: { message: 'How can I manage exam stress?' }
    });
    assert.strictEqual(aiNormal.status, 503);
    assert.strictEqual(aiNormal.data.error.code, 'LLM_NOT_CONFIGURED');

    const aiCrisis = await api(baseUrl, '/api/assistant/chat', {
      method: 'POST',
      token: studentToken,
      body: { message: 'I want to end my life' }
    });
    assert.strictEqual(aiCrisis.status, 200);
    assert.strictEqual(aiCrisis.data.crisisTriggered, true);
    assert.strictEqual(aiCrisis.data.helplines.mentalHealthHelplines[0].number, '14416');

    // 11. Export & permanent account deletion
    const expRes = await api(baseUrl, '/api/student/export', { token: studentToken });
    assert.strictEqual(expRes.status, 200);
    assert.strictEqual(expRes.data.moods.length, 2);

    const delRes = await api(baseUrl, '/api/student/account', {
      method: 'DELETE',
      token: studentToken,
      body: { password: 'StudentPass123!' }
    });
    assert.strictEqual(delRes.status, 200);
    assert.strictEqual(delRes.data.deleted, true);

    console.log('PASS e2e-mongo: full RBAC, privacy boundaries, k-anonymity, double-booking, crisis, and export/delete verified.');
    return { skipped: false };
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
    await mongoInfo.stop();
  }
}

if (require.main === module) {
  run().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = { run };
