const env = require('../config/env');
const { generateQuestionsForSkills } = require('../data/questionBank');

function seedDatabase(db) {
  const existingJobs = db.get('SELECT COUNT(*) AS count FROM job_openings');
  if (existingJobs && existingJobs.count > 0) {
    return;
  }

  const baseFrontendUrl = env.frontendUrl.replace(/\/$/, '');
  const now = '2026-11-26T10:00:00+05:30';

  const jobs = [
    {
      job_opening_id: '2490640000000401110',
      job_title: 'AI/ML Engineer',
      department: 'Artificial Intelligence & Data',
      required_skills: ['Python', 'SQL', 'Machine Learning', 'Artificial Intelligence'],
      required_experience: '1-3 years',
      job_location: 'Remote / Bangalore',
      job_opening_status: 'Open',
    },
    {
      job_opening_id: '2490640000000401115',
      job_title: 'Full Stack Developer',
      department: 'Product Engineering',
      required_skills: ['JavaScript', 'TypeScript', 'React', 'Node.js', 'SQL'],
      required_experience: '2-4 years',
      job_location: 'Hybrid / Austin',
      job_opening_status: 'Open',
    },
    {
      job_opening_id: '2490640000000401122',
      job_title: 'Cloud DevOps Engineer',
      department: 'Platform Infrastructure',
      required_skills: ['Docker', 'Kubernetes', 'AWS'],
      required_experience: '2-5 years',
      job_location: 'Remote',
      job_opening_status: 'Open',
    },
    {
      job_opening_id: '2490640000000401130',
      job_title: 'Data Analyst',
      department: 'Business Intelligence',
      required_skills: ['SQL', 'Python', 'Data Analysis', 'Statistics'],
      required_experience: '1-2 years',
      job_location: 'New York / Hybrid',
      job_opening_status: 'Open',
    },
  ];

  db.transaction(() => {
    for (const job of jobs) {
      db.run(
        `INSERT INTO job_openings (
          job_opening_id, job_title, department, required_skills,
          required_experience, job_location, job_opening_status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          job.job_opening_id,
          job.job_title,
          job.department,
          JSON.stringify(job.required_skills),
          job.required_experience,
          job.job_location,
          job.job_opening_status,
          now,
          now,
        ]
      );
    }

    const assessments = [
      {
        assessment_id: 'ASSESS_001',
        assessment_name: 'Standard Company Screening Assessment (AI/ML)',
        job_opening_id: '2490640000000401110',
        skills: ['Quantitative Aptitude', 'Logical Reasoning', 'Verbal Ability', 'Workplace Judgment'],
      },
      {
        assessment_id: 'ASSESS_002',
        assessment_name: 'Standard Company Screening Assessment (Full Stack)',
        job_opening_id: '2490640000000401115',
        skills: ['Quantitative Aptitude', 'Logical Reasoning', 'Verbal Ability', 'Workplace Judgment'],
      },
      {
        assessment_id: 'ASSESS_003',
        assessment_name: 'Standard Company Screening Assessment (DevOps)',
        job_opening_id: '2490640000000401122',
        skills: ['Quantitative Aptitude', 'Logical Reasoning', 'Verbal Ability', 'Workplace Judgment'],
      },
    ];

    for (const assess of assessments) {
      const generatedQuestions = generateQuestionsForSkills(assess.skills);
      db.run(
        `INSERT INTO assessments (
          assessment_id, assessment_name, job_opening_id,
          duration_minutes, passing_cutoff, total_marks,
          question_type, questions_per_skill, attempts_allowed,
          total_questions, status, created_at, updated_at
        ) VALUES (?, ?, ?, 15, 75, 100, 'MCQ', 1, 1, ?, 'Ready', ?, ?)`,
        [
          assess.assessment_id,
          assess.assessment_name,
          assess.job_opening_id,
          generatedQuestions.length,
          now,
          now,
        ]
      );

      for (const q of generatedQuestions) {
        db.run(
          `INSERT INTO questions (
            assessment_id, skill_name, question_order, question_text,
            option_a, option_b, option_c, option_d, correct_option, marks, explanation, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            assess.assessment_id,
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
    }

    // Keep candidates, assignments, results, and logs empty on startup so only real test-takers appear.
  });
}

module.exports = { seedDatabase };
