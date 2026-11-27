const { sendAssessmentResultToAutomationEdge } = require('./webhookService');

function formatIsoWithLocalOffset(date = new Date()) {
  const pad = (n) => String(Math.floor(Math.abs(n))).padStart(2, '0');
  const offsetMin = -date.getTimezoneOffset();
  const sign = offsetMin >= 0 ? '+' : '-';
  const hh = pad(offsetMin / 60);
  const mm = pad(offsetMin % 60);
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}${sign}${hh}:${mm}`
  );
}

function buildAutomationEdgeResultPayload({ candidate, job, resultRow, assessmentId }) {
  return {
    candidate_id: String(candidate.candidate_id),
    candidate_name: candidate.candidate_name,
    email: candidate.email,
    job_id: String(job ? job.job_opening_id : candidate.job_opening_id || ''),
    job_title: job ? job.job_title : candidate.job_title,
    assessment_id: assessmentId,
    total_questions: resultRow.total_questions,
    correct_answers: resultRow.correct_answers,
    incorrect_answers: resultRow.incorrect_answers,
    total_marks: resultRow.total_marks,
    marks_obtained: resultRow.marks_obtained,
    cutoff_percentage: resultRow.cutoff_percentage,
    percentage: resultRow.percentage,
    result: resultRow.result,
    assessment_status: 'Completed',
    next_stage: resultRow.next_stage,
    submitted_at: resultRow.submitted_at,
  };
}

/**
 * Evaluate submitted answers for an assignment, persist results,
 * and dispatch the result webhook to AutomationEdge.
 */
async function evaluateAndCompleteAssignment(db, assignment, submittedAnswersMap = {}) {
  const nowIso = formatIsoWithLocalOffset(new Date());

  const candidate = db.get('SELECT * FROM candidates WHERE candidate_id = ?', [assignment.candidate_id]);
  const assessment = db.get('SELECT * FROM assessments WHERE assessment_id = ?', [assignment.assessment_id]);
  const job = db.get('SELECT * FROM job_openings WHERE job_opening_id = ?', [assignment.job_opening_id]);
  const questions = db.all(
    'SELECT * FROM questions WHERE assessment_id = ? ORDER BY question_order ASC',
    [assignment.assessment_id]
  );

  if (!candidate || !assessment || questions.length === 0) {
    throw new Error('Assessment or candidate records are incomplete for evaluation.');
  }

  let correctAnswers = 0;
  let incorrectAnswers = 0;
  let marksObtained = 0;
  const totalMarks = assessment.total_marks || 100;
  const cutoff = 75; // Fixed at 75% per specification
  const skillBreakdown = [];

  db.transaction(() => {
    for (const q of questions) {
      let selected = submittedAnswersMap[q.id] ?? submittedAnswersMap[String(q.id)] ?? null;
      if (!selected) {
        const saved = db.get(
          'SELECT selected_option FROM candidate_answers WHERE assignment_id = ? AND question_id = ?',
          [assignment.id, q.id]
        );
        if (saved && saved.selected_option) {
          selected = saved.selected_option;
        }
      }

      const normalizedSelected = selected ? String(selected).toUpperCase().trim() : null;
      const validSelected = ['A', 'B', 'C', 'D'].includes(normalizedSelected) ? normalizedSelected : null;
      const isCorrect = validSelected !== null && validSelected === q.correct_option;
      const awarded = isCorrect ? q.marks : 0;

      if (isCorrect) {
        correctAnswers += 1;
        marksObtained += awarded;
      } else {
        incorrectAnswers += 1;
      }

      const existingAns = db.get(
        'SELECT id FROM candidate_answers WHERE assignment_id = ? AND question_id = ?',
        [assignment.id, q.id]
      );

      if (existingAns) {
        db.run(
          `UPDATE candidate_answers
           SET selected_option = ?, is_correct = ?, marks_awarded = ?, answered_at = ?
           WHERE id = ?`,
          [validSelected, isCorrect ? 1 : 0, awarded, nowIso, existingAns.id]
        );
      } else {
        db.run(
          `INSERT INTO candidate_answers (assignment_id, question_id, selected_option, is_correct, marks_awarded, answered_at)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [assignment.id, q.id, validSelected, isCorrect ? 1 : 0, awarded, nowIso]
        );
      }

      skillBreakdown.push({
        skill_name: q.skill_name,
        question_id: q.id,
        question_text: q.question_text,
        selected_option: validSelected,
        correct_option: q.correct_option,
        is_correct: isCorrect,
        marks_obtained: awarded,
        max_marks: q.marks,
      });
    }

    const percentage = Math.round(((marksObtained / totalMarks) * 100) * 100) / 100;
    const finalResult = percentage >= cutoff ? 'PASS' : 'FAIL';
    const nextStage = finalResult === 'PASS' ? 'Interview' : 'Assessment Failed';

    db.run(
      `UPDATE assessment_assignments
       SET status = 'Completed',
           started_at = COALESCE(started_at, ?),
           submitted_at = ?
       WHERE id = ?`,
      [nowIso, nowIso, assignment.id]
    );

    db.run(
      `INSERT INTO assessment_results (
        assignment_id, candidate_id, job_opening_id, assessment_id,
        total_questions, correct_answers, incorrect_answers, total_marks,
        marks_obtained, cutoff_percentage, percentage, result, next_stage,
        skill_breakdown, submitted_at, evaluated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        assignment.id,
        candidate.candidate_id,
        assignment.job_opening_id,
        assessment.assessment_id,
        questions.length,
        correctAnswers,
        incorrectAnswers,
        totalMarks,
        marksObtained,
        cutoff,
        percentage,
        finalResult,
        nextStage,
        JSON.stringify(skillBreakdown),
        nowIso,
        nowIso,
      ]
    );
  });

  const savedResult = db.get('SELECT * FROM assessment_results WHERE assignment_id = ?', [assignment.id]);
  const automationEdgePayload = buildAutomationEdgeResultPayload({
    candidate,
    job,
    resultRow: savedResult,
    assessmentId: assessment.assessment_id,
  });

  const webhookDispatch = await sendAssessmentResultToAutomationEdge(db, automationEdgePayload);

  return {
    result: {
      ...savedResult,
      skill_breakdown: JSON.parse(savedResult.skill_breakdown),
    },
    automationEdgePayload,
    webhookDispatch,
  };
}

module.exports = {
  evaluateAndCompleteAssignment,
  buildAutomationEdgeResultPayload,
  formatIsoWithLocalOffset,
};
