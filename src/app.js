const fs = require('fs');
const path = require('path');
const express = require('express');
const helmet = /** @type {any} */ (require('helmet'));
const cors = require('cors');
const { getConfig } = require('./config/env');
const { apiNotFound, errorHandler } = require('./middleware/errorHandler');

const healthRoutes = require('./routes/health');
const authRoutes = require('./routes/auth');
const studentRoutes = require('./routes/student');
const resourceRoutes = require('./routes/resources');
const appointmentRoutes = require('./routes/appointments');
const urgentRoutes = require('./routes/urgent');
const assistantRoutes = require('./routes/assistant');
const counsellorRoutes = require('./routes/counsellor');
const adminRoutes = require('./routes/admin');

/** @param {{ ensureDb?: () => Promise<void> }} [options] */
function createApp({ ensureDb } = {}) {
  const app = express();
  const cfg = getConfig();

  // Required behind Render, Vercel, or reverse proxies for accurate rate limiting
  app.set('trust proxy', 1);

  // Security headers with localhost & deployment-safe CSP
  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          imgSrc: ["'self'", 'data:'],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          frameAncestors: ["'self'"],
          upgradeInsecureRequests: null
        }
      },
      crossOriginEmbedderPolicy: false
    })
  );

  // CORS
  app.use(
    cors({
      origin: cfg.clientOrigin ? cfg.clientOrigin.split(',').map((s) => s.trim()) : true,
      credentials: false
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false, limit: '1mb' }));

  // Optional per-request DB hook (used by serverless entry to reuse cached connection)
  if (typeof ensureDb === 'function') {
    app.use('/api', async (req, res, next) => {
      if (req.path === '/config/public') {
        return next();
      }
      if (req.path === '/health') {
        try {
          await ensureDb();
        } catch (_err) {
          // Let /api/health report degraded status cleanly
        }
        return next();
      }
      try {
        await ensureDb();
        return next();
      } catch (err) {
        if (err && err.code === 'ENV_CONFIG_ERROR') {
          err.statusCode = 503;
        }
        return next(err);
      }
    });
  }

  // API Routes
  app.use('/api', healthRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/student', studentRoutes);
  app.use('/api/resources', resourceRoutes);
  app.use('/api/appointments', appointmentRoutes);
  app.use('/api/urgent', urgentRoutes);
  app.use('/api/assistant', assistantRoutes);
  app.use('/api/counsellor', counsellorRoutes);
  app.use('/api/admin', adminRoutes);

  // Unmatched /api/* -> JSON 404
  app.use('/api', apiNotFound);

  // Serve Chart.js from public/vendor or fallback to node_modules
  const publicDir = path.resolve(__dirname, '../public');
  const publicChartPath = path.join(publicDir, 'vendor/chart.umd.js');
  const nodeChartPath = path.resolve(__dirname, '../node_modules/chart.js/dist/chart.umd.js');

  app.get('/vendor/chart.umd.js', (req, res) => {
    if (fs.existsSync(publicChartPath)) {
      return res.sendFile(publicChartPath);
    }
    if (fs.existsSync(nodeChartPath)) {
      return res.sendFile(nodeChartPath);
    }
    return res.status(404).end();
  });

  if (fs.existsSync(publicDir)) {
    app.use(express.static(publicDir, { index: 'index.html' }));
    app.get('*', (req, res) => {
      return res.sendFile(path.join(publicDir, 'index.html'));
    });
  }

  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
