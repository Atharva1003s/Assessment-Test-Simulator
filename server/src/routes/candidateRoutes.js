const express = require('express');
const { requireRecruiterOrApiKey } = require('../middleware/auth');
const { parseSkillsInput } = require('./jobRoutes');
const { formatIsoWithLocalOffset } = require('../services/evaluationService');

function formatCandidateRow(row) {
  if (!row) return null;
  let requiredSkills = [];
  let candidateSkills = [];
  try {
    requiredSkills = JSON.parse(row.required_skills || '[]');
  } catch (_e) {
    requiredSkills = [];
  }
  try {
    candidateSkills = JSON.parse(row.candidate_skills || '[]');
  } catch (_e) {
    candidateSkills = [];
  }
  return {
    ...row,
    required_skills: requiredSkills,
    candidate_skills: candidateSkills,
  };
}

function createCandidateRouter(db) {
  const router = express.Router();

  router.get('/', requireRecruiterOrApiKey, (req, res) => {
    const { search = '', jobId = '', status = '' } = req.query;

    const rows = db.all(
      `SELECT
        c.*,
        aa.id AS latest_assignment_id,
        aa.token AS assessment_token,
        aa.invitation_url,
        aa.assessment_id,
        COALESCE(aa.status, 'Not Assigned') AS assessment_status,
        aa.assigned_at,
        aa.submitted_at,
        ar.percentage,
        ar.marks_obtained,
        ar.result,
        ar.next_stage
      FROM candidates c
      LEFT JOIN assessment_assignments aa ON aa.id = (
        SELECT id FROM assessment_assignments
        WHERE candidate_id = c.candidate_id
        ORDER BY id DESC LIMIT 1
      )
      LEFT JOIN assessment_results ar ON ar.assignment_id = aa.id
      ORDER BY c.created_at DESC`
    );

    let filtered = rows.map(formatCandidateRow);

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      filtered = filtered.filter(
        (c) =>
          c.candidate_id.toLowerCase().includes(q) ||
          c.candidate_name.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          (c.job_title || '').toLowerCase().includes(q)
      );
    }

    if (jobId.trim()) {
      filtered = filtered.filter((c) => c.job_opening_id === jobId.trim());
    }

    if (status.trim()) {
      filtered = filtered.filter(
        (c) => (c.assessment_status || '').toLowerCase() === status.trim().toLowerCase()
      );
    }

    res.json({ candidates: filtered });
  });

  router.get('/:candidateId', requireRecruiterOrApiKey, (req, res) => {
    const candidate = db.get('SELECT * FROM candidates WHERE candidate_id = ?', [req.params.candidateId]);
    if (!candidate) {
      return res.status(404).json({ error: 'Candidate not found.' });
    }

    const assignments = db.all(
      `SELECT aa.*, a.assessment_name, a.total_questions, a.total_marks, a.duration_minutes,
              ar.percentage, ar.marks_obtained, ar.result, ar.next_stage
       FROM assessment_assignments aa
       JOIN assessments a ON a.assessment_id = aa.assessment_id
       LEFT JOIN assessment_results ar ON ar.assignment_id = aa.id
       WHERE aa.candidate_id = ?
       ORDER BY aa.id DESC`,
      [req.params.candidateId]
    );

    return res.json({
      candidate: formatCandidateRow(candidate),
      assignments,
    });
  });

  router.post('/', requireRecruiterOrApiKey, (req, res) => {
    const body = req.body || {};
    const candidateId = String(
      body.candidate_id || body.candidateId || `CAND_${Date.now()}`
    ).trim();

    const firstName = String(body.first_name || body.firstName || '').trim();
    const lastName = String(body.last_name || body.lastName || '').trim();
    const rawFullName = String(body.candidate_name || body.candidateName || `${firstName} ${lastName}`.trim()).trim();

    if (!rawFullName) {
      return res.status(400).json({ error: 'candidate_name (or first_name and last_name) is required.' });
    }

    const parts = rawFullName.split(/\s+/);
    const resolvedFirst = firstName || parts[0] || rawFullName;
    const resolvedLast = lastName || (parts.length > 1 ? parts.slice(1).join(' ') : '');

    const email = String(body.email || '').trim();
    if (!email || !email.includes('@')) {
      return res.status(400).json({ error: 'A valid candidate email address is required.' });
    }

    const mobileNumber = String(body.mobile_number || body.mobileNumber || body.phone || '').trim();
    const jobOpeningId = body.job_opening_id || body.job_id || body.jobOpeningId
      ? String(body.job_opening_id || body.job_id || body.jobOpeningId).trim()
      : null;

    let linkedJob = null;
    if (jobOpeningId) {
      linkedJob = db.get('SELECT * FROM job_openings WHERE job_opening_id = ?', [jobOpeningId]);
    }

    const jobTitle = String(body.job_title || body.jobTitle || (linkedJob ? linkedJob.job_title : '')).trim();
    const requiredSkills =
      body.required_skills !== undefined || body.requiredSkills !== undefined
        ? parseSkillsInput(body.required_skills ?? body.requiredSkills)
        : linkedJob
          ? JSON.parse(linkedJob.required_skills || '[]')
          : [];
    const candidateSkills = parseSkillsInput(body.candidate_skills ?? body.candidateSkills ?? requiredSkills);
    const recruitmentStage = String(body.recruitment_stage || body.recruitmentStage || 'Engaged').trim();
    const now = formatIsoWithLocalOffset(new Date());

    // If a job opening ID was provided from AutomationEdge and doesn't exist yet, create it cleanly so FK holds
    if (jobOpeningId && !linkedJob && jobTitle) {
      const jobSkillsToSave = requiredSkills.length > 0 ? requiredSkills : candidateSkills;
      db.run(
        `INSERT INTO job_openings (
          job_opening_id, job_title, department, required_skills,
          required_experience, job_location, job_opening_status, created_at, updated_at
        ) VALUES (?, ?, 'General', ?, '1-3 years', 'Remote', 'Open', ?, ?)`,
        [jobOpeningId, jobTitle, JSON.stringify(jobSkillsToSave.length > 0 ? jobSkillsToSave : ['General']), now, now]
      );
      linkedJob = db.get('SELECT * FROM job_openings WHERE job_opening_id = ?', [jobOpeningId]);
    }

    const existing = db.get('SELECT * FROM candidates WHERE candidate_id = ?', [candidateId]);

    if (existing) {
      db.run(
        `UPDATE candidates
         SET candidate_name = ?, first_name = ?, last_name = ?, email = ?, mobile_number = ?,
             job_opening_id = ?, job_title = ?, required_skills = ?, candidate_skills = ?,
             recruitment_stage = ?, updated_at = ?
         WHERE candidate_id = ?`,
        [
          rawFullName,
          resolvedFirst,
          resolvedLast,
          email,
          mobileNumber,
          linkedJob ? linkedJob.job_opening_id : null,
          jobTitle,
          JSON.stringify(requiredSkills),
          JSON.stringify(candidateSkills),
          recruitmentStage,
          now,
          candidateId,
        ]
      );
    } else {
      db.run(
        `INSERT INTO candidates (
          candidate_id, candidate_name, first_name, last_name, email, mobile_number,
          job_opening_id, job_title, required_skills, candidate_skills, recruitment_stage,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          candidateId,
          rawFullName,
          resolvedFirst,
          resolvedLast,
          email,
          mobileNumber,
          linkedJob ? linkedJob.job_opening_id : null,
          jobTitle,
          JSON.stringify(requiredSkills),
          JSON.stringify(candidateSkills),
          recruitmentStage,
          now,
          now,
        ]
      );
    }

    if (req.auth && req.auth.role === 'automationedge') {
      db.run(
        `INSERT INTO integration_logs (
          direction, endpoint, method, candidate_id, assessment_id,
          request_payload, response_payload, http_status, delivery_status, created_at
        ) VALUES ('INBOUND', '/api/candidates', 'POST', ?, NULL, ?, ?, ?, 'SUCCESS', ?)`,
        [
          candidateId,
          JSON.stringify(body),
          JSON.stringify({ status: existing ? 'updated' : 'created', candidate_id: candidateId }),
          existing ? 200 : 201,
          now,
        ]
      );
    }

    const saved = db.get('SELECT * FROM candidates WHERE candidate_id = ?', [candidateId]);
    return res.status(existing ? 200 : 201).json({
      message: existing ? 'Candidate updated successfully.' : 'Candidate received and saved.',
      candidate: formatCandidateRow(saved),
    });
  });

  router.put('/:candidateId', requireRecruiterOrApiKey, (req, res) => {
    const existing = db.get('SELECT * FROM candidates WHERE candidate_id = ?', [req.params.candidateId]);
    if (!existing) {
      return res.status(404).json({ error: 'Candidate not found.' });
    }

    const body = req.body || {};
    const now = formatIsoWithLocalOffset(new Date());
    const firstName = String(body.first_name ?? existing.first_name).trim();
    const lastName = String(body.last_name ?? existing.last_name).trim();
    const candidateName = String(body.candidate_name ?? `${firstName} ${lastName}`.trim()).trim();
    const email = String(body.email ?? existing.email).trim();
    const mobile = String(body.mobile_number ?? existing.mobile_number).trim();
    const jobOpeningId = body.job_opening_id !== undefined ? body.job_opening_id : existing.job_opening_id;
    const job = jobOpeningId ? db.get('SELECT * FROM job_openings WHERE job_opening_id = ?', [jobOpeningId]) : null;
    const jobTitle = String(body.job_title ?? (job ? job.job_title : existing.job_title)).trim();
    const requiredSkills =
      body.required_skills !== undefined
        ? parseSkillsInput(body.required_skills)
        : job
          ? JSON.parse(job.required_skills || '[]')
          : JSON.parse(existing.required_skills || '[]');
    const candidateSkills =
      body.candidate_skills !== undefined
        ? parseSkillsInput(body.candidate_skills)
        : JSON.parse(existing.candidate_skills || '[]');
    const stage = String(body.recruitment_stage ?? existing.recruitment_stage).trim();

    db.run(
      `UPDATE candidates
       SET candidate_name = ?, first_name = ?, last_name = ?, email = ?, mobile_number = ?,
           job_opening_id = ?, job_title = ?, required_skills = ?, candidate_skills = ?,
           recruitment_stage = ?, updated_at = ?
       WHERE candidate_id = ?`,
      [
        candidateName,
        firstName,
        lastName,
        email,
        mobile,
        jobOpeningId,
        jobTitle,
        JSON.stringify(requiredSkills),
        JSON.stringify(candidateSkills),
        stage,
        now,
        req.params.candidateId,
      ]
    );

    const updated = db.get('SELECT * FROM candidates WHERE candidate_id = ?', [req.params.candidateId]);
    return res.json({ message: 'Candidate updated.', candidate: formatCandidateRow(updated) });
  });

  router.delete('/:candidateId', requireRecruiterOrApiKey, (req, res) => {
    const candidateId = req.params.candidateId;
    const existing = db.get('SELECT * FROM candidates WHERE candidate_id = ?', [candidateId]);
    if (!existing) {
      return res.status(404).json({ error: 'Candidate not found.' });
    }

    db.transaction(() => {
      db.run(
        `DELETE FROM candidate_answers
         WHERE assignment_id IN (SELECT id FROM assessment_assignments WHERE candidate_id = ?)`,
        [candidateId]
      );
      db.run('DELETE FROM assessment_results WHERE candidate_id = ?', [candidateId]);
      db.run('DELETE FROM assessment_assignments WHERE candidate_id = ?', [candidateId]);
      db.run('DELETE FROM integration_logs WHERE candidate_id = ?', [candidateId]);
      db.run('DELETE FROM candidates WHERE candidate_id = ?', [candidateId]);
    });

    return res.json({
      message: `Candidate ${existing.candidate_name} (${candidateId}) deleted successfully.`,
      candidate_id: candidateId,
    });
  });

  return router;
}

module.exports = { createCandidateRouter };
