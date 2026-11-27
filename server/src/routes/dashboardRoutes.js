const express = require('express');
const { requireRecruiterOrApiKey } = require('../middleware/auth');

function createDashboardRouter(db) {
  const router = express.Router();

  router.get('/stats', requireRecruiterOrApiKey, (_req, res) => {
    const totalCandidates = db.get('SELECT COUNT(*) AS count FROM candidates')?.count || 0;
    const totalJobOpenings = db.get('SELECT COUNT(*) AS count FROM job_openings')?.count || 0;
    const assessmentsCreated = db.get('SELECT COUNT(*) AS count FROM assessments')?.count || 0;
    const assessmentsAssigned = db.get('SELECT COUNT(*) AS count FROM assessment_assignments')?.count || 0;
    const assessmentsCompleted = db.get(
      "SELECT COUNT(*) AS count FROM assessment_assignments WHERE status = 'Completed'"
    )?.count || 0;
    const assessmentsPending = db.get(
      "SELECT COUNT(*) AS count FROM assessment_assignments WHERE status IN ('Pending', 'In Progress')"
    )?.count || 0;
    const candidatesPassed = db.get(
      "SELECT COUNT(*) AS count FROM assessment_results WHERE result = 'PASS'"
    )?.count || 0;
    const candidatesFailed = db.get(
      "SELECT COUNT(*) AS count FROM assessment_results WHERE result = 'FAIL'"
    )?.count || 0;

    const avgRow = db.get('SELECT ROUND(AVG(percentage), 1) AS avg_score FROM assessment_results');
    const averageScore = avgRow && avgRow.avg_score !== null ? avgRow.avg_score : 0;

    const recentAssessments = db.all(
      `SELECT
        aa.id AS assignment_id,
        aa.token,
        aa.status AS assessment_status,
        aa.assigned_at,
        aa.started_at,
        aa.submitted_at,
        aa.invitation_url,
        c.candidate_id,
        c.candidate_name,
        c.email,
        c.recruitment_stage,
        j.job_opening_id,
        j.job_title,
        a.assessment_id,
        a.assessment_name,
        ar.percentage,
        ar.marks_obtained,
        ar.total_marks,
        ar.result,
        ar.next_stage
      FROM assessment_assignments aa
      JOIN candidates c ON c.candidate_id = aa.candidate_id
      JOIN job_openings j ON j.job_opening_id = aa.job_opening_id
      JOIN assessments a ON a.assessment_id = aa.assessment_id
      LEFT JOIN assessment_results ar ON ar.assignment_id = aa.id
      ORDER BY COALESCE(aa.submitted_at, aa.assigned_at) DESC
      LIMIT 10`
    );

    const jobStats = db.all(
      `SELECT
        j.job_opening_id,
        j.job_title,
        COUNT(DISTINCT aa.id) AS assigned_count,
        COUNT(DISTINCT CASE WHEN aa.status = 'Completed' THEN aa.id END) AS completed_count,
        COUNT(DISTINCT CASE WHEN ar.result = 'PASS' THEN ar.id END) AS passed_count,
        COUNT(DISTINCT CASE WHEN ar.result = 'FAIL' THEN ar.id END) AS failed_count
      FROM job_openings j
      LEFT JOIN assessment_assignments aa ON aa.job_opening_id = j.job_opening_id
      LEFT JOIN assessment_results ar ON ar.assignment_id = aa.id
      GROUP BY j.job_opening_id, j.job_title
      ORDER BY assigned_count DESC`
    );

    const recentActivities = db.all(
      `SELECT
        il.id,
        il.direction,
        il.endpoint,
        il.candidate_id,
        il.assessment_id,
        il.delivery_status,
        il.http_status,
        il.created_at,
        c.candidate_name
      FROM integration_logs il
      LEFT JOIN candidates c ON c.candidate_id = il.candidate_id
      ORDER BY il.id DESC
      LIMIT 8`
    );

    res.json({
      summary: {
        totalCandidates,
        totalJobOpenings,
        assessmentsCreated,
        assessmentsAssigned,
        assessmentsCompleted,
        assessmentsPending,
        candidatesPassed,
        candidatesFailed,
        averageScore,
        cutoffPercentage: 75,
      },
      recentAssessments,
      jobStats,
      recentActivities,
    });
  });

  return router;
}

module.exports = { createDashboardRouter };
