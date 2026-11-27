const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const env = require('../config/env');

function safeEqual(a, b) {
  if (!a || !b) return false;
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function extractBearerToken(req) {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return '';
}

function requireRecruiterOrApiKey(req, res, next) {
  const apiKeyHeader = req.headers['x-api-key'];
  const bearerToken = extractBearerToken(req);

  // 1. AutomationEdge API key authentication (via x-api-key or Bearer)
  if (env.automationEdgeApiKey) {
    if (safeEqual(apiKeyHeader, env.automationEdgeApiKey) || safeEqual(bearerToken, env.automationEdgeApiKey)) {
      req.auth = { role: 'automationedge', source: 'api_key' };
      return next();
    }
  }

  // 2. Recruiter JWT session authentication
  if (bearerToken && env.jwtSecret) {
    try {
      const payload = jwt.verify(bearerToken, env.jwtSecret);
      req.auth = { role: 'recruiter', ...payload };
      return next();
    } catch (_err) {
      return res.status(401).json({
        error: 'Invalid or expired authentication token.',
      });
    }
  }

  return res.status(401).json({
    error: 'Authentication required. Provide a valid x-api-key header or recruiter Bearer token.',
  });
}

function requireAutomationEdgeAuth(req, res, next) {
  const apiKeyHeader = req.headers['x-api-key'];
  const bearerToken = extractBearerToken(req);

  if (env.automationEdgeApiKey) {
    if (safeEqual(apiKeyHeader, env.automationEdgeApiKey) || safeEqual(bearerToken, env.automationEdgeApiKey)) {
      req.auth = { role: 'automationedge', source: 'api_key' };
      return next();
    }
  }

  // Also allow authenticated recruiter in the UI to trigger/simulate webhook testing
  if (bearerToken && env.jwtSecret) {
    try {
      const payload = jwt.verify(bearerToken, env.jwtSecret);
      req.auth = { role: 'recruiter', ...payload };
      return next();
    } catch (_err) {
      // fall through to 401
    }
  }

  return res.status(401).json({
    error: 'Unauthorized AutomationEdge request. Missing or invalid x-api-key.',
  });
}

module.exports = {
  requireRecruiterOrApiKey,
  requireAutomationEdgeAuth,
};
