const { validateStartupEnv } = require('./config/env');
const { connectDB } = require('./config/db');
const { createApp } = require('./app');

async function startServer() {
  try {
    const cfg = validateStartupEnv({ requireDb: true });
    await connectDB(cfg.mongodbUri);

    const app = createApp();
    app.listen(cfg.port, () => {
      console.log(`MindCare server listening on http://localhost:${cfg.port} (${cfg.nodeEnv})`);
      console.log(
        `Integrations -> SMTP: ${cfg.smtpConfigured ? 'configured' : 'not configured'} | LLM: ${
          cfg.llmConfigured ? 'configured' : 'not configured'
        }`
      );
    });
  } catch (err) {
    console.error(err.message || err);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = { startServer };
