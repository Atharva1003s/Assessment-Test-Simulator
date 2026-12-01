import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Clock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Send,
  ShieldCheck,
  AlertTriangle,
  Cpu,
  FileCheck2,
  BookmarkCheck,
} from 'lucide-react';
import { portalApi } from '../services/api';
import { CandidatePortalResponse } from '../types';

function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const UniversalAssessmentEntry: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryEmail = searchParams.get('email') || '';
  const queryName = searchParams.get('name') || searchParams.get('candidate_name') || '';
  const queryCandidateId = searchParams.get('candidate_id') || searchParams.get('id') || '';

  const [candidateId, setCandidateId] = useState(queryCandidateId);
  const [name, setName] = useState(queryName);
  const [email, setEmail] = useState(queryEmail);
  const [submitting, setSubmitting] = useState(Boolean(queryCandidateId && queryEmail));
  const [error, setError] = useState('');

  const startUniversalSession = useCallback(
    async (payload: { candidate_id: string; name: string; email: string }) => {
      setSubmitting(true);
      setError('');
      try {
        const res = await portalApi.post<{ token: string }>('/assessments/universal-start', payload);
        navigate(`/assessment/${res.data.token}`, { replace: true });
      } catch (err: any) {
        setError(err.response?.data?.error || 'Unable to start assessment. Please check your details and try again.');
        setSubmitting(false);
      }
    },
    [navigate]
  );

  useEffect(() => {
    if (queryCandidateId && queryEmail) {
      startUniversalSession({
        candidate_id: queryCandidateId,
        name: queryName,
        email: queryEmail,
      });
    }
  }, [queryEmail, queryName, queryCandidateId, startUniversalSession]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startUniversalSession({
      candidate_id: candidateId.trim(),
      name: name.trim(),
      email: email.trim(),
    });
  };

  if (submitting && queryCandidateId && queryEmail && !error) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="text-center space-y-2">
          <div className="w-10 h-10 border-4 border-navy-900 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-medium text-slate-600">Preparing your assessment...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-lg p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-navy-950 text-white flex items-center justify-center">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <div className="font-bold text-navy-950 text-base">TalentAssess AI</div>
            <div className="text-xs text-slate-500">Standard Company Screening Test</div>
          </div>
        </div>

        <h1 className="text-xl font-bold text-navy-950">Start Your Assessment</h1>
        <p className="text-sm text-slate-600 mt-1">
          Enter the Candidate ID from your email along with your name and email address to begin the 10-question assessment (15 minutes, 100 marks).
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Candidate ID
            </label>
            <input
              type="text"
              required
              value={candidateId}
              onChange={(e) => setCandidateId(e.target.value)}
              placeholder="Enter Candidate ID from your email"
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Alex Taylor"
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. candidate@example.com"
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          {error && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold text-sm shadow-sm transition-colors"
          >
            {submitting ? 'Loading Assessment...' : 'Continue to Assessment'}
          </button>
        </form>
      </div>
    </div>
  );
};

