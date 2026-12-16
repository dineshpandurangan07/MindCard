/**
 * Standardized Public-Domain Screening Instruments (PHQ-9, GAD-7)
 * and Non-Validated Campus Academic Pressure Check.
 *
 * NOTE: PHQ-9 and GAD-7 items are intentionally kept in English until clinically
 * validated Tamil/Hindi translations are integrated.
 */

const RESPONSE_OPTIONS_0_TO_3 = Object.freeze([
  { value: 0, label: 'Not at all' },
  { value: 1, label: 'Several days' },
  { value: 2, label: 'More than half the days' },
  { value: 3, label: 'Nearly every day' }
]);

const ACADEMIC_PRESSURE_OPTIONS = Object.freeze([
  { value: 0, labelKey: 'check.academic.opt0', defaultLabel: 'Never / Not at all' },
  { value: 1, labelKey: 'check.academic.opt1', defaultLabel: 'Occasionally' },
  { value: 2, labelKey: 'check.academic.opt2', defaultLabel: 'Frequently' },
  { value: 3, labelKey: 'check.academic.opt3', defaultLabel: 'Almost every day' }
]);

const PHQ9_QUESTIONS = Object.freeze([
  'Little interest or pleasure in doing things',
  'Feeling down, depressed, or hopeless',
  'Trouble falling or staying asleep, or sleeping too much',
  'Feeling tired or having little energy',
  'Poor appetite or overeating',
  'Feeling bad about yourself — or that you are a failure or have let yourself or your family down',
  'Trouble concentrating on things, such as reading the newspaper or watching television',
  'Moving or speaking so slowly that other people could have noticed? Or the opposite — being so fidgety or restless that you have been moving around a lot more than usual',
  'Thoughts that you would be better off dead, or of hurting yourself in some way'
]);

const GAD7_QUESTIONS = Object.freeze([
  'Feeling nervous, anxious, or on edge',
  'Not being able to stop or control worrying',
  'Worrying too much about different things',
  'Trouble relaxing',
  'Being so restless that it is hard to sit still',
  'Becoming easily annoyed or irritable',
  'Feeling afraid, as if something awful might happen'
]);

const ACADEMIC_PRESSURE_QUESTIONS = Object.freeze([
  {
    key: 'check.academic.q1',
    defaultText: 'Feeling overwhelmed by assignment deadlines, exams, or lab submissions'
  },
  {
    key: 'check.academic.q2',
    defaultText: 'Worrying about grades, CGPA, placements, or family academic expectations'
  },
  {
    key: 'check.academic.q3',
    defaultText: 'Skipping meals, breaks, or sleep because of coursework pressure'
  },
  {
    key: 'check.academic.q4',
    defaultText: 'Struggling to focus or start studying due to burnout or exhaustion'
  },
  {
    key: 'check.academic.q5',
    defaultText: 'Comparing yourself negatively with peers in class or campus projects'
  },
  {
    key: 'check.academic.q6',
    defaultText: 'Feeling unable to talk openly about academic stress with faculty or family'
  }
]);

function scorePhq9(answers) {
  const totalScore = answers.reduce((sum, val) => sum + val, 0);
  let severity = 'minimal';
  if (totalScore >= 20) severity = 'severe';
  else if (totalScore >= 15) severity = 'moderately_severe';
  else if (totalScore >= 10) severity = 'moderate';
  else if (totalScore >= 5) severity = 'mild';

  return {
    totalScore,
    maxScore: 27,
    severity,
    item9Score: answers[8] || 0,
    isValidatedInstrument: true
  };
}

function scoreGad7(answers) {
  const totalScore = answers.reduce((sum, val) => sum + val, 0);
  let severity = 'minimal';
  if (totalScore >= 15) severity = 'severe';
  else if (totalScore >= 10) severity = 'moderate';
  else if (totalScore >= 5) severity = 'mild';

  return {
    totalScore,
    maxScore: 21,
    severity,
    item9Score: 0,
    isValidatedInstrument: true
  };
}

function scoreAcademicPressure(answers) {
  const totalScore = answers.reduce((sum, val) => sum + val, 0);
  let severity = 'low';
  if (totalScore >= 12) severity = 'high_pressure';
  else if (totalScore >= 6) severity = 'moderate_pressure';

  return {
    totalScore,
    maxScore: 18,
    severity,
    item9Score: 0,
    isValidatedInstrument: false
  };
}

function getInstrumentsPayload() {
  return {
    phq9: {
      type: 'phq9',
      isValidatedInstrument: true,
      keepEnglishNote: true,
      timeframe: 'Over the last 2 weeks, how often have you been bothered by any of the following problems?',
      questions: PHQ9_QUESTIONS,
      options: RESPONSE_OPTIONS_0_TO_3,
      maxScore: 27
    },
    gad7: {
      type: 'gad7',
      isValidatedInstrument: true,
      keepEnglishNote: true,
      timeframe: 'Over the last 2 weeks, how often have you been bothered by the following problems?',
      questions: GAD7_QUESTIONS,
      options: RESPONSE_OPTIONS_0_TO_3,
      maxScore: 21
    },
    academic_pressure: {
      type: 'academic_pressure',
      isValidatedInstrument: false,
      keepEnglishNote: false,
      questions: ACADEMIC_PRESSURE_QUESTIONS,
      options: ACADEMIC_PRESSURE_OPTIONS,
      maxScore: 18
    }
  };
}

module.exports = {
  PHQ9_QUESTIONS,
  GAD7_QUESTIONS,
  ACADEMIC_PRESSURE_QUESTIONS,
  scorePhq9,
  scoreGad7,
  scoreAcademicPressure,
  getInstrumentsPayload
};
