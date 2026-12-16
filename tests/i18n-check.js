const assert = require('assert');
const { TRANSLATIONS } = require('../public/js/i18n');

function run() {
  const langs = ['en', 'ta', 'hi'];
  const baseKeys = Object.keys(TRANSLATIONS.en).sort();

  for (const lang of langs) {
    const dict = TRANSLATIONS[lang];
    assert(dict && typeof dict === 'object', `Missing language dictionary: ${lang}`);
    const keys = Object.keys(dict).sort();

    const missing = baseKeys.filter((k) => !Object.prototype.hasOwnProperty.call(dict, k));
    const extra = keys.filter((k) => !Object.prototype.hasOwnProperty.call(TRANSLATIONS.en, k));
    const empty = keys.filter((k) => typeof dict[k] !== 'string' || dict[k].trim().length === 0);

    assert.strictEqual(
      missing.length,
      0,
      `[${lang}] Missing keys compared to en: ${missing.join(', ')}`
    );
    assert.strictEqual(
      extra.length,
      0,
      `[${lang}] Extra keys not in en: ${extra.join(', ')}`
    );
    assert.strictEqual(
      empty.length,
      0,
      `[${lang}] Empty translation values: ${empty.join(', ')}`
    );
  }

  console.log(`PASS i18n-check: ${baseKeys.length} keys verified identical across en, ta, hi.`);
}

if (require.main === module) {
  run();
}

module.exports = { run };
