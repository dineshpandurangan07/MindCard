const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

function isSmtpConfigured() {
  return Boolean(
    process.env.SMTP_HOST &&
      process.env.SMTP_PORT &&
      process.env.SMTP_USER &&
      process.env.SMTP_PASS &&
      process.env.MAIL_FROM
  );
}

function isLlmConfigured() {
  return Boolean(process.env.LLM_API_KEY && process.env.LLM_API_KEY.trim().length > 0);
}

function getConfig() {
  const nodeEnv = process.env.NODE_ENV || 'development';
  const port = Number(process.env.PORT || 3000);
  const mongodbUri = (process.env.MONGODB_URI || '').trim();
  const jwtSecret = (process.env.JWT_SECRET || '').trim();
  const jwtExpiresIn = process.env.JWT_EXPIRES_IN || '7d';
  const clientOrigin = (process.env.CLIENT_ORIGIN || '').trim();
  const appBaseUrl = (process.env.APP_BASE_URL || `http://localhost:${port}`).trim();

  return {
    nodeEnv,
    isProduction: nodeEnv === 'production',
    port: Number.isFinite(port) && port > 0 ? port : 3000,
    mongodbUri,
    jwtSecret,
    jwtExpiresIn,
    clientOrigin,
    appBaseUrl,
    smtpConfigured: isSmtpConfigured(),
    llmConfigured: isLlmConfigured(),
    llmApiUrl: (process.env.LLM_API_URL || 'https://api.openai.com/v1/chat/completions').trim(),
    llmModel: (process.env.LLM_MODEL || 'gpt-4o-mini').trim()
  };
}

function validateStartupEnv({ requireDb = true } = {}) {
  const cfg = getConfig();
  const missing = [];

  if (!cfg.jwtSecret) {
    missing.push('JWT_SECRET (required to sign and verify authentication tokens)');
  } else if (cfg.isProduction && cfg.jwtSecret.length < 32) {
    missing.push('JWT_SECRET (must be at least 32 characters in production)');
  }

  if (requireDb && !cfg.mongodbUri) {
    missing.push('MONGODB_URI (MongoDB Atlas or local MongoDB connection string)');
  }

  if (missing.length > 0) {
    const err = new Error(
      `MindCare startup aborted — missing or invalid environment variables:\n- ${missing.join(
        '\n- '
      )}\nCopy .env.example to .env and configure the required values.`
    );
    err.code = 'ENV_CONFIG_ERROR';
    throw err;
  }

  return cfg;
}

module.exports = {
  getConfig,
  validateStartupEnv,
  isSmtpConfigured,
  isLlmConfigured
};
