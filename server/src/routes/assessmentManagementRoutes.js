const express = require('express');
const { v4: uuidv4 } = require('uuid');
const env = require('../config/env');
const { requireRecruiterOrApiKey } = require('../middleware/auth');
const { generateQuestionsForSkills } = require('../data/questionBank');
const { parseSkillsInput } = require('./jobRoutes');
const { formatIsoWithLocalOffset } = require('../services/evaluationService');

function createAssessmentManagementRouter(db) {
  const router = express.Router();

  // List all assessments for recruiter dashboard
  router.get('/', requireRecruiterOrApiKey, (_req, res) => {
    const assessments = db.all(
      `SELECT
        a.*,
        j.job_title,
        j.department,
        j.required_skills,
        (SELECT COUNT(*) FROM assessment_assignments aa WHERE aa.assessment_id = a.assessment_id) AS assigned_count,
        (SELECT COUNT(*) FROM assessment_assignments aa WHERE aa.assessment_id = a.assessment_id AND aa.status = 'Completed') AS completed_count
      FROM assessments a
      JOIN job_openings j ON j.job_opening_id = a.job_opening_id
      ORDER BY a.created_at DESC`
    );

    const formatted = assessments.map((a) => ({
      ...a,
      required_skills: JSON.parse(a.required_skills || '[]'),
    }));

    res.json({ assessments: formatted });
  });

  // Recruiter preview & edit endpoint (includes correct answers)
  router.get('/manage/:assessmentId', requireRecruiterOrApiKey, (req, res) => {
    const assessment = db.get(
      `SELECT a.*, j.job_title, j.department, j.required_skills
       FROM assessments a
       JOIN job_openings j ON j.job_opening_id = a.job_opening_id
       WHERE a.assessment_id = ?`,
      [req.params.assessmentId]
    );
    if (!assessment) {
      return res.status(404).json({ error: 'Assessment not found.' });
    }

    const questions = db.all(
      'SELECT * FROM questions WHERE assessment_id = ? ORDER BY question_order ASC',
      [req.params.assessmentId]
    );

    return res.json({
      assessment: {
        ...assessment,
        required_skills: JSON.parse(assessment.required_skills || '[]'),
      },
      questions,
    });
  });

  // Dynamic skill-based assessment generation (1 question per required skill, 100 marks total)
  router.post('/generate', requireRecruiterOrApiKey, (req, res) => {
    const body = req.body || {};
    const jobOpeningId = String(body.job_opening_id || '').trim();
    if (!jobOpeningId) {
      return res.status(400).json({ error: 'job_opening_id is required to generate an assessment.' });
    }

    const job = db.get('SELECT * FROM job_openings WHERE job_opening_id = ?', [jobOpeningId]);
    if (!job) {
      return res.status(404).json({ error: 'Job opening not found.' });
    }

    const jobSkills = JSON.parse(job.required_skills || '[]');
    const skills = body.skills ? parseSkillsInput(body.skills) : jobSkills;

    if (skills.length === 0) {
      return res.status(400).json({ error: 'At least one required skill is needed to generate questions.' });
    }

    const countRow = db.get('SELECT COUNT(*) AS count FROM assessments');
    const nextNum = (countRow ? countRow.count : 0) + 1;
    const assessmentId = String(body.assessment_id || `ASSESS_${String(nextNum).padStart(3, '0')}`).trim();
    const assessmentName = String(body.assessment_name || `${job.job_title} — Standard Company Screening`).trim();
    const variantIndex = Number(body.variant_index || 0);
    const now = formatIsoWithLocalOffset(new Date());

    const existing = db.get('SELECT assessment_id FROM assessments WHERE assessment_id = ?', [assessmentId]);
    const finalAssessmentId = existing ? `${assessmentId}_${Date.now().toString().slice(-4)}` : assessmentId;

    const generatedQuestions = generateQuestionsForSkills(skills, variantIndex);

    db.transaction(() => {
      db.run(
        `INSERT INTO assessments (
          assessment_id, assessment_name, job_opening_id,
          duration_minutes, passing_cutoff, total_marks,
          question_type, questions_per_skill, attempts_allowed,
          total_questions, status, created_at, updated_at
        ) VALUES (?, ?, ?, 15, 75, 100, 'MCQ', 1, 1, ?, 'Ready', ?, ?)`,
        [finalAssessmentId, assessmentName, jobOpeningId, generatedQuestions.length, now, now]
      );

      for (const q of generatedQuestions) {
        db.run(
          `INSERT INTO questions (
            assessment_id, skill_name, question_order, question_text,
            option_a, option_b, option_c, option_d, correct_option, marks, explanation, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            finalAssessmentId,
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

    const createdAssessment = db.get('SELECT * FROM assessments WHERE assessment_id = ?', [finalAssessmentId]);
    const createdQuestions = db.all(
      'SELECT * FROM questions WHERE assessment_id = ? ORDER BY question_order ASC',
      [finalAssessmentId]
    );

    return res.status(201).json({
      message: `Generated ${createdQuestions.length}-question assessment (100 total marks, 75% cutoff).`,
      assessment: createdAssessment,
      questions: createdQuestions,
    });
  });

  // Recruiter editing questions/answers before assigning
  router.put('/manage/:assessmentId', requireRecruiterOrApiKey, (req, res) => {
    const existing = db.get('SELECT * FROM assessments WHERE assessment_id = ?', [req.params.assessmentId]);
    if (!existing) {
      return res.status(404).json({ error: 'Assessment not found.' });
    }

    const body = req.body || {};
    const assessmentName = String(body.assessment_name || existing.assessment_name).trim();
    const questions = Array.isArray(body.questions) ? body.questions : null;
    const now = formatIsoWithLocalOffset(new Date());

    if (questions) {
      if (questions.length === 0) {
        return res.status(400).json({ error: 'Assessment must contain at least one question.' });
      }
      let totalMarks = 0;
      for (const q of questions) {
        const marks = Number(q.marks);
        if (!Number.isFinite(marks) || marks <= 0) {
          return res.status(400).json({ error: 'Every question must have positive marks.' });
        }
        if (!['A', 'B', 'C', 'D'].includes(String(q.correct_option || '').toUpperCase())) {
          return res.status(400).json({ error: 'correct_option must be A, B, C, or D.' });
        }
        if (!q.question_text || !q.option_a || !q.option_b || !q.option_c || !q.option_d) {
          return res.status(400).json({ error: 'All question text and four options (A-D) are required.' });
        }
        totalMarks += marks;
      }

      if (totalMarks !== 100) {
        return res.status(400).json({
          error: `Total marks across all questions must equal 100 (currently ${totalMarks}).`,
        });
      }

      db.transaction(() => {
        db.run(
          `UPDATE assessments SET assessment_name = ?, total_questions = ?, updated_at = ? WHERE assessment_id = ?`,
          [assessmentName, questions.length, now, req.params.assessmentId]
        );

        for (let idx = 0; idx < questions.length; idx += 1) {
          const q = questions[idx];
          if (q.id) {
            db.run(
              `UPDATE questions
               SET skill_name = ?, question_order = ?, question_text = ?,
                   option_a = ?, option_b = ?, option_c = ?, option_d = ?,
                   correct_option = ?, marks = ?, explanation = ?
               WHERE id = ? AND assessment_id = ?`,
              [
                String(q.skill_name).trim(),
                idx + 1,
                String(q.question_text).trim(),
                String(q.option_a).trim(),
                String(q.option_b).trim(),
                String(q.option_c).trim(),
                String(q.option_d).trim(),
                String(q.correct_option).toUpperCase(),
                Number(q.marks),
                String(q.explanation || '').trim(),
                q.id,
                req.params.assessmentId,
              ]
            );
          } else {
            db.run(
              `INSERT INTO questions (
                assessment_id, skill_name, question_order, question_text,
                option_a, option_b, option_c, option_d, correct_option, marks, explanation, created_at
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              [
                req.params.assessmentId,
                String(q.skill_name).trim(),
                idx + 1,
                String(q.question_text).trim(),
                String(q.option_a).trim(),
                String(q.option_b).trim(),
                String(q.option_c).trim(),
                String(q.option_d).trim(),
                String(q.correct_option).toUpperCase(),
                Number(q.marks),
                String(q.explanation || '').trim(),
                now,
              ]
            );
          }
        }
      });
    } else {
      db.run('UPDATE assessments SET assessment_name = ?, updated_at = ? WHERE assessment_id = ?', [
        assessmentName,
        now,
        req.params.assessmentId,
      ]);
    }

    const updatedAssessment = db.get('SELECT * FROM assessments WHERE assessment_id = ?', [req.params.assessmentId]);
    const updatedQuestions = db.all(
      'SELECT * FROM questions WHERE assessment_id = ? ORDER BY question_order ASC',
      [req.params.assessmentId]
    );

    return res.json({
      message: 'Assessment updated successfully.',
      assessment: updatedAssessment,
      questions: updatedQuestions,
    });
  });

  router.delete('/manage/:assessmentId', requireRecruiterOrApiKey, (req, res) => {
    const existing = db.get('SELECT * FROM assessments WHERE assessment_id = ?', [req.params.assessmentId]);
    if (!existing) {
      return res.status(404).json({ error: 'Assessment not found.' });
    }
    db.run('DELETE FROM assessments WHERE assessment_id = ?', [req.params.assessmentId]);
    return res.json({ message: 'Assessment deleted successfully.' });
  });

  // Assign an assessment to a candidate and generate unique invitation link
  router.post('/assign', requireRecruiterOrApiKey, (req, res) => {
    const body = req.body || {};
    const candidateId = String(body.candidate_id || body.candidateId || '').trim();
    if (!candidateId) {
      return res.status(400).json({ error: 'candidate_id is required.' });
    }

    const candidate = db.get('SELECT * FROM candidates WHERE candidate_id = ?', [candidateId]);
    if (!candidate) {
      return res.status(404).json({ error: 'Candidate not found.' });
    }

    const jobOpeningId = String(body.job_opening_id || candidate.job_opening_id || '').trim();
    if (!jobOpeningId) {
      return res.status(400).json({ error: 'Candidate must be associated with a job opening before assigning an assessment.' });
    }

    let assessment = null;
    if (body.assessment_id) {
      assessment = db.get('SELECT * FROM assessments WHERE assessment_id = ?', [String(body.assessment_id).trim()]);
    } else {
      assessment = db.get(
        'SELECT * FROM assessments WHERE job_opening_id = ? ORDER BY created_at DESC LIMIT 1',
        [jobOpeningId]
      );
    }

    const now = formatIsoWithLocalOffset(new Date());

    // Auto-generate an assessment if none exists yet for this job opening
    if (!assessment) {
      const job = db.get('SELECT * FROM job_openings WHERE job_opening_id = ?', [jobOpeningId]);
      if (!job) {
        return res.status(404).json({ error: 'Associated job opening not found.' });
      }
      const skills = JSON.parse(job.required_skills || '[]');
      if (skills.length === 0) {
        return res.status(400).json({ error: 'Job opening has no required skills to generate an assessment.' });
      }
      const countRow = db.get('SELECT COUNT(*) AS count FROM assessments');
      const newAssessId = `ASSESS_${String((countRow ? countRow.count : 0) + 1).padStart(3, '0')}`;
      const generatedQuestions = generateQuestionsForSkills(skills);

      db.transaction(() => {
        db.run(
          `INSERT INTO assessments (
            assessment_id, assessment_name, job_opening_id,
            duration_minutes, passing_cutoff, total_marks,
            question_type, questions_per_skill, attempts_allowed,
            total_questions, status, created_at, updated_at
          ) VALUES (?, ?, ?, 15, 75, 100, 'MCQ', 1, 1, ?, 'Ready', ?, ?)`,
          [newAssessId, `${job.job_title} — Standard Company Screening`, jobOpeningId, generatedQuestions.length, now, now]
        );
        for (const q of generatedQuestions) {
          db.run(
            `INSERT INTO questions (
              assessment_id, skill_name, question_order, question_text,
              option_a, option_b, option_c, option_d, correct_option, marks, explanation, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              newAssessId,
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

      assessment = db.get('SELECT * FROM assessments WHERE assessment_id = ?', [newAssessId]);
    }

    // Check existing active assignment unless force_new is true
    const existingActive = db.get(
      `SELECT * FROM assessment_assignments
       WHERE candidate_id = ? AND assessment_id = ? AND status IN ('Pending', 'In Progress')
       ORDER BY id DESC LIMIT 1`,
      [candidateId, assessment.assessment_id]
    );

    if (existingActive && !body.force_new) {
      return res.status(200).json({
        message: 'Candidate already has an active assessment invitation.',
        assignment: existingActive,
        invitation_url: existingActive.invitation_url,
      });
    }

    const token = uuidv4();
    const invitationUrl = `${env.frontendUrl.replace(/\/$/, '')}/assessment/${token}`;

    const insertRes = db.run(
      `INSERT INTO assessment_assignments (
        token, assessment_id, candidate_id, job_opening_id, status, invitation_url, assigned_at
      ) VALUES (?, ?, ?, ?, 'Pending', ?, ?)`,
      [token, assessment.assessment_id, candidateId, jobOpeningId, invitationUrl, now]
    );

    // Ensure recruitment stage is Engaged when assessment is assigned
    db.run(
      "UPDATE candidates SET recruitment_stage = 'Engaged', updated_at = ? WHERE candidate_id = ?",
      [now, candidateId]
    );

    const assignment = db.get('SELECT * FROM assessment_assignments WHERE id = ?', [insertRes.lastInsertRowid]);

    return res.status(201).json({
      message: 'Assessment assigned and invitation link generated.',
      assignment,
      invitation_url: invitationUrl,
    });
  });

  return router;
}

module.exports = { createAssessmentManagementRouter };
