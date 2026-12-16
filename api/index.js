const { validateStartupEnv } = require('../src/config/env');
const { connectDB } = require('../src/config/db');
const { createApp } = require('../src/app');

let appInstance = null;

async function ensureDb() {
  const cfg = validateStartupEnv({ requireDb: true });
  await connectDB(cfg.mongodbUri);
}

function getServerlessApp() {
  if (!appInstance) {
    appInstance = createApp({ ensureDb });
  }
  return appInstance;
}

module.exports = async function handler(req, res) {
  try {
    const app = getServerlessApp();
    return app(req, res);
  } catch (err) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: {
          code: err.code || 'STARTUP_ERROR',
          message: err.message || 'Server configuration error.'
        }
      })
    );
  }
};
