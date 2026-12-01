const assert = require('assert');
const request = require('supertest');
const env = require('../src/config/env');
const { DatabaseManager } = require('../src/db/database');
const { seedDatabase } = require('../src/db/seed');
const { createApp } = require('../src/app');
const { distributeMarks, generateQuestionsForSkills } = require('../src/data/questionBank');

async function runTests() {
  console.log('Running TalentAssess AI End-to-End API & Evaluation Tests...');

  // 1. Test marks distribution & standardized 10-question company assessment
  assert.deepStrictEqual(distributeMarks(3), [34, 33, 33], '3 questions should distribute 34, 33, 33');
  assert.deepStrictEqual(distributeMarks(4), [25, 25, 25, 25], '4 questions should distribute 25 each');
  assert.deepStrictEqual(distributeMarks(5), [20, 20, 20, 20, 20], '5 questions should distribute 20 each');
  assert.deepStrictEqual(distributeMarks(6), [17, 17, 17, 17, 16, 16], '6 questions should sum to 100');
  for (let n = 1; n <= 10; n += 1) {
    const sum = distributeMarks(n).reduce((a, b) => a + b, 0);
    assert.strictEqual(sum, 100, `Sum for ${n} questions must equal 100`);
  }
  const genA = generateQuestionsForSkills(['Python', 'SQL']);
  const genB = generateQuestionsForSkills(['Docker', 'Kubernetes', 'AWS']);
  assert.strictEqual(genA.length, 10);
  assert.deepStrictEqual(genA, genB, 'All roles must receive the exact same non-technical company questions and options');
  console.log('PASS: Standardized 10-question company assessment & 100-mark distribution verified.');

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

  // 4. Verify initial candidates & results lists start empty, then create & assign a candidate via API
  const initialCandidatesRes = await request(app).get('/api/candidates').set('x-api-key', apiKey);
  assert.strictEqual(initialCandidatesRes.status, 200);
  assert.strictEqual(initialCandidatesRes.body.candidates.length, 0, 'Initial candidates list must be empty');

  const initialResultsRes = await request(app).get('/api/results').set('x-api-key', apiKey);
  assert.strictEqual(initialResultsRes.status, 200);
  assert.strictEqual(initialResultsRes.body.results.length, 0, 'Initial results list must be empty');

  const createCandRes = await request(app)
    .post('/api/candidates')
    .set('x-api-key', apiKey)
    .send({
      candidate_id: 'CAND_TEST_001',
      first_name: 'Alex',
      last_name: 'Taylor',
      email: 'alex.taylor@example.com',
      job_opening_id: '2490640000000401110',
      recruitment_stage: 'Engaged',
    });
  assert.strictEqual(createCandRes.status, 201);

  const assignAlexRes = await request(app)
    .post('/api/assessments/assign')
    .set('x-api-key', apiKey)
    .send({ candidate_id: 'CAND_TEST_001' });
  assert.strictEqual(assignAlexRes.status, 201);
  const alexToken = assignAlexRes.body.assignment.token;
  console.log('PASS: Empty initial candidate state & API candidate creation/assignment verified.');

  // 5. Verify Candidate Portal GET /:token does NOT expose correct_option
  const portalRes = await request(app).get(`/api/assessments/${alexToken}`);
  assert.strictEqual(portalRes.status, 200);
  assert.strictEqual(portalRes.body.questions.length, 10);
  for (const q of portalRes.body.questions) {
    assert.strictEqual(q.correct_option, undefined, 'correct_option MUST NEVER be exposed to candidate portal');
    assert.strictEqual(q.explanation, undefined, 'explanation MUST NEVER be exposed to candidate portal');
  }
  console.log('PASS: Candidate portal hides correct answers securely.');

  // 6. Start, autosave, and submit with 8/10 correct (80% >= 75% = PASS)
  const startRes = await request(app).post(`/api/assessments/${alexToken}/start`);
  assert.strictEqual(startRes.status, 200);
  assert.strictEqual(startRes.body.status, 'In Progress');

  // Fetch true answers internally from DB to simulate 8/10 correct (80%)
  const dbQuestions = db.all('SELECT * FROM questions WHERE assessment_id = ? ORDER BY question_order ASC', [
    'ASSESS_001',
  ]);
  const ansRes1 = await request(app)
    .post(`/api/assessments/${alexToken}/answer`)
    .send({ question_id: dbQuestions[0].id, selected_option: dbQuestions[0].correct_option });
  assert.strictEqual(ansRes1.status, 200);

  const answersPayload = {};
  dbQuestions.forEach((q, idx) => {
    if (idx === 0) return; // already autosaved
    answersPayload[q.id] = idx < 8 ? q.correct_option : (q.correct_option === 'A' ? 'B' : 'A');
  });

  const submitRes = await request(app)
    .post(`/api/assessments/${alexToken}/submit`)
    .send({ answers: answersPayload });
  assert.strictEqual(submitRes.status, 200);
  assert.strictEqual(submitRes.body.submitted, true);
  assert.strictEqual(submitRes.body.confirmation.candidate_id, 'CAND_TEST_001');

  // Duplicate submission must be blocked with 409
  const dupRes = await request(app)
    .post(`/api/assessments/${alexToken}/submit`)
    .send({ answers: {} });
  assert.strictEqual(dupRes.status, 409, 'Duplicate submissions must be rejected with 409');

  // 7. Verify Evaluation Result & AutomationEdge JSON format (80% PASS -> Interview)
  const alexResultRes = await request(app)
    .get('/api/results/CAND_TEST_001')
    .set('x-api-key', apiKey);
  assert.strictEqual(alexResultRes.status, 200);
  const aePayload = alexResultRes.body.automationedge_payload;
  assert.strictEqual(aePayload.candidate_id, 'CAND_TEST_001');
  assert.strictEqual(aePayload.job_id, '2490640000000401110');
  assert.strictEqual(aePayload.percentage, 80);
  assert.strictEqual(aePayload.marks_obtained, 80);
  assert.strictEqual(aePayload.cutoff_percentage, 75);
  assert.strictEqual(aePayload.result, 'PASS');
  assert.strictEqual(aePayload.next_stage, 'Interview');
  assert.strictEqual(aePayload.assessment_status, 'Completed');
  console.log('PASS: 75% inclusive PASS cutoff & AutomationEdge JSON format verified.');

  // 8. Test inbound AutomationEdge flow -> create job, create candidate, assign, submit 4/10 (40% -> FAIL)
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
  assert.strictEqual(newJobRes.body.assessment.total_questions, 10);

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
  assert.deepStrictEqual(
    newQs.map((q) => q.question_text),
    dbQuestions.map((q) => q.question_text),
    'Different job openings must serve the exact same questions'
  );
  await request(app).post(`/api/assessments/${token}/start`);
  const samAnswers = {};
  newQs.forEach((q, idx) => {
    samAnswers[q.id] = idx < 4 ? q.correct_option : (q.correct_option === 'A' ? 'B' : 'A'); // 40 marks -> 40% -> FAIL
  });
  await request(app)
    .post(`/api/assessments/${token}/submit`)
    .send({ answers: samAnswers });

  const samResult = await request(app)
    .get('/api/results/249064000000999002')
    .set('x-api-key', apiKey);
  assert.strictEqual(samResult.status, 200);
  assert.strictEqual(samResult.body.automationedge_payload.percentage, 40);
  assert.strictEqual(samResult.body.automationedge_payload.result, 'FAIL');
  assert.strictEqual(samResult.body.automationedge_payload.next_stage, 'Assessment Failed');
  console.log('PASS: FAIL evaluation (<75%) & next_stage = "Assessment Failed" verified.');

  // 9. Verify universal email entry endpoint preserves exact candidate_id from email/form
  const univRes = await request(app)
    .post('/api/assessments/universal-start')
    .send({ candidate_id: '249064000000987654', name: 'Walkin Candidate', email: 'walkin@example.com' });
  assert.strictEqual(univRes.status, 200);
  assert.strictEqual(univRes.body.candidate.candidate_id, '249064000000987654');
  assert.ok(univRes.body.token);
  const univPortalRes = await request(app).get(`/api/assessments/${univRes.body.token}`);
  assert.strictEqual(univPortalRes.status, 200);
  assert.strictEqual(univPortalRes.body.candidate.candidate_id, '249064000000987654');
  assert.deepStrictEqual(
    univPortalRes.body.questions.map((q) => q.question_text),
    dbQuestions.map((q) => q.question_text),
    'Universal email link must serve the exact same company questions'
  );

  // Submit universal candidate and verify GET /api/results returns the exact same candidate_id
  await request(app).post(`/api/assessments/${univRes.body.token}/start`);
  const univAnswers = {};
  univPortalRes.body.questions.forEach((q, idx) => {
    univAnswers[q.id] = dbQuestions[idx].correct_option;
  });
  await request(app)
    .post(`/api/assessments/${univRes.body.token}/submit`)
    .send({ answers: univAnswers });

  const univResultRes = await request(app)
    .get('/api/results/249064000000987654')
    .set('x-api-key', apiKey);
  assert.strictEqual(univResultRes.status, 200);
  assert.strictEqual(univResultRes.body.result.candidate_id, '249064000000987654');
  assert.strictEqual(univResultRes.body.automationedge_payload.candidate_id, '249064000000987654');
  console.log('PASS: Universal email Start Assessment preserves exact candidate_id in results.');

  // 10. Verify DELETE /api/candidates/:candidateId removes candidate and related results
  const delRes = await request(app)
    .delete('/api/candidates/249064000000987654')
    .set('x-api-key', apiKey);
  assert.strictEqual(delRes.status, 200);
  const afterDelCand = await request(app)
    .get('/api/candidates/249064000000987654')
    .set('x-api-key', apiKey);
  assert.strictEqual(afterDelCand.status, 404);
  const afterDelResult = await request(app)
    .get('/api/results/249064000000987654')
    .set('x-api-key', apiKey);
  assert.strictEqual(afterDelResult.status, 404);
  console.log('PASS: DELETE /api/candidates/:candidateId cascades cleanly.');

  console.log('\nALL BACKEND TESTS PASSED SUCCESSFULLY!');
}

runTests().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
