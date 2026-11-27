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

    const candidates = [
      {
        candidate_id: '249064000000417018',
        candidate_name: 'Bob DaMinion',
        first_name: 'Bob',
        last_name: 'DaMinion',
        email: 'bob.daminion@gmail.com',
        mobile_number: '+1-555-0142',
        job_opening_id: '2490640000000401110',
        job_title: 'AI/ML Engineer',
        required_skills: ['Python', 'SQL', 'Machine Learning', 'Artificial Intelligence'],
        candidate_skills: ['Python', 'SQL', 'Machine Learning', 'Artificial Intelligence', 'Pandas'],
        recruitment_stage: 'Engaged',
      },
      {
        candidate_id: '249064000000417025',
        candidate_name: 'Elena Rostova',
        first_name: 'Elena',
        last_name: 'Rostova',
        email: 'elena.rostova@example.com',
        mobile_number: '+1-555-0189',
        job_opening_id: '2490640000000401110',
        job_title: 'AI/ML Engineer',
        required_skills: ['Python', 'SQL', 'Machine Learning', 'Artificial Intelligence'],
        candidate_skills: ['Python', 'SQL', 'Machine Learning', 'Artificial Intelligence', 'PyTorch'],
        recruitment_stage: 'Engaged',
      },
      {
        candidate_id: '249064000000417031',
        candidate_name: 'Marcus Vance',
        first_name: 'Marcus',
        last_name: 'Vance',
        email: 'marcus.vance@example.com',
        mobile_number: '+1-555-0194',
        job_opening_id: '2490640000000401115',
        job_title: 'Full Stack Developer',
        required_skills: ['JavaScript', 'TypeScript', 'React', 'Node.js', 'SQL'],
        candidate_skills: ['JavaScript', 'TypeScript', 'React', 'Node.js', 'SQL'],
        recruitment_stage: 'Engaged',
      },
      {
        candidate_id: '249064000000417044',
        candidate_name: 'Priya Nair',
        first_name: 'Priya',
        last_name: 'Nair',
        email: 'priya.nair@example.com',
        mobile_number: '+1-555-0167',
        job_opening_id: '2490640000000401122',
        job_title: 'Cloud DevOps Engineer',
        required_skills: ['Docker', 'Kubernetes', 'AWS'],
        candidate_skills: ['Docker', 'Kubernetes', 'AWS', 'Terraform'],
        recruitment_stage: 'Engaged',
      },
      {
        candidate_id: '249064000000417059',
        candidate_name: 'Liam OConnor',
        first_name: 'Liam',
        last_name: 'OConnor',
        email: 'liam.oconnor@example.com',
        mobile_number: '+1-555-0123',
        job_opening_id: '2490640000000401115',
        job_title: 'Full Stack Developer',
        required_skills: ['JavaScript', 'TypeScript', 'React', 'Node.js', 'SQL'],
        candidate_skills: ['JavaScript', 'React', 'SQL'],
        recruitment_stage: 'Engaged',
      },
    ];

    for (const c of candidates) {
      db.run(
        `INSERT INTO candidates (
          candidate_id, candidate_name, first_name, last_name, email, mobile_number,
          job_opening_id, job_title, required_skills, candidate_skills, recruitment_stage,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          c.candidate_id,
          c.candidate_name,
          c.first_name,
          c.last_name,
          c.email,
          c.mobile_number,
          c.job_opening_id,
          c.job_title,
          JSON.stringify(c.required_skills),
          JSON.stringify(c.candidate_skills),
          c.recruitment_stage,
          now,
          now,
        ]
      );
    }

    // 1. Bob DaMinion -> Pending Demo Assessment ready to take right away
    db.run(
      `INSERT INTO assessment_assignments (
        token, assessment_id, candidate_id, job_opening_id, status, invitation_url, assigned_at
      ) VALUES (?, ?, ?, ?, 'Pending', ?, ?)`,
      [
        'demo-bob-daminion-ai-ml',
        'ASSESS_001',
        '249064000000417018',
        '2490640000000401110',
        `${baseFrontendUrl}/assessment/demo-bob-daminion-ai-ml`,
        now,
      ]
    );

    // 2. Elena Rostova -> Completed PASS (100%)
    const elenaAssign = db.run(
      `INSERT INTO assessment_assignments (
        token, assessment_id, candidate_id, job_opening_id, status, invitation_url,
        assigned_at, started_at, expires_at, submitted_at
      ) VALUES (?, ?, ?, ?, 'Completed', ?, ?, ?, ?, ?)`,
      [
        'demo-elena-rostova-ai-ml',
        'ASSESS_001',
        '249064000000417025',
        '2490640000000401110',
        `${baseFrontendUrl}/assessment/demo-elena-rostova-ai-ml`,
        '2026-11-26T09:30:00+05:30',
        '2026-11-26T09:45:00+05:30',
        '2026-11-26T10:00:00+05:30',
        '2026-11-26T09:53:12+05:30',
      ]
    );

    const assess1Questions = db.all('SELECT * FROM questions WHERE assessment_id = ? ORDER BY question_order ASC', ['ASSESS_001']);
    const elenaBreakdown = assess1Questions.map((q) => {
      db.run(
        `INSERT INTO candidate_answers (assignment_id, question_id, selected_option, is_correct, marks_awarded, answered_at)
         VALUES (?, ?, ?, 1, ?, ?)`,
        [elenaAssign.lastInsertRowid, q.id, q.correct_option, q.marks, '2026-11-26T09:51:00+05:30']
      );
      return {
        skill_name: q.skill_name,
        question_id: q.id,
        question_text: q.question_text,
        selected_option: q.correct_option,
        correct_option: q.correct_option,
        is_correct: true,
        marks_obtained: q.marks,
        max_marks: q.marks,
      };
    });

    db.run(
      `INSERT INTO assessment_results (
        assignment_id, candidate_id, job_opening_id, assessment_id,
        total_questions, correct_answers, incorrect_answers, total_marks, marks_obtained,
        cutoff_percentage, percentage, result, next_stage, skill_breakdown, submitted_at, evaluated_at
      ) VALUES (?, ?, ?, ?, ?, ?, 0, 100, 100, 75, 100, 'PASS', 'Interview', ?, ?, ?)`,
      [
        elenaAssign.lastInsertRowid,
        '249064000000417025',
        '2490640000000401110',
        'ASSESS_001',
        assess1Questions.length,
        assess1Questions.length,
        JSON.stringify(elenaBreakdown),
        '2026-11-26T09:53:12+05:30',
        '2026-11-26T09:53:12+05:30',
      ]
    );

    // 3. Marcus Vance -> Completed PASS (80%)
    const marcusAssign = db.run(
      `INSERT INTO assessment_assignments (
        token, assessment_id, candidate_id, job_opening_id, status, invitation_url,
        assigned_at, started_at, expires_at, submitted_at
      ) VALUES (?, ?, ?, ?, 'Completed', ?, ?, ?, ?, ?)`,
      [
        'demo-marcus-vance-fullstack',
        'ASSESS_002',
        '249064000000417031',
        '2490640000000401115',
        `${baseFrontendUrl}/assessment/demo-marcus-vance-fullstack`,
        '2026-11-26T10:15:00+05:30',
        '2026-11-26T10:20:00+05:30',
        '2026-11-26T10:35:00+05:30',
        '2026-11-26T10:31:45+05:30',
      ]
    );

    const assess2Questions = db.all('SELECT * FROM questions WHERE assessment_id = ? ORDER BY question_order ASC', ['ASSESS_002']);
    const marcusBreakdown = assess2Questions.map((q, idx) => {
      const isRight = idx < 8; // misses 2 of 10 -> 80%
      const chosen = isRight ? q.correct_option : (q.correct_option === 'A' ? 'B' : 'A');
      const marks = isRight ? q.marks : 0;
      db.run(
        `INSERT INTO candidate_answers (assignment_id, question_id, selected_option, is_correct, marks_awarded, answered_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [marcusAssign.lastInsertRowid, q.id, chosen, isRight ? 1 : 0, marks, '2026-11-26T10:29:00+05:30']
      );
      return {
        skill_name: q.skill_name,
        question_id: q.id,
        question_text: q.question_text,
        selected_option: chosen,
        correct_option: q.correct_option,
        is_correct: isRight,
        marks_obtained: marks,
        max_marks: q.marks,
      };
    });

    db.run(
      `INSERT INTO assessment_results (
        assignment_id, candidate_id, job_opening_id, assessment_id,
        total_questions, correct_answers, incorrect_answers, total_marks, marks_obtained,
        cutoff_percentage, percentage, result, next_stage, skill_breakdown, submitted_at, evaluated_at
      ) VALUES (?, ?, ?, ?, ?, 8, 2, 100, 80, 75, 80, 'PASS', 'Interview', ?, ?, ?)`,
      [
        marcusAssign.lastInsertRowid,
        '249064000000417031',
        '2490640000000401115',
        'ASSESS_002',
        assess2Questions.length,
        JSON.stringify(marcusBreakdown),
        '2026-11-26T10:31:45+05:30',
        '2026-11-26T10:31:45+05:30',
      ]
    );

    // 4. Liam OConnor -> Completed FAIL (40%)
    const liamAssign = db.run(
      `INSERT INTO assessment_assignments (
        token, assessment_id, candidate_id, job_opening_id, status, invitation_url,
        assigned_at, started_at, expires_at, submitted_at
      ) VALUES (?, ?, ?, ?, 'Completed', ?, ?, ?, ?, ?)`,
      [
        'demo-liam-oconnor-fullstack',
        'ASSESS_002',
        '249064000000417059',
        '2490640000000401115',
        `${baseFrontendUrl}/assessment/demo-liam-oconnor-fullstack`,
        '2026-11-26T11:00:00+05:30',
        '2026-11-26T11:05:00+05:30',
        '2026-11-26T11:20:00+05:30',
        '2026-11-26T11:16:20+05:30',
      ]
    );

    const liamBreakdown = assess2Questions.map((q, idx) => {
      const isRight = idx < 4; // 4 of 10 -> 40%
      const chosen = isRight ? q.correct_option : (q.correct_option === 'A' ? 'B' : 'A');
      const marks = isRight ? q.marks : 0;
      db.run(
        `INSERT INTO candidate_answers (assignment_id, question_id, selected_option, is_correct, marks_awarded, answered_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [liamAssign.lastInsertRowid, q.id, chosen, isRight ? 1 : 0, marks, '2026-11-26T11:14:00+05:30']
      );
      return {
        skill_name: q.skill_name,
        question_id: q.id,
        question_text: q.question_text,
        selected_option: chosen,
        correct_option: q.correct_option,
        is_correct: isRight,
        marks_obtained: marks,
        max_marks: q.marks,
      };
    });

    db.run(
      `INSERT INTO assessment_results (
        assignment_id, candidate_id, job_opening_id, assessment_id,
        total_questions, correct_answers, incorrect_answers, total_marks, marks_obtained,
        cutoff_percentage, percentage, result, next_stage, skill_breakdown, submitted_at, evaluated_at
      ) VALUES (?, ?, ?, ?, ?, 4, 6, 100, 40, 75, 40, 'FAIL', 'Assessment Failed', ?, ?, ?)`,
      [
        liamAssign.lastInsertRowid,
        '249064000000417059',
        '2490640000000401115',
        'ASSESS_002',
        assess2Questions.length,
        JSON.stringify(liamBreakdown),
        '2026-11-26T11:16:20+05:30',
        '2026-11-26T11:16:20+05:30',
      ]
    );

    // 5. Priya Nair -> Pending (Cloud DevOps)
    db.run(
      `INSERT INTO assessment_assignments (
        token, assessment_id, candidate_id, job_opening_id, status, invitation_url, assigned_at
      ) VALUES (?, ?, ?, ?, 'Pending', ?, ?)`,
      [
        'demo-priya-nair-devops',
        'ASSESS_003',
        '249064000000417044',
        '2490640000000401122',
        `${baseFrontendUrl}/assessment/demo-priya-nair-devops`,
        '2026-11-26T12:00:00+05:30',
      ]
    );

    // Seed integration logs
    const sampleWebhookPayload = {
      candidate_id: '249064000000417025',
      candidate_name: 'Elena Rostova',
      email: 'elena.rostova@example.com',
      job_id: '2490640000000401110',
      job_title: 'AI/ML Engineer',
      assessment_id: 'ASSESS_001',
      total_questions: 4,
      correct_answers: 4,
      incorrect_answers: 0,
      total_marks: 100,
      marks_obtained: 100,
      cutoff_percentage: 75,
      percentage: 100,
      result: 'PASS',
      assessment_status: 'Completed',
      next_stage: 'Interview',
      submitted_at: '2026-11-26T09:53:12+05:30',
    };

    db.run(
      `INSERT INTO integration_logs (
        direction, endpoint, method, candidate_id, assessment_id,
        request_payload, response_payload, http_status, delivery_status, created_at
      ) VALUES ('OUTBOUND', '/api/webhooks/automationedge', 'POST', ?, ?, ?, ?, 200, 'SUCCESS', ?)`,
      [
        '249064000000417025',
        'ASSESS_001',
        JSON.stringify(sampleWebhookPayload),
        JSON.stringify({ received: true, workflow_triggered: 'ZohoRecruit_Stage_Interview' }),
        '2026-11-26T09:53:13+05:30',
      ]
    );

    db.run(
      `INSERT INTO integration_logs (
        direction, endpoint, method, candidate_id, assessment_id,
        request_payload, response_payload, http_status, delivery_status, created_at
      ) VALUES ('INBOUND', '/api/candidates', 'POST', ?, NULL, ?, ?, 201, 'SUCCESS', ?)`,
      [
        '249064000000417018',
        JSON.stringify({
          candidate_id: '249064000000417018',
          candidate_name: 'Bob DaMinion',
          email: 'bob.daminion@gmail.com',
          job_opening_id: '2490640000000401110',
          recruitment_stage: 'Engaged',
        }),
        JSON.stringify({ status: 'synced', candidate_id: '249064000000417018' }),
        now,
      ]
    );
  });
}

module.exports = { seedDatabase };
