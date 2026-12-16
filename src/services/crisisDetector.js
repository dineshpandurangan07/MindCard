/**
 * Rule-based Crisis Phrase Detector (Pre-LLM Safety Layer)
 * Runs synchronously BEFORE any LLM call across English, Tamil, and Hindi
 * (including common transliterations).
 */

const ENGLISH_CRISIS_PATTERNS = [
  /\bkill\s*myself\b/i,
  /\bend\s*(my|it\s*all|this)\s*(life)?\b/i,
  /\bsuicid(e|al)\b/i,
  /\bwant\s*to\s*die\b/i,
  /\bbetter\s*off\s*dead\b/i,
  /\bhurt\s*myself\b/i,
  /\bself[\s-]*harm\b/i,
  /\bcut(ting)?\s*myself\b/i,
  /\boverdose\b/i,
  /\bno\s*reason\s*to\s*live\b/i,
  /\bcan'?t\s*go\s*on\b/i,
  /\btake\s*my\s*(own\s*)?life\b/i
];

const TAMIL_CRISIS_PATTERNS = [
  /தற்கொலை/u,
  /சாக\s*வேண்டும்/u,
  /சாகணும்/u,
  /வாழ\s*பிடிக்கவில்லை/u,
  /வாழ\s*விருப்பமில்லை/u,
  /என்னை\s*நானே\s*காயப்படுத்த/u,
  /உயிரை\s*மாய்த்து/u,
  /\btharkolai\b/i,
  /\bsaganum\b/i,
  /\bsaaganum\b/i,
  /\bvaazha\s*pidikkala\b/i,
  /\buyirai\s*maaythu\b/i
];

const HINDI_CRISIS_PATTERNS = [
  /आत्महत्या/u,
  /खुदकुशी/u,
  /मरना\s*चाहता/u,
  /मरना\s*चाहती/u,
  /मर\s*जाना\s*चाहता/u,
  /जीना\s*नहीं\s*चाहता/u,
  /जीना\s*नहीं\s*चाहती/u,
  /खुद\s*को\s*नुकसान/u,
  /जान\s*दे\s*दूंगा/u,
  /जान\s*दे\s*दूँगी/u,
  /\baatmahatya\b/i,
  /\bkhudkushi\b/i,
  /\bmarna\s*chahta\b/i,
  /\bmarna\s*chahti\b/i,
  /\bjeena\s*nahi\b/i,
  /\bjaan\s*de\s*du\b/i
];

function detectCrisis(text) {
  const input = String(text || '').trim();
  if (!input) {
    return { triggered: false, matchedLanguages: [] };
  }

  const matchedLanguages = [];
  if (ENGLISH_CRISIS_PATTERNS.some((re) => re.test(input))) {
    matchedLanguages.push('en');
  }
  if (TAMIL_CRISIS_PATTERNS.some((re) => re.test(input))) {
    matchedLanguages.push('ta');
  }
  if (HINDI_CRISIS_PATTERNS.some((re) => re.test(input))) {
    matchedLanguages.push('hi');
  }

  return {
    triggered: matchedLanguages.length > 0,
    matchedLanguages
  };
}

module.exports = { detectCrisis };
