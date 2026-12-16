const express = require('express');
const { getDbStatus } = require('../config/db');
const { getConfig, isSmtpConfigured, isLlmConfigured } = require('../config/env');
const { HELPLINES } = require('../config/helplines');

const router = express.Router();

router.get('/health', (req, res) => {
  const cfg = getConfig();
  const db = getDbStatus();
  const ok = db.readyState === 1;
  const missingEnv = [];
  if (!cfg.mongodbUri) missingEnv.push('MONGODB_URI');
  if (!cfg.jwtSecret) missingEnv.push('JWT_SECRET');

  return res.status(ok ? 200 : 503).json({
    status: ok ? 'ok' : 'degraded',
    service: 'mindcare',
    timestamp: new Date().toISOString(),
    database: db.status,
    missingEnv,
    integrations: {
      smtpConfigured: isSmtpConfigured(),
      llmConfigured: isLlmConfigured()
    }
  });
});

router.get('/config/public', (req, res) => {
  return res.json({
    helplines: HELPLINES,
    integrations: {
      smtpConfigured: isSmtpConfigured(),
      llmConfigured: isLlmConfigured()
    }
  });
});

module.exports = router;
