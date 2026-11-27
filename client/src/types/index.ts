export interface JobOpening {
  job_opening_id: string;
  job_title: string;
  department: string;
  required_skills: string[];
  required_experience: string;
  job_location: string;
  job_opening_status: string;
  candidate_count?: number;
  assessment_count?: number;
  created_at: string;
  updated_at: string;
}

export interface Candidate {
  candidate_id: string;
  candidate_name: string;
  first_name: string;
  last_name: string;
  email: string;
  mobile_number: string;
  job_opening_id: string | null;
  job_title: string;
  required_skills: string[];
  candidate_skills: string[];
  recruitment_stage: string;
  assessment_status?: string;
  assessment_token?: string | null;
  invitation_url?: string | null;
  assessment_id?: string | null;
  assigned_at?: string | null;
  submitted_at?: string | null;
  percentage?: number | null;
  marks_obtained?: number | null;
  result?: 'PASS' | 'FAIL' | null;
  next_stage?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Question {
  id: number;
  assessment_id?: string;
  skill_name: string;
  question_order: number;
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_option?: 'A' | 'B' | 'C' | 'D';
  marks: number;
  explanation?: string;
}

export interface Assessment {
  assessment_id: string;
  assessment_name: string;
  job_opening_id: string;
  job_title?: string;
  department?: string;
  required_skills?: string[];
  duration_minutes: number;
  passing_cutoff: number;
  total_marks: number;
  question_type: string;
  questions_per_skill: number;
  attempts_allowed: number;
  total_questions: number;
  status: string;
  assigned_count?: number;
  completed_count?: number;
  created_at: string;
  updated_at: string;
}

export interface SkillBreakdownItem {
  skill_name: string;
  question_id: number;
  question_text: string;
  selected_option: string | null;
  correct_option: string;
  is_correct: boolean;
  marks_obtained: number;
  max_marks: number;
}

export interface AutomationEdgePayload {
  candidate_id: string;
  candidate_name: string;
  email: string;
  job_id: string;
  job_title: string;
  assessment_id: string;
  total_questions: number;
  correct_answers: number;
  incorrect_answers: number;
  total_marks: number;
  marks_obtained: number;
  cutoff_percentage: number;
  percentage: number;
  result: 'PASS' | 'FAIL';
  assessment_status: string;
  next_stage: string;
  submitted_at: string;
}

export interface AssessmentResult {
  id: number;
  assignment_id: number;
  candidate_id: string;
  candidate_name: string;
  email: string;
  mobile_number?: string;
  recruitment_stage?: string;
  job_opening_id: string;
  job_title: string;
  department?: string;
  assessment_id: string;
  assessment_name: string;
  total_questions: number;
  correct_answers: number;
  incorrect_answers: number;
  total_marks: number;
  marks_obtained: number;
  cutoff_percentage: number;
  percentage: number;
  result: 'PASS' | 'FAIL';
  next_stage: string;
  skill_breakdown: SkillBreakdownItem[];
  submitted_at: string;
  evaluated_at: string;
  started_at?: string;
  token?: string;
}

export interface IntegrationLog {
  id: number;
  direction: 'INBOUND' | 'OUTBOUND';
  endpoint: string;
  method: string;
  candidate_id: string | null;
  candidate_name?: string | null;
  assessment_id: string | null;
  request_payload: Record<string, unknown> | string | null;
  response_payload: Record<string, unknown> | string | null;
  http_status: number | null;
  delivery_status: 'SUCCESS' | 'FAILED' | 'SIMULATED' | 'PENDING';
  error_message: string | null;
  created_at: string;
}

export interface DashboardStats {
  summary: {
    totalCandidates: number;
    totalJobOpenings: number;
    assessmentsCreated: number;
    assessmentsAssigned: number;
    assessmentsCompleted: number;
    assessmentsPending: number;
    candidatesPassed: number;
    candidatesFailed: number;
    averageScore: number;
    cutoffPercentage: number;
  };
  recentAssessments: Array<{
    assignment_id: number;
    token: string;
    assessment_status: string;
    assigned_at: string;
    started_at: string | null;
    submitted_at: string | null;
    invitation_url: string;
    candidate_id: string;
    candidate_name: string;
    email: string;
    recruitment_stage: string;
    job_opening_id: string;
    job_title: string;
    assessment_id: string;
    assessment_name: string;
    percentage: number | null;
    marks_obtained: number | null;
    total_marks: number | null;
    result: 'PASS' | 'FAIL' | null;
    next_stage: string | null;
  }>;
  jobStats: Array<{
    job_opening_id: string;
    job_title: string;
    assigned_count: number;
    completed_count: number;
    passed_count: number;
    failed_count: number;
  }>;
  recentActivities: Array<{
    id: number;
    direction: 'INBOUND' | 'OUTBOUND';
    endpoint: string;
    candidate_id: string | null;
    candidate_name: string | null;
    assessment_id: string | null;
    delivery_status: string;
    http_status: number | null;
    created_at: string;
  }>;
}

export interface CandidatePortalResponse {
  token: string;
  status: 'Pending' | 'In Progress' | 'Completed' | 'Expired';
  started_at: string | null;
  expires_at: string | null;
  submitted_at: string | null;
  remaining_seconds: number;
  candidate: {
    candidate_id: string;
    candidate_name: string;
    email: string;
  };
  job: {
    job_opening_id: string;
    job_title: string;
    department: string;
  };
  assessment: {
    assessment_id: string;
    assessment_name: string;
    duration_minutes: number;
    passing_cutoff: number;
    total_marks: number;
    total_questions: number;
    question_type: string;
    attempts_allowed: number;
  };
  questions: Question[];
  saved_answers: Record<string, 'A' | 'B' | 'C' | 'D'>;
}
