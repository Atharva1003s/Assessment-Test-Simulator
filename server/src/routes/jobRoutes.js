const express = require('express');
const { requireRecruiterOrApiKey } = require('../middleware/auth');
const { generateQuestionsForSkills } = require('../data/questionBank');
const { formatIsoWithLocalOffset } = require('../services/evaluationService');

function parseSkillsInput(skillsInput) {
  if (Array.isArray(skillsInput)) {
    return skillsInput.map((s) => String(s || '').trim()).filter(Boolean);
  }
  if (typeof skillsInput === 'string') {
    try {
      const parsed = JSON.parse(skillsInput);
      if (Array.isArray(parsed)) {
        return parsed.map((s) => String(s || '').trim()).filter(Boolean);
      }
    } catch (_e) {
      return skillsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }
  return [];
}

function formatJobRow(row) {
  if (!row) return null;
  let skills = [];
  try {
    skills = JSON.parse(row.required_skills || '[]');
  } catch (_e) {
    skills = [];
  }
  return {
    ...row,
    required_skills: skills,
  };
}

function createJobRouter(db) {
  const router = express.Router();

  router.get('/', requireRecruiterOrApiKey, (_req, res) => {
    const rows = db.all(
      `SELECT
        j.*,
        (SELECT COUNT(*) FROM candidates c WHERE c.job_opening_id = j.job_opening_id) AS candidate_count,
        (SELECT COUNT(*) FROM assessments a WHERE a.job_opening_id = j.job_opening_id) AS assessment_count
      FROM job_openings j
      ORDER BY j.created_at DESC`
    );
    res.json({ jobs: rows.map(formatJobRow) });
  });

  router.get('/:jobId', requireRecruiterOrApiKey, (req, res) => {
    const job = db.get('SELECT * FROM job_openings WHERE job_opening_id = ?', [req.params.jobId]);
    if (!job) {
      return res.status(404).json({ error: 'Job opening not found.' });
    }
    const assessments = db.all('SELECT * FROM assessments WHERE job_opening_id = ?', [req.params.jobId]);
    return res.json({ job: formatJobRow(job), assessments });
  });

  router.post('/', requireRecruiterOrApiKey, (req, res) => {
    const body = req.body || {};
    const jobId = String(body.job_opening_id || body.job_id || body.jobOpeningId || `JOB_${Date.now()}`).trim();
    const jobTitle = String(body.job_title || body.jobTitle || '').trim();
    const department = String(body.department || 'Engineering').trim();
    const requiredSkills = parseSkillsInput(body.required_skills || body.requiredSkills);
    const requiredExperience = String(body.required_experience || body.requiredExperience || '1-3 years').trim();
    const jobLocation = String(body.job_location || body.jobLocation || 'Remote').trim();
    const jobStatus = String(body.job_opening_status || body.jobOpeningStatus || 'Open').trim();

    if (!jobTitle) {
      return res.status(400).json({ error: 'job_title is required.' });
    }
    if (requiredSkills.length === 0) {
      return res.status(400).json({ error: 'At least one required skill is required.' });
    }

    const now = formatIsoWithLocalOffset(new Date());
    const existing = db.get('SELECT * FROM job_openings WHERE job_opening_id = ?', [jobId]);

    if (existing) {
      db.run(
        `UPDATE job_openings
         SET job_title = ?, department = ?, required_skills = ?, required_experience = ?,
             job_location = ?, job_opening_status = ?, updated_at = ?
         WHERE job_opening_id = ?`,
        [jobTitle, department, JSON.stringify(requiredSkills), requiredExperience, jobLocation, jobStatus, now, jobId]
      );
    } else {
      db.run(
        `INSERT INTO job_openings (
          job_opening_id, job_title, department, required_skills,
          required_experience, job_location, job_opening_status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [jobId, jobTitle, department, JSON.stringify(requiredSkills), requiredExperience, jobLocation, jobStatus, now, now]
      );
    }

    let createdAssessment = null;
    if (body.auto_generate_assessment) {
      const assessCount = db.get('SELECT COUNT(*) AS count FROM assessments')?.count || 0;
      const assessId = `ASSESS_${String(assessCount + 1).padStart(3, '0')}_${Date.now().toString().slice(-4)}`;
      const questions = generateQuestionsForSkills(requiredSkills);

      db.transaction(() => {
        db.run(
          `INSERT INTO assessments (
            assessment_id, assessment_name, job_opening_id,
            duration_minutes, passing_cutoff, total_marks,
            question_type, questions_per_skill, attempts_allowed,
            total_questions, status, created_at, updated_at
          ) VALUES (?, ?, ?, 15, 75, 100, 'MCQ', 1, 1, ?, 'Ready', ?, ?)`,
          [assessId, `${jobTitle} — Standard Company Screening`, jobId, questions.length, now, now]
        );

        for (const q of questions) {
          db.run(
            `INSERT INTO questions (
              assessment_id, skill_name, question_order, question_text,
              option_a, option_b, option_c, option_d, correct_option, marks, explanation, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              assessId,
              q.skill_name,
              q.question_order,
              q.question_text,
              q.option_a,
              q.option_b,
              q.option_c,
              q.option_d,
              q.correct_option,
              q.marks,
              q.explanation,
              now,
            ]
          );
        }
      });

      createdAssessment = db.get('SELECT * FROM assessments WHERE assessment_id = ?', [assessId]);
    }

    if (req.auth && req.auth.role === 'automationedge') {
      db.run(
        `INSERT INTO integration_logs (
          direction, endpoint, method, candidate_id, assessment_id,
          request_payload, response_payload, http_status, delivery_status, created_at
        ) VALUES ('INBOUND', '/api/jobs', 'POST', NULL, ?, ?, ?, ?, 'SUCCESS', ?)`,
        [
          createdAssessment ? createdAssessment.assessment_id : null,
          JSON.stringify(body),
          JSON.stringify({ job_opening_id: jobId, status: existing ? 'updated' : 'created' }),
          existing ? 200 : 201,
          now,
        ]
      );
    }

    const saved = db.get('SELECT * FROM job_openings WHERE job_opening_id = ?', [jobId]);
    return res.status(existing ? 200 : 201).json({
      message: existing ? 'Job opening updated successfully.' : 'Job opening created successfully.',
      job: formatJobRow(saved),
      assessment: createdAssessment,
    });
  });

  router.put('/:jobId', requireRecruiterOrApiKey, (req, res) => {
    const existing = db.get('SELECT * FROM job_openings WHERE job_opening_id = ?', [req.params.jobId]);
    if (!existing) {
      return res.status(404).json({ error: 'Job opening not found.' });
    }

    const body = req.body || {};
    const jobTitle = String(body.job_title ?? existing.job_title).trim();
    const department = String(body.department ?? existing.department).trim();
    const requiredSkills =
      body.required_skills !== undefined
        ? parseSkillsInput(body.required_skills)
        : JSON.parse(existing.required_skills || '[]');
    const requiredExperience = String(body.required_experience ?? existing.required_experience).trim();
    const jobLocation = String(body.job_location ?? existing.job_location).trim();
    const jobStatus = String(body.job_opening_status ?? existing.job_opening_status).trim();
    const now = formatIsoWithLocalOffset(new Date());

    if (!jobTitle || requiredSkills.length === 0) {
      return res.status(400).json({ error: 'job_title and at least one required skill are required.' });
    }

    db.run(
      `UPDATE job_openings
       SET job_title = ?, department = ?, required_skills = ?, required_experience = ?,
           job_location = ?, job_opening_status = ?, updated_at = ?
       WHERE job_opening_id = ?`,
      [jobTitle, department, JSON.stringify(requiredSkills), requiredExperience, jobLocation, jobStatus, now, req.params.jobId]
    );

    const updated = db.get('SELECT * FROM job_openings WHERE job_opening_id = ?', [req.params.jobId]);
    return res.json({ message: 'Job opening updated.', job: formatJobRow(updated) });
  });

  router.delete('/:jobId', requireRecruiterOrApiKey, (req, res) => {
    const existing = db.get('SELECT * FROM job_openings WHERE job_opening_id = ?', [req.params.jobId]);
    if (!existing) {
      return res.status(404).json({ error: 'Job opening not found.' });
    }
    db.run('DELETE FROM job_openings WHERE job_opening_id = ?', [req.params.jobId]);
    return res.json({ message: 'Job opening deleted successfully.' });
  });

  return router;
}

module.exports = { createJobRouter, parseSkillsInput };
