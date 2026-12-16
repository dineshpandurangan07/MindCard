/**
 * Central Helpline Configuration (Single Source of Truth)
 *
 * IMPORTANT — VERIFY BEFORE LAUNCH:
 * Confirm all national, regional, and campus-specific emergency phone numbers,
 * operating hours, and crisis links with your institution's student-welfare
 * office before deploying to students.
 */

const HELPLINES = Object.freeze({
  verifyBeforeLaunchNote:
    'Verify all helpline numbers and campus crisis contacts with your institution before launch.',
  country: 'India',
  emergencyServices: {
    id: 'india-112',
    nameKey: 'helpline.india112.name',
    defaultName: 'National Emergency Number (India)',
    number: '112',
    hours: '24/7',
    descriptionKey: 'helpline.india112.desc',
    defaultDescription: 'Immediate emergency police, medical, and crisis dispatch across India.'
  },
  mentalHealthHelplines: [
    {
      id: 'tele-manas',
      nameKey: 'helpline.teleManas.name',
      defaultName: 'Tele-MANAS (Government of India)',
      number: '14416',
      altNumber: '1-800-891-4416',
      hours: '24/7',
      languages: ['English', 'Tamil', 'Hindi', 'Regional languages'],
      descriptionKey: 'helpline.teleManas.desc',
      defaultDescription:
        'Free 24/7 national mental health helpline offering confidential tele-counselling.'
    },
    {
      id: 'kiran',
      nameKey: 'helpline.kiran.name',
      defaultName: 'KIRAN Mental Health Helpline (Verify Before Launch)',
      number: '1800-599-0019',
      hours: '24/7',
      languages: ['English', 'Tamil', 'Hindi'],
      descriptionKey: 'helpline.kiran.desc',
      defaultDescription: 'Ministry of Social Justice & Empowerment 24/7 mental health support.'
    }
  ],
  campusSupport: {
    id: 'campus-counselling',
    nameKey: 'helpline.campus.name',
    defaultName: 'Campus Student Wellness Centre (Configure Before Launch)',
    number: process.env.CAMPUS_HELPLINE_NUMBER || 'Not configured — use Urgent Support or 14416',
    hours: process.env.CAMPUS_HELPLINE_HOURS || 'Mon–Sat, 9:00 AM – 6:00 PM'
  }
});

module.exports = { HELPLINES };
