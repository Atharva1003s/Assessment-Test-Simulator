const assert = require('assert');
const request = require('supertest');
const env = require('../src/config/env');
const { DatabaseManager } = require('../src/db/database');
const { seedDatabase } = require('../src/db/seed');
const { createApp } = require('../src/app');
const { distributeMarks, generateQuestionsForSkills } = require('../src/data/questionBank');

async function runTests() {
  console.log('Running TalentAssess AI End-to-End API & Evaluation Tests...');

  // 1. Test marks distribution & 1-question-per-skill rules
  assert.deepStrictEqual(distributeMarks(3), [34, 33, 33], '3 skills should distribute 34, 33, 33');
  assert.deepStrictEqual(distributeMarks(4), [25, 25, 25, 25], '4 skills should distribute 25 each');
  assert.deepStrictEqual(distributeMarks(5), [20, 20, 20, 20, 20], '5 skills should distribute 20 each');
  assert.deepStrictEqual(distributeMarks(6), [17, 17, 17, 17, 16, 16], '6 skills should sum to 100');
  for (let n = 1; n <= 10; n += 1) {
    const sum = distributeMarks(n).reduce((a, b) => a + b, 0);
    assert.strictEqual(sum, 100, `Sum for ${n} skills must equal 100`);
  }
  const gen = generateQuestionsForSkills(['Python', 'SQL', 'Machine Learning', 'Artificial Intelligence']);
  assert.strictEqual(gen.length, 4);
  console.log('PASS: Skill-based question generation & 100-mark distribution verified.');

  // 2. Initialize isolated in-memory SQLite DB & seed demo data
  const db = new DatabaseManager();
  await db.init(':memory:');
  seedDatabase(db);

  // Override webhook URL to avoid external network calls during unit test
  env.automationEdgeWebhookUrl = '';
  const app = createApp(db);

  const apiKey = env.automationEdgeApiKey || 'test_api_key';
  env.automationEdgeApiKey = apiKey;

  // 3. Verify API authentication is enforced
  const unauthRes = await request(app).get('/api/candidates');
  assert.strictEqual(unauthRes.status, 401, 'Unauthenticated request must return 401');

  // 4. Verify demo seeded candidate Bob DaMinion & job
  const bobRes = await request(app)
    .get('/api/candidates/249064000000417018')
    .set('x-api-key', apiKey);
  assert.strictEqual(bobRes.status, 200);
  assert.strictEqual(bobRes.body.candidate.candidate_name, 'Bob DaMinion');
  assert.strictEqual(bobRes.body.candidate.email, 'bob.daminion@gmail.com');
  assert.strictEqual(bobRes.body.candidate.job_opening_id, '2490640000000401110');
  console.log('PASS: Demo candidate Bob DaMinion & AI/ML Engineer job verified.');

  // 5. Verify Candidate Portal GET /:token does NOT expose correct_option
  const portalRes = await request(app).get('/api/assessments/demo-bob-daminion-ai-ml');
  assert.strictEqual(portalRes.status, 200);
  assert.strictEqual(portalRes.body.questions.length, 4);
  for (const q of portalRes.body.questions) {
    assert.strictEqual(q.correct_option, undefined, 'correct_option MUST NEVER be exposed to candidate portal');
    assert.strictEqual(q.explanation, undefined, 'explanation MUST NEVER be exposed to candidate portal');
  }
  console.log('PASS: Candidate portal hides correct answers securely.');

  // 6. Start, autosave, and submit Bob DaMinion with 3/4 correct (75% = PASS boundary)
  const startRes = await request(app).post('/api/assessments/demo-bob-daminion-ai-ml/start');
  assert.strictEqual(startRes.status, 200);
  assert.strictEqual(startRes.body.status, 'In Progress');

  // Fetch true answers internally from DB to simulate 3/4 correct (75%)
  const dbQuestions = db.all('SELECT * FROM questions WHERE assessment_id = ? ORDER BY question_order ASC', [
    'ASSESS_001',
  ]);
  const ansRes1 = await request(app)
    .post('/api/assessments/demo-bob-daminion-ai-ml/answer')
    .send({ question_id: dbQuestions[0].id, selected_option: dbQuestions[0].correct_option });
  assert.strictEqual(ansRes1.status, 200);

  const wrongOpt = dbQuestions[3].correct_option === 'A' ? 'B' : 'A';
  const submitRes = await request(app)
    .post('/api/assessments/demo-bob-daminion-ai-ml/submit')
    .send({
      answers: {
        [dbQuestions[1].id]: dbQuestions[1].correct_option,
        [dbQuestions[2].id]: dbQuestions[2].correct_option,
        [dbQuestions[3].id]: wrongOpt,
      },
    });
  assert.strictEqual(submitRes.status, 200);
  assert.strictEqual(submitRes.body.submitted, true);
  assert.strictEqual(submitRes.body.confirmation.candidate_id, '249064000000417018');

  // Duplicate submission must be blocked with 409
  const dupRes = await request(app)
    .post('/api/assessments/demo-bob-daminion-ai-ml/submit')
    .send({ answers: {} });
  assert.strictEqual(dupRes.status, 409, 'Duplicate submissions must be rejected with 409');

  // 7. Verify Evaluation Result & AutomationEdge JSON format (75% PASS -> Interview)
  const bobResultRes = await request(app)
    .get('/api/results/249064000000417018')
    .set('x-api-key', apiKey);
  assert.strictEqual(bobResultRes.status, 200);
  const aePayload = bobResultRes.body.automationedge_payload;
  assert.strictEqual(aePayload.candidate_id, '249064000000417018');
  assert.strictEqual(aePayload.job_id, '2490640000000401110');
  assert.strictEqual(aePayload.percentage, 75);
  assert.strictEqual(aePayload.marks_obtained, 75);
  assert.strictEqual(aePayload.cutoff_percentage, 75);
  assert.strictEqual(aePayload.result, 'PASS');
  assert.strictEqual(aePayload.next_stage, 'Interview');
  assert.strictEqual(aePayload.assessment_status, 'Completed');
  console.log('PASS: 75% inclusive PASS cutoff & AutomationEdge JSON format verified.');

  // 8. Test inbound AutomationEdge flow -> create job (3 skills), create candidate, assign, submit 1/3 (33% -> FAIL)
  const newJobRes = await request(app)
    .post('/api/jobs')
    .set('x-api-key', apiKey)
    .send({
      job_opening_id: '2490640000000999001',
      job_title: 'Backend Engineer',
      department: 'Core API',
      required_skills: ['Node.js', 'SQL', 'Docker'],
      auto_generate_assessment: true,
    });
  assert.strictEqual(newJobRes.status, 201);
  assert.strictEqual(newJobRes.body.assessment.total_questions, 3);

  const newCandRes = await request(app)
    .post('/api/candidates')
    .set('x-api-key', apiKey)
    .send({
      candidate_id: '249064000000999002',
      first_name: 'Sam',
      last_name: 'Tester',
      email: 'sam.tester@example.com',
      job_opening_id: '2490640000000999001',
      recruitment_stage: 'Engaged',
    });
  assert.strictEqual(newCandRes.status, 201);

  const assignRes = await request(app)
    .post('/api/assessments/assign')
    .set('x-api-key', apiKey)
    .send({ candidate_id: '249064000000999002' });
  assert.strictEqual(assignRes.status, 201);
  const token = assignRes.body.assignment.token;

  const newQs = db.all('SELECT * FROM questions WHERE assessment_id = ? ORDER BY question_order ASC', [
    newJobRes.body.assessment.assessment_id,
  ]);
  await request(app).post(`/api/assessments/${token}/start`);
  await request(app)
    .post(`/api/assessments/${token}/submit`)
    .send({
      answers: {
        [newQs[0].id]: newQs[0].correct_option, // 34 marks -> 34% -> FAIL
        [newQs[1].id]: newQs[1].correct_option === 'A' ? 'B' : 'A',
        [newQs[2].id]: newQs[2].correct_option === 'A' ? 'B' : 'A',
      },
    });

  const samResult = await request(app)
    .get('/api/results/249064000000999002')
    .set('x-api-key', apiKey);
  assert.strictEqual(samResult.status, 200);
  assert.strictEqual(samResult.body.automationedge_payload.percentage, 34);
  assert.strictEqual(samResult.body.automationedge_payload.result, 'FAIL');
  assert.strictEqual(samResult.body.automationedge_payload.next_stage, 'Assessment Failed');
  console.log('PASS: FAIL evaluation (<75%) & next_stage = "Assessment Failed" verified.');

  console.log('\nALL BACKEND TESTS PASSED SUCCESSFULLY!');
}

runTests().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
