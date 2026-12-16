const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { validateStartupEnv } = require('./config/env');
const { connectDB } = require('./config/db');
const User = require('./models/User');
const Resource = require('./models/Resource');

const BCRYPT_ROUNDS = 12;

const SAMPLE_RESOURCES = [
  {
    title: '5-Minute Grounding Technique for Exam Anxiety',
    summary: 'Use the 5-4-3-2-1 sensory reset before viva, lab evaluations, or semester exams.',
    content:
      'When your heart races before an exam, gently shift attention from worried predictions to your immediate surroundings. Name 5 things you can see, 4 things you can physically feel, 3 sounds you can hear, 2 scents you notice, and 1 steady exhale. Pair this with slow nasal breathing for 60 seconds before reading the question paper.',
    category: 'anxiety',
    language: 'all',
    readTimeMinutes: 3
  },
  {
    title: 'Resetting Sleep After Late-Night Coding or Study Sprints',
    summary: 'Practical steps to protect circadian rhythm during project deadlines.',
    content:
      'Avoid bright blue-lit screens 30 minutes before sleep, keep wake-up times within a 60-minute window even on weekends, and move caffeine before 2:00 PM. If your mind keeps debugging or rehearsing notes in bed, keep a notepad nearby to park tomorrow’s first step so your brain can rest.',
    category: 'sleep',
    language: 'all',
    readTimeMinutes: 4
  },
  {
    title: 'Breaking Overwhelm with the 25-Minute Study Anchor',
    summary: 'Reduce procrastination and academic paralysis using small, compassionate sprints.',
    content:
      'Large final-year projects feel heavy when framed as one giant task. Choose a single 25-minute deliverable (e.g., drafting one API route or reading 3 pages), silence non-urgent notifications, and take a 5-minute stretch break away from your desk afterward.',
    category: 'study',
    language: 'all',
    readTimeMinutes: 4
  },
  {
    title: 'Setting Healthy Boundaries with Peers & Family Expectations',
    summary: 'How to communicate workload stress honestly without guilt.',
    content:
      'College students often carry silent expectations around grades, placements, and constant availability. Practice clear, calm phrases such as: "I care about staying connected, and I am protecting two hours tonight to finish my coursework and rest."',
    category: 'relationships',
    language: 'all',
    readTimeMinutes: 5
  },
  {
    title: 'Box Breathing & Physiological Sigh Guide',
    summary: 'Two evidence-informed breathing patterns to calm an activated nervous system.',
    content:
      'Box Breathing: inhale 4 seconds, hold 4 seconds, exhale 4 seconds, hold 4 seconds. Physiological Sigh: take a deep inhale through your nose, add a quick second top-off sip of air, then release a long, unhurried exhale through your mouth. Repeat 3 to 5 times.',
    category: 'mindfulness',
    language: 'all',
    readTimeMinutes: 3
  },
  {
    title: 'When to Reach Out for Immediate Crisis Support',
    summary: 'Recognising warning signs and connecting with 24/7 confidential helplines.',
    content:
      'If distress feels unbearable, or if thoughts of self-harm appear, you do not have to carry it alone. Call Tele-MANAS at 14416 (24/7 free national mental health helpline in India), dial 112 for emergency dispatch, or submit a consent-gated Urgent Support request to reach a campus counsellor.',
    category: 'crisis',
    language: 'all',
    readTimeMinutes: 3
  }
];

async function seed() {
  const cfg = validateStartupEnv({ requireDb: true });
  await connectDB(cfg.mongodbUri);

  const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@mindcare.edu').toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@MindCare123';
  const counsellorEmail = (process.env.SEED_COUNSELLOR_EMAIL || 'counsellor@mindcare.edu').toLowerCase();
  const counsellorPassword = process.env.SEED_COUNSELLOR_PASSWORD || 'Counsellor@MindCare123';
  const studentEmail = (process.env.SEED_STUDENT_EMAIL || 'student@mindcare.edu').toLowerCase();
  const studentPassword = process.env.SEED_STUDENT_PASSWORD || 'Student@MindCare123';

  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({
      name: 'Campus Wellness Admin',
      email: adminEmail,
      passwordHash: await bcrypt.hash(adminPassword, BCRYPT_ROUNDS),
      role: 'admin',
      department: 'Administration',
      yearOfStudy: 'Staff',
      consent: { accepted: true, acceptedAt: new Date(), version: '1.0' }
    });
    console.log(`Created Admin account: ${adminEmail}`);
  } else {
    console.log(`Admin account already exists: ${adminEmail}`);
  }

  let counsellor = await User.findOne({ email: counsellorEmail });
  if (!counsellor) {
    counsellor = await User.create({
      name: 'Dr. Ananya Krishnan',
      email: counsellorEmail,
      passwordHash: await bcrypt.hash(counsellorPassword, BCRYPT_ROUNDS),
      role: 'counsellor',
      department: 'Student Wellness Centre',
      yearOfStudy: 'Staff',
      specialization: 'Academic Stress, Anxiety & Student Wellbeing',
      bio: 'Licensed campus counsellor supporting undergraduate and final-year engineering students.',
      modes: ['online', 'offline'],
      availableHours: 'Mon–Fri, 09:30–17:00',
      officeLocation: 'Block B, Room 204 (Wellness Wing)',
      consent: { accepted: true, acceptedAt: new Date(), version: '1.0' }
    });
    console.log(`Created Demo Counsellor account: ${counsellorEmail}`);
  } else {
    console.log(`Demo Counsellor already exists: ${counsellorEmail}`);
  }

  let demoStudent = await User.findOne({ email: studentEmail });
  if (!demoStudent) {
    demoStudent = await User.create({
      name: 'Arjun Mehta',
      email: studentEmail,
      passwordHash: await bcrypt.hash(studentPassword, BCRYPT_ROUNDS),
      role: 'student',
      department: 'Computer Science & Engineering',
      yearOfStudy: '4',
      consent: { accepted: true, acceptedAt: new Date(), version: '1.0' }
    });
    console.log(`Created Demo Student account: ${studentEmail}`);
  } else {
    console.log(`Demo Student already exists: ${studentEmail}`);
  }

  let insertedResources = 0;
  for (const item of SAMPLE_RESOURCES) {
    const exists = await Resource.findOne({ title: item.title }).select('_id');
    if (!exists) {
      await Resource.create({ ...item, createdBy: admin._id, isPublished: true });
      insertedResources += 1;
    }
  }
  console.log(`Resources seeded: ${insertedResources} new (${SAMPLE_RESOURCES.length} total sample templates).`);

  await mongoose.disconnect();
}

if (require.main === module) {
  seed()
    .then(() => {
      console.log('MindCare seed completed.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed failed:', err.message || err);
      process.exit(1);
    });
}

module.exports = { seed, SAMPLE_RESOURCES };
