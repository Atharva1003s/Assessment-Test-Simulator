/**
 * Standardized Company General Assessment (Non-Technical).
 * Rules:
 * - Same 10 questions and same 4 options (A, B, C, D) for EVERY candidate,
 *   regardless of role, job opening, or domain.
 * - Covers standard corporate screening areas: Quantitative Aptitude,
 *   Logical Reasoning, Verbal Ability, Data Interpretation, and Workplace Judgment.
 * - 10 questions x 10 marks = 100 total marks (75% passing cutoff).
 */

const STANDARD_COMPANY_QUESTIONS = [
  {
    skill_name: 'Quantitative Aptitude',
    question_order: 1,
    question_text:
      'A company sells a software subscription for $1,200 per year and offers a 15% discount for annual upfront payment. What is the discounted annual price?',
    option_a: '$1,000',
    option_b: '$1,020',
    option_c: '$1,050',
    option_d: '$1,080',
    correct_option: 'B',
    marks: 10,
    explanation: '15% of 1,200 is 180; 1,200 - 180 = 1,020.',
  },
  {
    skill_name: 'Logical Reasoning',
    question_order: 2,
    question_text:
      'Find the next number in the following sequence: 4, 9, 19, 39, 79, ?',
    option_a: '119',
    option_b: '149',
    option_c: '159',
    option_d: '169',
    correct_option: 'C',
    marks: 10,
    explanation: 'Each term is (previous term x 2) + 1: (79 x 2) + 1 = 159.',
  },
  {
    skill_name: 'Work & Time',
    question_order: 3,
    question_text:
      'If 6 team members can complete a standard audit report in 8 days, how many days will it take 4 team members working at the same pace to complete the same report?',
    option_a: '10 days',
    option_b: '12 days',
    option_c: '14 days',
    option_d: '16 days',
    correct_option: 'B',
    marks: 10,
    explanation: 'Total work = 6 x 8 = 48 person-days. With 4 people: 48 / 4 = 12 days.',
  },
  {
    skill_name: 'Data Interpretation',
    question_order: 4,
    question_text:
      'In Q1, a branch recorded 240 customer inquiries, and 180 were resolved within 24 hours. What percentage of inquiries were resolved within 24 hours?',
    option_a: '65%',
    option_b: '70%',
    option_c: '75%',
    option_d: '80%',
    correct_option: 'C',
    marks: 10,
    explanation: '(180 / 240) x 100 = 75%.',
  },
  {
    skill_name: 'Verbal Ability',
    question_order: 5,
    question_text:
      'Choose the word that is closest in meaning (synonym) to "CONCISE" in professional business communication:',
    option_a: 'Lengthy',
    option_b: 'Brief and clear',
    option_c: 'Confusing',
    option_d: 'Delayed',
    correct_option: 'B',
    marks: 10,
    explanation: 'Concise means giving a lot of information clearly and in a few words.',
  },
  {
    skill_name: 'Grammar & Comprehension',
    question_order: 6,
    question_text:
      'Select the grammatically correct sentence for an official client email:',
    option_a: 'Neither the manager nor the team members was informed about the schedule change.',
    option_b: 'Neither the manager nor the team members were informed about the schedule change.',
    option_c: 'Neither the manager or the team members were inform about the schedule change.',
    option_d: 'Neither the manager nor the team members is informed about the schedule change.',
    correct_option: 'B',
    marks: 10,
    explanation: 'With "neither...nor", the verb agrees with the nearer subject ("team members" -> "were").',
  },
  {
    skill_name: 'Analytical Reasoning',
    question_order: 7,
    question_text:
      'All project leads attend the Monday review. Riya attended the Monday review. Which statement is definitely true?',
    option_a: 'Riya is definitely a project lead.',
    option_b: 'Riya is not a project lead.',
    option_c: 'Riya may or may not be a project lead.',
    option_d: 'No project lead attended the Monday review.',
    correct_option: 'C',
    marks: 10,
    explanation: 'Other employees besides project leads may also attend the Monday review, so Riya may or may not be a project lead.',
  },
  {
    skill_name: 'Workplace Prioritization',
    question_order: 8,
    question_text:
      'You are assigned two urgent tasks by different managers due at the end of the day, and both require 5 hours each. What is the most professional course of action?',
    option_a: 'Ignore one task and complete whichever feels easier without telling anyone.',
    option_b: 'Rush both tasks with incomplete quality and avoid mentioning the conflict.',
    option_c: 'Proactively inform both managers about the capacity conflict and align on priorities or revised timelines.',
    option_d: 'Wait until the end of the day to report that neither task is finished.',
    correct_option: 'C',
    marks: 10,
    explanation: 'Transparent, proactive communication helps stakeholders align on priorities early.',
  },
  {
    skill_name: 'Teamwork & Conflict Resolution',
    question_order: 9,
    question_text:
      'During a cross-functional meeting, a teammate strongly disagrees with your proposed approach in front of others. How should you respond?',
    option_a: 'Dismiss their feedback immediately so you keep control of the meeting.',
    option_b: 'Listen to their perspective calmly, ask clarifying questions, and evaluate both options objectively.',
    option_c: 'Stop participating in the project and escalate straight to HR.',
    option_d: 'Agree publicly even if you believe it will fail, then complain privately afterward.',
    correct_option: 'B',
    marks: 10,
    explanation: 'Constructive listening and objective evaluation lead to better team decisions and mutual respect.',
  },
  {
    skill_name: 'Workplace Integrity',
    question_order: 10,
    question_text:
      'While preparing a quarterly report, you notice a calculation error that makes your department look better than actual results. Nobody else has spotted it yet. What should you do?',
    option_a: 'Leave the error as-is since it reflects positively on the team.',
    option_b: 'Delete the supporting spreadsheet so no one can verify the numbers.',
    option_c: 'Correct the error immediately and transparently share the accurate figures with your manager.',
    option_d: 'Wait until next quarter and adjust the numbers quietly without explanation.',
    correct_option: 'C',
    marks: 10,
    explanation: 'Data accuracy and ethical transparency are core expectations in every organization.',
  },
];

/**
 * Distribute 100 marks as evenly as possible across N questions.
 * Total marks always equals 100.
 */
function distributeMarks(questionCount) {
  if (!Number.isInteger(questionCount) || questionCount <= 0) {
    throw new Error('Question count must be a positive integer.');
  }
  const base = Math.floor(100 / questionCount);
  const remainder = 100 % questionCount;
  return Array.from({ length: questionCount }, (_, idx) => (idx < remainder ? base + 1 : base));
}

/**
 * Return the standardized non-technical company assessment questions.
 * Every candidate receives the exact same questions and options.
 */
function generateStandardCompanyQuestions() {
  return STANDARD_COMPANY_QUESTIONS.map((q) => ({ ...q }));
}

/**
 * Kept for backwards compatibility with existing callers;
 * always returns the unified non-technical company assessment.
 */
function generateQuestionsForSkills(_skills = [], _variantIndex = 0) {
  return generateStandardCompanyQuestions();
}

module.exports = {
  STANDARD_COMPANY_QUESTIONS,
  distributeMarks,
  generateStandardCompanyQuestions,
  generateQuestionsForSkills,
};