export const CandidatePortalPage: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<CandidatePortalResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [phase, setPhase] = useState<'instructions' | 'exam' | 'submitted'>('instructions');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, 'A' | 'B' | 'C' | 'D'>>({});
  const [remainingSeconds, setRemainingSeconds] = useState<number>(15 * 60);
  const [savingStatus, setSavingStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [submitting, setSubmitting] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmation, setConfirmation] = useState<{
    candidate_id: string;
    candidate_name: string;
    job_title: string;
    assessment_id: string;
    total_questions: number;
    submitted_at: string;
  } | null>(null);

  const answersRef = useRef(answers);
  answersRef.current = answers;
  const submittedGuardRef = useRef(false);

  const loadAssessment = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const res = await portalApi.get<CandidatePortalResponse>(`/assessments/${token}`);
      const payload = res.data;
      setData(payload);

      const initialAnswers: Record<number, 'A' | 'B' | 'C' | 'D'> = {};
      for (const [qId, opt] of Object.entries(payload.saved_answers || {})) {
        initialAnswers[Number(qId)] = opt;
      }
      setAnswers(initialAnswers);
      setRemainingSeconds(payload.remaining_seconds);

      if (payload.status === 'Completed') {
        submittedGuardRef.current = true;
        setPhase('submitted');
        setConfirmation({
          candidate_id: payload.candidate.candidate_id,
          candidate_name: payload.candidate.candidate_name,
          job_title: payload.job.job_title,
          assessment_id: payload.assessment.assessment_id,
          total_questions: payload.assessment.total_questions,
          submitted_at: payload.submitted_at || new Date().toISOString(),
        });
      } else if (payload.status === 'In Progress') {
        setPhase('exam');
      } else {
        setPhase('instructions');
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Assessment invitation link is invalid or unavailable.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadAssessment();
  }, [loadAssessment]);

  const performSubmit = useCallback(async () => {
    if (!token || submittedGuardRef.current) return;
    submittedGuardRef.current = true;
    setSubmitting(true);
    setShowConfirmModal(false);

    try {
      const res = await portalApi.post(`/assessments/${token}/submit`, {
        answers: answersRef.current,
      });
      setConfirmation(res.data.confirmation);
      setPhase('submitted');
    } catch (err: any) {
      if (err.response?.status === 409) {
        await loadAssessment();
      } else {
        submittedGuardRef.current = false;
        setError(err.response?.data?.error || 'Failed to submit assessment. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  }, [token, loadAssessment]);

  // Live countdown timer during Exam phase
  useEffect(() => {
    if (phase !== 'exam') return;

    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          performSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [phase, performSubmit]);

  const handleStartAssessment = async () => {
    if (!token) return;
    try {
      const res = await portalApi.post(`/assessments/${token}/start`);
      setRemainingSeconds(res.data.remaining_seconds);
      setPhase('exam');
    } catch (err: any) {
      if (err.response?.status === 409) {
        await loadAssessment();
      } else {
        setError(err.response?.data?.error || 'Unable to start assessment.');
      }
    }
  };

  const handleSelectOption = async (questionId: number, option: 'A' | 'B' | 'C' | 'D') => {
    if (!token || phase !== 'exam') return;
    setAnswers((prev) => ({ ...prev, [questionId]: option }));
    setSavingStatus('saving');
    try {
      await portalApi.post(`/assessments/${token}/answer`, {
        question_id: questionId,
        selected_option: option,
      });
      setSavingStatus('saved');
    } catch (err: any) {
      if (err.response?.status === 409) {
        await loadAssessment();
      }
      setSavingStatus('idle');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="card-surface p-8 max-w-md w-full text-center space-y-3">
          <Cpu className="w-8 h-8 text-blue-600 mx-auto animate-pulse" />
          <div className="text-sm font-semibold text-navy-950">Loading Candidate Assessment Portal...</div>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="card-surface p-8 max-w-md w-full text-center space-y-3">
          <AlertTriangle className="w-10 h-10 text-rose-500 mx-auto" />
          <h1 className="text-lg font-bold text-navy-950">Assessment Unavailable</h1>
          <p className="text-sm text-slate-600">{error || 'This assessment link could not be loaded.'}</p>
        </div>
      </div>
    );
  }

  // PAGE 3: Submission Confirmation
  if (phase === 'submitted') {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <header className="h-16 bg-navy-950 text-white px-6 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Cpu className="w-5 h-5 text-blue-400" />
            <span className="font-bold tracking-tight">TalentAssess AI</span>
          </div>
          <span className="text-xs text-navy-200">Candidate Examination Portal</span>
        </header>

        <main className="flex-1 flex items-center justify-center p-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-lg max-w-xl w-full p-8 text-center space-y-6">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-9 h-9" />
            </div>

            <div className="space-y-2">
              <h1 className="text-2xl font-bold text-navy-950">Assessment Submitted Successfully</h1>
              <p className="text-sm text-slate-600">
                Thank you, <strong>{confirmation?.candidate_name || data.candidate.candidate_name}</strong>. Your responses have been securely recorded for automated evaluation.
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-left text-sm space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Candidate ID</span>
                <span className="font-mono font-semibold text-navy-950">
                  {confirmation?.candidate_id || data.candidate.candidate_id}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Job Title</span>
                <span className="font-semibold text-navy-950">{confirmation?.job_title || data.job.job_title}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Assessment ID</span>
                <span className="font-mono font-semibold text-navy-950">
                  {confirmation?.assessment_id || data.assessment.assessment_id}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Submitted At</span>
                <span className="font-medium text-slate-800">{confirmation?.submitted_at || 'Recorded'}</span>
              </div>
            </div>

            <div className="rounded-lg bg-blue-50 border border-blue-200 p-3.5 text-xs text-blue-900">
              Our recruitment team will review your evaluation outcome and notify you regarding the next stage. Correct answers are withheld for exam integrity.
            </div>
          </div>
        </main>
      </div>
    );
  }

  // PAGE 1: Assessment Instructions
  if (phase === 'instructions') {
    const instructions = [
      'Read every question carefully.',
      'Select one answer for each question.',
      'You can navigate between questions.',
      'You can change answers before submission.',
      'The assessment will automatically submit when time expires.',
      'Only one submission is permitted.',
    ];

    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <header className="h-16 bg-navy-950 text-white px-6 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Cpu className="w-5 h-5 text-blue-400" />
            <span className="font-bold tracking-tight">TalentAssess AI</span>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs text-blue-200">
            <ShieldCheck className="w-4 h-4" /> Secure Candidate Session
          </span>
        </header>

        <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-lg max-w-3xl w-full overflow-hidden">
            <div className="bg-gradient-to-r from-navy-950 to-navy-800 text-white p-6 sm:p-8">
              <div className="text-xs uppercase tracking-wider font-semibold text-blue-300 mb-1">
                Assessment Instructions
              </div>
              <h1 className="text-2xl font-bold">{data.assessment.assessment_name}</h1>
              <p className="text-sm text-navy-200 mt-1">Position: {data.job.job_title}</p>
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              {/* Candidate & Assessment Details Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-500">Candidate Name</div>
                  <div className="text-sm font-bold text-navy-950 mt-0.5">{data.candidate.candidate_name}</div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-500">Candidate ID</div>
                  <div className="text-xs font-mono font-bold text-navy-950 mt-1 break-all">
                    {data.candidate.candidate_id}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-500">Job Title</div>
                  <div className="text-sm font-bold text-navy-950 mt-0.5">{data.job.job_title}</div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-500">Total Questions</div>
                  <div className="text-sm font-bold text-navy-950 mt-0.5">{data.assessment.total_questions} MCQs</div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-500">Total Marks</div>
                  <div className="text-sm font-bold text-navy-950 mt-0.5">{data.assessment.total_marks} Marks</div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-500">Duration</div>
                  <div className="text-sm font-bold text-navy-950 mt-0.5">
                    {data.assessment.duration_minutes} Minutes
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-500">Passing Cutoff</div>
                  <div className="text-sm font-bold text-emerald-700 mt-0.5">
                    {data.assessment.passing_cutoff}%
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-500">Attempts Allowed</div>
                  <div className="text-sm font-bold text-navy-950 mt-0.5">1 Attempt</div>
                </div>
              </div>

              {/* Instructions List */}
              <div className="rounded-xl bg-navy-50/60 border border-navy-100 p-5">
                <h2 className="text-sm font-bold text-navy-950 mb-3 flex items-center gap-2">
                  <FileCheck2 className="w-4 h-4 text-blue-600" />
                  Examination Rules &amp; Guidelines
                </h2>
                <ul className="space-y-2 text-sm text-slate-700">
                  {instructions.map((rule, i) => (
                    <li key={rule} className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-navy-900 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {i + 1}
                      </span>
                      <span>{rule}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex items-center justify-end pt-2">
                <button
                  onClick={handleStartAssessment}
                  className="w-full sm:w-auto px-8 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-md shadow-blue-600/20 transition-colors"
                >
                  Start Assessment
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // PAGE 2: Examination Interface
  const currentQuestion = data.questions[currentIdx];
  const answeredCount = Object.keys(answers).length;
  const isLowTime = remainingSeconds <= 60;
  const isWarnTime = remainingSeconds <= 180 && remainingSeconds > 60;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Exam Bar */}
      <header className="sticky top-0 z-20 bg-navy-950 text-white px-4 sm:px-6 h-16 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center shrink-0">
            <Cpu className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold truncate">{data.assessment.assessment_name}</div>
            <div className="text-[11px] text-navy-300 truncate">
              {data.candidate.candidate_name} &bull; {data.candidate.candidate_id}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {savingStatus === 'saved' && (
            <span className="hidden sm:inline-flex items-center gap-1 text-xs text-emerald-300">
              <BookmarkCheck className="w-3.5 h-3.5" /> Auto-saved
            </span>
          )}
          <div
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg font-mono text-sm font-bold border ${
              isLowTime
                ? 'bg-rose-600 text-white border-rose-400 animate-pulse'
                : isWarnTime
                  ? 'bg-amber-500 text-navy-950 border-amber-300'
                  : 'bg-navy-900 text-white border-navy-700'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>{formatCountdown(remainingSeconds)}</span>
          </div>
        </div>
      </header>

      {/* Exam Body */}
      <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        {/* Question Area */}
        <div className="lg:col-span-3 card-surface p-6 sm:p-8 space-y-6">
          {currentQuestion && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <span className="text-sm font-bold text-navy-950">
                    Question {currentIdx + 1} of {data.questions.length}
                  </span>
                  <span className="px-2.5 py-1 rounded-md bg-blue-50 text-blue-800 text-xs font-semibold border border-blue-100">
                    Skill: {currentQuestion.skill_name}
                  </span>
                </div>
                <span className="text-xs font-semibold text-slate-500">{currentQuestion.marks} Marks</span>
              </div>

              <h2 className="text-lg font-semibold text-navy-950 leading-relaxed">
                {currentQuestion.question_text}
              </h2>

              <div className="space-y-3">
                {(['A', 'B', 'C', 'D'] as const).map((letter) => {
                  const optKey = `option_${letter.toLowerCase()}` as keyof typeof currentQuestion;
                  const optText = String(currentQuestion[optKey] || '');
                  const isSelected = answers[currentQuestion.id] === letter;

                  return (
                    <button
                      key={letter}
                      type="button"
                      onClick={() => handleSelectOption(currentQuestion.id, letter)}
                      className={`w-full text-left p-4 rounded-xl border-2 transition-all flex items-center gap-3.5 ${
                        isSelected
                          ? 'border-blue-600 bg-blue-50/70 shadow-sm'
                          : 'border-slate-200 bg-white hover:border-navy-300 hover:bg-slate-50/60'
                      }`}
                    >
                      <span
                        className={`w-8 h-8 rounded-full text-sm font-bold flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-100 text-navy-900'
                        }`}
                      >
                        {letter}
                      </span>
                      <span className="text-sm font-medium text-slate-800">{optText}</span>
                    </button>
                  );
                })}
              </div>

              {/* Navigation Footer */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  disabled={currentIdx === 0}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" /> Previous
                </button>

                <div className="flex items-center gap-2.5">
                  {currentIdx < data.questions.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => setCurrentIdx((i) => Math.min(data.questions.length - 1, i + 1))}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-sm font-semibold"
                    >
                      Next <ChevronRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowConfirmModal(true)}
                      disabled={submitting}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm"
                    >
                      <Send className="w-4 h-4" /> Submit Assessment
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Question Navigation Panel */}
        <aside className="card-surface p-5 space-y-5">
          <div>
            <h3 className="text-sm font-bold text-navy-950">Question Navigator</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Answered {answeredCount} of {data.questions.length} questions
            </p>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {data.questions.map((q, idx) => {
              const isAnswered = Boolean(answers[q.id]);
              const isCurrent = idx === currentIdx;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIdx(idx)}
                  className={`h-10 rounded-lg text-xs font-bold transition-all border ${
                    isCurrent ? 'ring-2 ring-blue-500 ring-offset-1' : ''
                  } ${
                    isAnswered
                      ? 'bg-navy-900 text-white border-navy-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div className="space-y-1.5 text-xs text-slate-600 pt-2 border-t border-slate-100">
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded bg-navy-900 inline-block" />
              <span>Answered</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded border border-slate-300 bg-white inline-block" />
              <span>Unanswered</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowConfirmModal(true)}
            disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm"
          >
            Submit Assessment
          </button>
        </aside>
      </main>

      {/* Submission Confirmation Dialog */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 bg-navy-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <h3 className="text-lg font-bold text-navy-950">Confirm Assessment Submission</h3>
            <p className="text-sm text-slate-600">
              You have answered <strong>{answeredCount}</strong> out of <strong>{data.questions.length}</strong> questions.
              {answeredCount < data.questions.length && (
                <span className="block mt-1 text-amber-700 font-medium">
                  Unanswered questions will receive zero marks.
                </span>
              )}
            </p>
            <p className="text-xs text-slate-500">Only one submission is permitted. Once submitted, answers cannot be changed.</p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700"
              >
                Continue Test
              </button>
              <button
                type="button"
                onClick={performSubmit}
                disabled={submitting}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold"
              >
                {submitting ? 'Submitting...' : 'Confirm & Submit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
