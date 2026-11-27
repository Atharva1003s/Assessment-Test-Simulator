const crypto = require('crypto');
const http = require('http');
const https = require('https');
const { URL } = require('url');
const env = require('../config/env');

function signPayload(payloadString) {
  if (!env.automationEdgeWebhookSecret) return '';
  return crypto
    .createHmac('sha256', env.automationEdgeWebhookSecret)
    .update(payloadString)
    .digest('hex');
}

function postJson(targetUrl, payload, headers = {}) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(targetUrl);
    const body = JSON.stringify(payload);
    const transport = parsed.protocol === 'https:' ? https : http;

    const req = transport.request(
      {
        hostname: parsed.hostname,
        port: parsed.port || (parsed.protocol === 'https:' ? 443 : 80),
        path: `${parsed.pathname}${parsed.search}`,
        method: 'POST',
        timeout: 8000,
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(body),
          ...headers,
        },
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => {
          raw += chunk;
        });
        res.on('end', () => {
          let parsedBody = raw;
          try {
            parsedBody = JSON.parse(raw);
          } catch (_e) {
            // keep text
          }
          resolve({ statusCode: res.statusCode, body: parsedBody });
        });
      }
    );

    req.on('timeout', () => {
      req.destroy(new Error('Webhook request timed out'));
    });

    req.on('error', (err) => {
      reject(err);
    });

    req.write(body);
    req.end();
  });
}

async function sendAssessmentResultToAutomationEdge(db, payload, overrideUrl = null) {
  const targetUrl = overrideUrl || env.automationEdgeWebhookUrl;
  const now = new Date().toISOString();

  if (!targetUrl) {
    db.run(
      `INSERT INTO integration_logs (
        direction, endpoint, method, candidate_id, assessment_id,
        request_payload, response_payload, http_status, delivery_status, error_message, created_at
      ) VALUES ('OUTBOUND', 'UNCONFIGURED', 'POST', ?, ?, ?, ?, NULL, 'PENDING', ?, ?)`,
      [
        payload.candidate_id,
        payload.assessment_id,
        JSON.stringify(payload),
        null,
        'AUTOMATIONEDGE_WEBHOOK_URL is not configured',
        now,
      ]
    );
    return {
      delivered: false,
      delivery_status: 'PENDING',
      message: 'AUTOMATIONEDGE_WEBHOOK_URL is not configured in environment variables.',
    };
  }

  const bodyStr = JSON.stringify(payload);
  const signature = signPayload(bodyStr);

  const headers = {};
  if (env.automationEdgeApiKey) {
    headers['x-api-key'] = env.automationEdgeApiKey;
  }
  if (signature) {
    headers['x-webhook-signature'] = signature;
  }

  try {
    const response = await postJson(targetUrl, payload, headers);
    const isOk = response.statusCode >= 200 && response.statusCode < 300;
    const statusLabel = isOk ? 'SUCCESS' : 'FAILED';

    db.run(
      `INSERT INTO integration_logs (
        direction, endpoint, method, candidate_id, assessment_id,
        request_payload, response_payload, http_status, delivery_status, error_message, created_at
      ) VALUES ('OUTBOUND', ?, 'POST', ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        targetUrl,
        payload.candidate_id,
        payload.assessment_id,
        bodyStr,
        JSON.stringify(response.body),
        response.statusCode,
        statusLabel,
        isOk ? null : `HTTP ${response.statusCode}`,
        now,
      ]
    );

    return {
      delivered: isOk,
      delivery_status: statusLabel,
      http_status: response.statusCode,
      target_url: targetUrl,
      response: response.body,
    };
  } catch (err) {
    db.run(
      `INSERT INTO integration_logs (
        direction, endpoint, method, candidate_id, assessment_id,
        request_payload, response_payload, http_status, delivery_status, error_message, created_at
      ) VALUES ('OUTBOUND', ?, 'POST', ?, ?, ?, ?, 502, 'FAILED', ?, ?)`,
      [
        targetUrl,
        payload.candidate_id,
        payload.assessment_id,
        bodyStr,
        null,
        err.message,
        now,
      ]
    );

    return {
      delivered: false,
      delivery_status: 'FAILED',
      http_status: 502,
      target_url: targetUrl,
      error: err.message,
    };
  }
}

module.exports = {
  sendAssessmentResultToAutomationEdge,
  signPayload,
};
