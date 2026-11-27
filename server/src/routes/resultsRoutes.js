const express = require('express');
const { requireRecruiterOrApiKey } = require('../middleware/auth');
const { buildAutomationEdgeResultPayload } = require('../services/evaluationService');

function formatResultRow(row) {
  let breakdown = [];
  try {
    breakdown = JSON.parse(row.skill_breakdown || '[]');
  } catch (_e) {
    breakdown = [];
  }
  return {
    ...row,
    skill_breakdown: breakdown,
  };
}

function createResultsRouter(db) {
  const router = express.Router();

  // List all evaluated assessment results for recruiters
  router.get('/', requireRecruiterOrApiKey, (_req, res) => {
    const rows = db.all(
      `SELECT
        ar.*,
        c.candidate_name,
        c.email,
        c.recruitment_stage,
        j.job_title,
        j.department,
        a.assessment_name
      FROM assessment_results ar
      JOIN candidates c ON c.candidate_id = ar.candidate_id
      JOIN job_openings j ON j.job_opening_id = ar.job_opening_id
      JOIN assessments a ON a.assessment_id = ar.assessment_id
      ORDER BY ar.submitted_at DESC`
    );

    res.json({ results: rows.map(formatResultRow) });
  });

  // Retrieve assessment results for a candidate (also supports AutomationEdge API queries)
  router.get('/:candidateId', requireRecruiterOrApiKey, (req, res) => {
    const candidate = db.get('SELECT * FROM candidates WHERE candidate_id = ?', [req.params.candidateId]);
    if (!candidate) {
      return res.status(404).json({ error: 'Candidate not found.' });
    }

    const latestResult = db.get(
      `SELECT
        ar.*,
        c.candidate_name,
        c.email,
        c.mobile_number,
        c.recruitment_stage,
        j.job_title,
        j.department,
        a.assessment_name,
        aa.started_at,
        aa.token
      FROM assessment_results ar
      JOIN candidates c ON c.candidate_id = ar.candidate_id
      JOIN job_openings j ON j.job_opening_id = ar.job_opening_id
      JOIN assessments a ON a.assessment_id = ar.assessment_id
      JOIN assessment_assignments aa ON aa.id = ar.assignment_id
      WHERE ar.candidate_id = ?
      ORDER BY ar.evaluated_at DESC
      LIMIT 1`,
      [req.params.candidateId]
    );

    if (!latestResult) {
      return res.status(404).json({ error: 'No completed assessment result found for this candidate yet.' });
    }

    const job = db.get('SELECT * FROM job_openings WHERE job_opening_id = ?', [latestResult.job_opening_id]);
    const automationEdgePayload = buildAutomationEdgeResultPayload({
      candidate,
      job,
      resultRow: latestResult,
      assessmentId: latestResult.assessment_id,
    });

    const webhookLogs = db.all(
      `SELECT * FROM integration_logs
       WHERE candidate_id = ?
       ORDER BY id DESC LIMIT 10`,
      [req.params.candidateId]
    );

    return res.json({
      result: formatResultRow(latestResult),
      automationedge_payload: automationEdgePayload,
      webhook_logs: webhookLogs,
    });
  });

  return router;
}

module.exports = { createResultsRouter };
