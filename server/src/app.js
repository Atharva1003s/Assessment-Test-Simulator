const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const env = require('./config/env');
const { createAuthRouter } = require('./routes/authRoutes');
const { createDashboardRouter } = require('./routes/dashboardRoutes');
const { createJobRouter } = require('./routes/jobRoutes');
const { createCandidateRouter } = require('./routes/candidateRoutes');
const { createAssessmentManagementRouter } = require('./routes/assessmentManagementRoutes');
const { createCandidatePortalRouter } = require('./routes/candidatePortalRoutes');
const { createResultsRouter } = require('./routes/resultsRoutes');
const { createWebhookRouter } = require('./routes/webhookRoutes');

function createApp(db) {
  const app = express();

  const configuredOrigins = env.frontendUrl
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean);
  const allowedOrigins = new Set([
    ...configuredOrigins,
    ...(process.env.RENDER_EXTERNAL_URL ? [process.env.RENDER_EXTERNAL_URL.replace(/\/$/, '')] : []),
    'http://localhost:5173',
    'http://127.0.0.1:5173',
  ]);

  const clientDistPath = path.resolve(__dirname, '../../client/dist');
  const clientIndexHtml = path.join(clientDistPath, 'index.html');
  const hasBuiltClient = env.nodeEnv !== 'test' && fs.existsSync(clientIndexHtml);

  // Serve static frontend assets before API CORS checks so <script type="module" crossorigin> always loads
  if (hasBuiltClient) {
    app.use(express.static(clientDistPath));
  }

  app.use(
    '/api',
    cors((req, callback) => {
      const origin = req.headers.origin ? req.headers.origin.replace(/\/$/, '') : '';
      const host = req.get('host');
      const isSameOrigin = Boolean(
        origin && host && (origin === `https://${host}` || origin === `http://${host}`)
      );

      if (!origin || isSameOrigin || allowedOrigins.has(origin)) {
        return callback(null, { origin: true, credentials: true });
      }
      return callback(new Error(`CORS origin not allowed: ${origin}`));
    })
  );
  app.use(express.json({ limit: '2mb' }));
  if (env.nodeEnv !== 'test') {
    app.use(morgan('dev'));
  }

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'TalentAssess AI API', timestamp: new Date().toISOString() });
  });

  app.use('/api/auth', createAuthRouter());
  app.use('/api/dashboard', createDashboardRouter(db));
  app.use('/api/jobs', createJobRouter(db));
  app.use('/api/candidates', createCandidateRouter(db));

  // Recruiter assessment management routes MUST be mounted before candidate token routes
  app.use('/api/assessments', createAssessmentManagementRouter(db));
  app.use('/api/assessments', createCandidatePortalRouter(db));

  app.use('/api/results', createResultsRouter(db));
  app.use('/api/webhooks', createWebhookRouter(db));

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Serve built React frontend SPA fallback when client/dist exists
  if (hasBuiltClient) {
    app.get('*', (_req, res) => {
      res.sendFile(clientIndexHtml);
    });
  }

  app.use((err, _req, res, _next) => {
    console.error('Unhandled API error:', err);
    res.status(err.status || 500).json({
      error: err.message || 'Internal server error',
    });
  });

  return app;
}

module.exports = { createApp };
