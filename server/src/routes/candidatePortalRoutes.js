const express = require('express');
const { evaluateAndCompleteAssignment, formatIsoWithLocalOffset } = require('../services/evaluationService');

function computeRemainingSeconds(assignment, durationMinutes) {
  if (!assignment.expires_at) {
    return durationMinutes * 60;
  }
  const expiresMs = new Date(assignment.expires_at).getTime();
  const remaining = Math.floor((expiresMs - Date.now()) / 1000);
  return Math.max(0, remaining);
}

function createCandidatePortalRouter(db) {
  const router = express.Router();

  // Fetch candidate-safe assessment details by unique invitation token.
  // SECURITY: Never expose correct_option or explanation in this endpoint.
  router.get('/:token', async (req, res) => {
    const assignment = db.get('SELECT * FROM assessment_assignments WHERE token = ?', [req.params.token]);
    if (!assignment) {
      return res.status(404).json({ error: 'Invalid or unknown assessment invitation link.' });
    }

    const assessment = db.get('SELECT * FROM assessments WHERE assessment_id = ?', [assignment.assessment_id]);
    const candidate = db.get('SELECT * FROM candidates WHERE candidate_id = ?', [assignment.candidate_id]);
    const job = db.get('SELECT * FROM job_openings WHERE job_opening_id = ?', [assignment.job_opening_id]);

    if (!assessment || !candidate || !job) {
      return res.status(404).json({ error: 'Assessment metadata could not be found.' });
    }

    // If timer already expired while In Progress, automatically finalize submission
    let currentAssignment = assignment;
    if (currentAssignment.status === 'In Progress' && currentAssignment.expires_at) {
      const rem = computeRemainingSeconds(currentAssignment, assessment.duration_minutes);
      if (rem <= 0) {
        await evaluateAndCompleteAssignment(db, currentAssignment, {});
        currentAssignment = db.get('SELECT * FROM assessment_assignments WHERE id = ?', [currentAssignment.id]);
      }
    }

    const safeQuestions = db.all(
      `SELECT id, skill_name, question_order, question_text, option_a, option_b, option_c, option_d, marks
       FROM questions
       WHERE assessment_id = ?
       ORDER BY question_order ASC`,
      [assessment.assessment_id]
    );

    const savedAnswerRows = db.all(
      'SELECT question_id, selected_option FROM candidate_answers WHERE assignment_id = ?',
      [currentAssignment.id]
    );
    const savedAnswers = {};
    for (const row of savedAnswerRows) {
      if (row.selected_option) {
        savedAnswers[row.question_id] = row.selected_option;
      }
    }

    const remainingSeconds = computeRemainingSeconds(currentAssignment, assessment.duration_minutes);

    return res.json({
      token: currentAssignment.token,
      status: currentAssignment.status,
      started_at: currentAssignment.started_at,
      expires_at: currentAssignment.expires_at,
      submitted_at: currentAssignment.submitted_at,
      remaining_seconds: currentAssignment.status === 'Completed' ? 0 : remainingSeconds,
      candidate: {
        candidate_id: candidate.candidate_id,
        candidate_name: candidate.candidate_name,
        email: candidate.email,
      },
      job: {
        job_opening_id: job.job_opening_id,
        job_title: job.job_title,
        department: job.department,
      },
      assessment: {
        assessment_id: assessment.assessment_id,
        assessment_name: assessment.assessment_name,
        duration_minutes: assessment.duration_minutes,
        passing_cutoff: assessment.passing_cutoff,
        total_marks: assessment.total_marks,
        total_questions: assessment.total_questions,
        question_type: assessment.question_type,
        attempts_allowed: assessment.attempts_allowed,
      },
      questions: currentAssignment.status === 'Completed' ? [] : safeQuestions,
      saved_answers: currentAssignment.status === 'Completed' ? {} : savedAnswers,
    });
  });

  // Start assessment timer & record started_at
  router.post('/:token/start', (req, res) => {
    const assignment = db.get('SELECT * FROM assessment_assignments WHERE token = ?', [req.params.token]);
    if (!assignment) {
      return res.status(404).json({ error: 'Invalid assessment invitation token.' });
    }

    if (assignment.status === 'Completed') {
      return res.status(409).json({
        error: 'This assessment has already been completed. Only one attempt is allowed.',
      });
    }

    const assessment = db.get('SELECT * FROM assessments WHERE assessment_id = ?', [assignment.assessment_id]);
    const durationMinutes = assessment ? assessment.duration_minutes : 15;

    if (assignment.status === 'Pending') {
      const startDate = new Date();
      const expiresDate = new Date(startDate.getTime() + durationMinutes * 60 * 1000);
      const startedAt = formatIsoWithLocalOffset(startDate);
      const expiresAt = formatIsoWithLocalOffset(expiresDate);

      db.run(
        `UPDATE assessment_assignments
         SET status = 'In Progress', started_at = ?, expires_at = ?
         WHERE id = ?`,
        [startedAt, expiresAt, assignment.id]
      );

      return res.json({
        status: 'In Progress',
        started_at: startedAt,
        expires_at: expiresAt,
        remaining_seconds: durationMinutes * 60,
      });
    }

    return res.json({
      status: assignment.status,
      started_at: assignment.started_at,
      expires_at: assignment.expires_at,
      remaining_seconds: computeRemainingSeconds(assignment, durationMinutes),
    });
  });

  // Auto-save individual candidate answer during the assessment
  router.post('/:token/answer', async (req, res) => {
    const assignment = db.get('SELECT * FROM assessment_assignments WHERE token = ?', [req.params.token]);
    if (!assignment) {
      return res.status(404).json({ error: 'Invalid assessment invitation token.' });
    }
    if (assignment.status === 'Completed') {
      return res.status(409).json({ error: 'Assessment has already been submitted.' });
    }

    const assessment = db.get('SELECT * FROM assessments WHERE assessment_id = ?', [assignment.assessment_id]);
    if (assignment.expires_at && computeRemainingSeconds(assignment, assessment.duration_minutes) <= 0) {
      await evaluateAndCompleteAssignment(db, assignment, {});
      return res.status(409).json({ error: 'Assessment time expired and was automatically submitted.' });
    }

    const { question_id, selected_option } = req.body || {};
    const qId = Number(question_id);
    const option = String(selected_option || '').toUpperCase().trim();

    if (!Number.isInteger(qId) || !['A', 'B', 'C', 'D'].includes(option)) {
      return res.status(400).json({ error: 'Valid question_id and selected_option (A, B, C, or D) are required.' });
    }

    const question = db.get(
      'SELECT id FROM questions WHERE id = ? AND assessment_id = ?',
      [qId, assignment.assessment_id]
    );
    if (!question) {
      return res.status(404).json({ error: 'Question not found in this assessment.' });
    }

    const nowIso = formatIsoWithLocalOffset(new Date());
    const existingAns = db.get(
      'SELECT id FROM candidate_answers WHERE assignment_id = ? AND question_id = ?',
      [assignment.id, qId]
    );

    if (existingAns) {
      db.run(
        'UPDATE candidate_answers SET selected_option = ?, answered_at = ? WHERE id = ?',
        [option, nowIso, existingAns.id]
      );
    } else {
      db.run(
        `INSERT INTO candidate_answers (assignment_id, question_id, selected_option, is_correct, marks_awarded, answered_at)
         VALUES (?, ?, ?, 0, 0, ?)`,
        [assignment.id, qId, option, nowIso]
      );
    }

    return res.json({ saved: true, question_id: qId, selected_option: option, answered_at: nowIso });
  });

  // Submit assessment answers and trigger automated evaluation + AutomationEdge webhook
  router.post('/:token/submit', async (req, res) => {
    const assignment = db.get('SELECT * FROM assessment_assignments WHERE token = ?', [req.params.token]);
    if (!assignment) {
      return res.status(404).json({ error: 'Invalid assessment invitation token.' });
    }

    if (assignment.status === 'Completed') {
      return res.status(409).json({
        error: 'Assessment has already been submitted. Duplicate submissions are not permitted.',
      });
    }

    const answersMap = (req.body && req.body.answers) || {};
    const evaluation = await evaluateAndCompleteAssignment(db, assignment, answersMap);

    // Candidate confirmation does NOT reveal correct answers or question key
    return res.json({
      submitted: true,
      message: 'Your assessment has been submitted successfully.',
      confirmation: {
        candidate_id: evaluation.automationEdgePayload.candidate_id,
        candidate_name: evaluation.automationEdgePayload.candidate_name,
        job_title: evaluation.automationEdgePayload.job_title,
        assessment_id: evaluation.automationEdgePayload.assessment_id,
        total_questions: evaluation.automationEdgePayload.total_questions,
        submitted_at: evaluation.automationEdgePayload.submitted_at,
        assessment_status: 'Completed',
      },
    });
  });

  return router;
}

module.exports = { createCandidatePortalRouter };
