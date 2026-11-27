const express = require('express');
const crypto = require('crypto');
const env = require('../config/env');
const { requireAutomationEdgeAuth, requireRecruiterOrApiKey } = require('../middleware/auth');
const { sendAssessmentResultToAutomationEdge } = require('../services/webhookService');
const { buildAutomationEdgeResultPayload } = require('../services/evaluationService');

function createWebhookRouter(db) {
  const router = express.Router();

  // Send completed assessment results to the AutomationEdge workflow
  router.post('/automationedge', requireAutomationEdgeAuth, async (req, res) => {
    const body = req.body || {};
    let payload = null;

    if (body.candidate_id && !body.result) {
      const candidate = db.get('SELECT * FROM candidates WHERE candidate_id = ?', [String(body.candidate_id)]);
      if (!candidate) {
        return res.status(404).json({ error: 'Candidate not found.' });
      }
      const resultRow = db.get(
        'SELECT * FROM assessment_results WHERE candidate_id = ? ORDER BY evaluated_at DESC LIMIT 1',
        [candidate.candidate_id]
      );
      if (!resultRow) {
        return res.status(404).json({ error: 'No completed assessment result available for this candidate.' });
      }
      const job = db.get('SELECT * FROM job_openings WHERE job_opening_id = ?', [resultRow.job_opening_id]);
      payload = buildAutomationEdgeResultPayload({
        candidate,
        job,
        resultRow,
        assessmentId: resultRow.assessment_id,
      });
    } else if (body.candidate_id && body.result) {
      payload = body;
    } else {
      return res.status(400).json({
        error: 'Provide either { candidate_id } for an evaluated candidate or a full result payload.',
      });
    }

    const overrideUrl = body.webhook_url ? String(body.webhook_url).trim() : null;
    const dispatchResult = await sendAssessmentResultToAutomationEdge(db, payload, overrideUrl);

    return res.status(dispatchResult.delivered ? 200 : 502).json({
      message: dispatchResult.delivered
        ? 'Assessment result dispatched to AutomationEdge successfully.'
        : 'Failed to deliver assessment result to AutomationEdge.',
      payload,
      delivery: dispatchResult,
    });
  });

  // Built-in local AutomationEdge receiver simulator for end-to-end verification
  router.post('/automationedge/mock-receiver', (req, res) => {
    const apiKey = req.headers['x-api-key'];
    if (env.automationEdgeApiKey && apiKey !== env.automationEdgeApiKey) {
      return res.status(401).json({ error: 'Invalid x-api-key on AutomationEdge receiver.' });
    }

    const signature = req.headers['x-webhook-signature'];
    if (env.automationEdgeWebhookSecret && signature) {
      const expected = crypto
        .createHmac('sha256', env.automationEdgeWebhookSecret)
        .update(JSON.stringify(req.body || {}))
        .digest('hex');
      if (signature !== expected) {
        return res.status(401).json({ error: 'Invalid webhook HMAC signature.' });
      }
    }

    const { candidate_id, result, next_stage } = req.body || {};
    const workflowTriggered =
      result === 'PASS' ? 'ZohoRecruit_Move_To_Interview' : 'ZohoRecruit_Move_To_Rejection';

    return res.status(200).json({
      received: true,
      candidate_id,
      result,
      next_stage,
      workflow_triggered: workflowTriggered,
      processed_at: new Date().toISOString(),
    });
  });

  router.get('/logs', requireRecruiterOrApiKey, (_req, res) => {
    const logs = db.all(
      `SELECT il.*, c.candidate_name
       FROM integration_logs il
       LEFT JOIN candidates c ON c.candidate_id = il.candidate_id
       ORDER BY il.id DESC
       LIMIT 50`
    );

    const parsed = logs.map((l) => {
      let reqPayload = null;
      let resPayload = null;
      try {
        reqPayload = l.request_payload ? JSON.parse(l.request_payload) : null;
      } catch (_e) {
        reqPayload = l.request_payload;
      }
      try {
        resPayload = l.response_payload ? JSON.parse(l.response_payload) : null;
      } catch (_e) {
        resPayload = l.response_payload;
      }
      return {
        ...l,
        request_payload: reqPayload,
        response_payload: resPayload,
      };
    });

    res.json({ logs: parsed });
  });

  return router;
}

module.exports = { createWebhookRouter };
