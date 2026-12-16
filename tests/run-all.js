const syntaxCheck = require('./syntax-check');
const i18nCheck = require('./i18n-check');
const smokeApi = require('./smoke-api.test');
const uiMock = require('./ui-mock.test');
const e2eMongo = require('./e2e-mongo.test');

async function main() {
  syntaxCheck.run();
  i18nCheck.run();
  await smokeApi.run();
  await uiMock.run();
  await e2eMongo.run();
  console.log('ALL TESTS COMPLETED.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
