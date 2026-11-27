const express = require('express');
const jwt = require('jsonwebtoken');
const env = require('../config/env');

function createAuthRouter() {
  const router = express.Router();

  router.get('/config', (_req, res) => {
    res.json({
      appName: 'TalentAssess AI',
      cutoffPercentage: 75,
      defaultDurationMinutes: 15,
      questionsPerSkill: 1,
      attemptsAllowed: 1,
      demoSessionEnabled: env.allowDemoSession,
      webhookConfigured: Boolean(env.automationEdgeWebhookUrl),
    });
  });

  router.post('/login', (req, res) => {
    const { accessCode, recruiterName = 'Recruiter Admin' } = req.body || {};
    if (!env.jwtSecret || !env.recruiterAccessCode) {
      return res.status(500).json({ error: 'Server authentication environment variables are not configured.' });
    }
    if (!accessCode || accessCode !== env.recruiterAccessCode) {
      return res.status(401).json({ error: 'Invalid recruiter access code.' });
    }

    const token = jwt.sign(
      { name: recruiterName, role: 'recruiter' },
      env.jwtSecret,
      { expiresIn: '12h' }
    );

    return res.json({
      token,
      user: { name: recruiterName, role: 'recruiter' },
    });
  });

  router.post('/demo-session', (req, res) => {
    if (!env.allowDemoSession) {
      return res.status(403).json({ error: 'Demo session is disabled. Please sign in with your recruiter access code.' });
    }
    if (!env.jwtSecret) {
      return res.status(500).json({ error: 'JWT_SECRET is not configured.' });
    }
    const { recruiterName = 'Sarah Jenkins (Lead Recruiter)' } = req.body || {};
    const token = jwt.sign(
      { name: recruiterName, role: 'recruiter', demo: true },
      env.jwtSecret,
      { expiresIn: '12h' }
    );

    return res.json({
      token,
      user: { name: recruiterName, role: 'recruiter' },
    });
  });

  return router;
}

module.exports = { createAuthRouter };
