import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  Eye,
  Edit3,
  Trash2,
  Send,
  X,
  CheckCircle2,
  Clock,
  Target,
  ShieldCheck,
  Copy,
  Check,
} from 'lucide-react';
import { api } from '../services/api';
import { Assessment, Candidate, JobOpening, Question } from '../types';
import { StatusBadge } from '../components/StatusBadge';

export const AssessmentsPage: React.FC = () => {
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [jobs, setJobs] = useState<JobOpening[]>([]);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedJobId, setSelectedJobId] = useState('');
  const [generating, setGenerating] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  // Preview / Edit modal state
  const [activeAssessment, setActiveAssessment] = useState<Assessment | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [modalTab, setModalTab] = useState<'edit' | 'preview'>('edit');
  const [savingQuestions, setSavingQuestions] = useState(false);
  const [saveError, setSaveError] = useState('');

  // Assign modal state
  const [assignModalAssessment, setAssignModalAssessment] = useState<Assessment | null>(null);
  const [assignCandidateId, setAssignCandidateId] = useState('');
  const [assignedLink, setAssignedLink] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [assessRes, jobsRes, candRes] = await Promise.all([
        api.get<{ assessments: Assessment[] }>('/assessments'),
        api.get<{ jobs: JobOpening[] }>('/jobs'),
        api.get<{ candidates: Candidate[] }>('/candidates'),
      ]);
      setAssessments(assessRes.data.assessments);
      setJobs(jobsRes.data.jobs);
      setCandidates(candRes.data.candidates);
      if (!selectedJobId && jobsRes.data.jobs.length > 0) {
        setSelectedJobId(jobsRes.data.jobs[0].job_opening_id);
      }
      if (!assignCandidateId && candRes.data.candidates.length > 0) {
        setAssignCandidateId(candRes.data.candidates[0].candidate_id);
      }
    } catch (err) {
      console.error('Failed to load assessments:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleGenerate = async () => {
    if (!selectedJobId) return;
    setGenerating(true);
    setMessage(null);
    try {
      const res = await api.post('/assessments/generate', { job_opening_id: selectedJobId });
      setMessage(res.data.message);
      await loadData();
    } catch (err: any) {
      setMessage(err.response?.data?.error || 'Failed to generate assessment.');
    } finally {
      setGenerating(false);
    }
  };

  const openManageModal = async (assessment: Assessment, tab: 'edit' | 'preview') => {
    setSaveError('');
    setModalTab(tab);
    try {
      const res = await api.get<{ assessment: Assessment; questions: Question[] }>(
        `/assessments/manage/${assessment.assessment_id}`
      );
      setActiveAssessment(res.data.assessment);
      setQuestions(res.data.questions);
    } catch (err) {
      console.error('Failed to load assessment questions:', err);
    }
  };

  const handleQuestionChange = (index: number, field: keyof Question, value: string | number) => {
    setQuestions((prev) =>
      prev.map((q, idx) => (idx === index ? { ...q, [field]: value } : q))
    );
  };

  const totalMarksSum = questions.reduce((sum, q) => sum + Number(q.marks || 0), 0);

  const handleSaveQuestions = async () => {
    if (!activeAssessment) return;
    setSaveError('');
    if (totalMarksSum !== 100) {
      setSaveError(`Total marks across all questions must equal 100 (currently ${totalMarksSum}).`);
      return;
    }
    setSavingQuestions(true);
    try {
      await api.put(`/assessments/manage/${activeAssessment.assessment_id}`, {
        assessment_name: activeAssessment.assessment_name,
        questions,
      });
      setMessage(`Saved edits to ${activeAssessment.assessment_id}.`);
      setActiveAssessment(null);
      await loadData();
    } catch (err: any) {
      setSaveError(err.response?.data?.error || 'Failed to update assessment.');
    } finally {
      setSavingQuestions(false);
    }
  };

  const handleDeleteAssessment = async (assessmentId: string) => {
    if (!window.confirm(`Delete assessment ${assessmentId}?`)) return;
    try {
      await api.delete(`/assessments/manage/${assessmentId}`);
      setMessage(`Deleted assessment ${assessmentId}.`);
      await loadData();
    } catch (err: any) {
      setMessage(err.response?.data?.error || 'Failed to delete assessment.');
    }
  };

  const handleAssignSubmit = async () => {
    if (!assignModalAssessment || !assignCandidateId) return;
    try {
      const res = await api.post('/assessments/assign', {
        candidate_id: assignCandidateId,
        assessment_id: assignModalAssessment.assessment_id,
        force_new: true,
      });
      setAssignedLink(res.data.invitation_url);
      await loadData();
    } catch (err: any) {
      setMessage(err.response?.data?.error || 'Failed to assign assessment.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-950 tracking-tight">Skill-Based Assessment Generator</h1>
          <p className="text-sm text-slate-600 mt-1">
            Generates exactly 1 beginner-friendly MCQ per required skill with 100 marks evenly distributed.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 bg-white p-2 rounded-xl border border-slate-200 shadow-sm">
          <select
            value={selectedJobId}
            onChange={(e) => setSelectedJobId(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white min-w-[220px]"
          >
            {jobs.map((j) => (
              <option key={j.job_opening_id} value={j.job_opening_id}>
                {j.job_title} ({j.required_skills.length} skills)
              </option>
            ))}
          </select>
          <button
            onClick={handleGenerate}
            disabled={generating || !selectedJobId}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            <span>{generating ? 'Generating...' : 'Generate Assessment'}</span>
          </button>
        </div>
      </div>

      {/* Default Configuration Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Duration', val: '15 Minutes', icon: Clock },
          { label: 'Passing Cutoff', val: '75% (Fixed)', icon: Target },
          { label: 'Total Marks', val: '100 Marks', icon: CheckCircle2 },
          { label: 'Question Type', val: 'MCQ Only', icon: ShieldCheck },
          { label: 'Per Skill', val: '1 Question', icon: Sparkles },
          { label: 'Attempts Allowed', val: '1 Attempt', icon: ShieldCheck },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="card-surface px-3.5 py-3 flex items-center gap-2.5">
              <Icon className="w-4 h-4 text-blue-600 shrink-0" />
              <div>
                <div className="text-[11px] text-slate-500">{item.label}</div>
                <div className="text-xs font-bold text-navy-950">{item.val}</div>
              </div>
            </div>
          );
        })}
      </div>

      {message && (
        <div className="rounded-lg bg-blue-50 border border-blue-200 px-4 py-3 text-sm text-blue-900 flex items-center justify-between">
          <span>{message}</span>
          <button onClick={() => setMessage(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Assessments List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {loading ? (
          <div className="h-44 bg-white rounded-xl border border-slate-200 animate-pulse" />
        ) : (
          assessments.map((a) => (
            <div key={a.assessment_id} className="card-surface p-5 flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                      {a.assessment_id}
                    </span>
                    <h3 className="text-base font-bold text-navy-950 mt-2">{a.assessment_name}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Job: {a.job_title} &bull; {a.total_questions} Questions &bull; {a.total_marks} Marks
                    </p>
                  </div>
                  <StatusBadge status={a.status} />
                </div>

                <div className="flex flex-wrap gap-1.5 mt-3">
                  {(a.required_skills || []).map((skill) => (
                    <span
                      key={skill}
                      className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-xs font-medium"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs text-slate-500">
                  {a.assigned_count ?? 0} assigned &bull; {a.completed_count ?? 0} completed
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => openManageModal(a, 'preview')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Eye className="w-3.5 h-3.5" /> Preview
                  </button>
                  <button
                    onClick={() => openManageModal(a, 'edit')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-navy-800 hover:bg-navy-50"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button
                    onClick={() => {
                      setAssignModalAssessment(a);
                      setAssignedLink(null);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-xs font-semibold text-white"
                  >
                    <Send className="w-3.5 h-3.5" /> Assign
                  </button>
                  <button
                    onClick={() => handleDeleteAssessment(a.assessment_id)}
                    className="p-1.5 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50"
                    title="Delete Assessment"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Preview & Edit Modal */}
      {activeAssessment && (
        <div className="fixed inset-0 z-50 bg-navy-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-navy-950 text-white flex items-center justify-between shrink-0">
              <div>
                <h3 className="text-lg font-bold">{activeAssessment.assessment_name}</h3>
                <p className="text-xs text-navy-200">
                  {activeAssessment.assessment_id} &bull; {questions.length} Questions &bull; Total Marks:{' '}
                  <span className={totalMarksSum === 100 ? 'text-emerald-300 font-bold' : 'text-rose-300 font-bold'}>
                    {totalMarksSum}/100
                  </span>
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="bg-navy-900 p-1 rounded-lg flex text-xs font-semibold">
                  <button
                    onClick={() => setModalTab('edit')}
                    className={`px-3 py-1 rounded-md ${modalTab === 'edit' ? 'bg-blue-600 text-white' : 'text-navy-200'}`}
                  >
                    Edit Questions
                  </button>
                  <button
                    onClick={() => setModalTab('preview')}
                    className={`px-3 py-1 rounded-md ${modalTab === 'preview' ? 'bg-blue-600 text-white' : 'text-navy-200'}`}
                  >
                    Candidate Preview
                  </button>
                </div>
                <button onClick={() => setActiveAssessment(null)} className="text-navy-300 hover:text-white ml-2">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 flex-1">
              {/* Distribution Table */}
              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                    <tr>
                      <th className="py-2 px-4">Skill / Topic</th>
                      <th className="py-2 px-4">Questions</th>
                      <th className="py-2 px-4 text-right">Marks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {questions.map((q, idx) => (
                      <tr key={q.id || idx}>
                        <td className="py-2 px-4 font-medium text-navy-900">{q.skill_name}</td>
                        <td className="py-2 px-4 text-slate-600">1</td>
                        <td className="py-2 px-4 text-right font-semibold">{q.marks}</td>
                      </tr>
                    ))}
                    <tr className="bg-navy-50/70 font-bold text-navy-950">
                      <td className="py-2 px-4">Total</td>
                      <td className="py-2 px-4">{questions.length}</td>
                      <td className="py-2 px-4 text-right">{totalMarksSum}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {saveError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                  {saveError}
                </div>
              )}

              {modalTab === 'edit' ? (
                <div className="space-y-4">
                  {questions.map((q, idx) => (
                    <div key={q.id || idx} className="p-4 rounded-xl border border-slate-200 bg-slate-50/40 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="px-2.5 py-1 rounded-md bg-navy-900 text-white text-xs font-semibold">
                          Q{idx + 1} &bull; {q.skill_name}
                        </span>
                        <div className="flex items-center gap-3 text-xs">
                          <label className="flex items-center gap-1.5 font-semibold text-slate-700">
                            Marks:
                            <input
                              type="number"
                              min={1}
                              max={100}
                              value={q.marks}
                              onChange={(e) => handleQuestionChange(idx, 'marks', Number(e.target.value))}
                              className="w-16 px-2 py-1 rounded border border-slate-300 bg-white"
                            />
                          </label>
                          <label className="flex items-center gap-1.5 font-semibold text-slate-700">
                            Correct Answer:
                            <select
                              value={q.correct_option}
                              onChange={(e) => handleQuestionChange(idx, 'correct_option', e.target.value)}
                              className="px-2 py-1 rounded border border-slate-300 bg-white font-bold text-emerald-700"
                            >
                              <option value="A">A</option>
                              <option value="B">B</option>
                              <option value="C">C</option>
                              <option value="D">D</option>
                            </select>
                          </label>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">Question Text</label>
                        <textarea
                          rows={2}
                          value={q.question_text}
                          onChange={(e) => handleQuestionChange(idx, 'question_text', e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {(['A', 'B', 'C', 'D'] as const).map((letter) => {
                          const field = `option_${letter.toLowerCase()}` as keyof Question;
                          return (
                            <div key={letter}>
                              <label className="block text-[11px] font-semibold text-slate-500 mb-0.5">
                                Option {letter} {q.correct_option === letter && <span className="text-emerald-600">(Correct)</span>}
                              </label>
                              <input
                                type="text"
                                value={String(q[field] || '')}
                                onChange={(e) => handleQuestionChange(idx, field, e.target.value)}
                                className={`w-full px-3 py-1.5 rounded-lg border text-sm bg-white ${
                                  q.correct_option === letter ? 'border-emerald-400 ring-1 ring-emerald-200' : 'border-slate-200'
                                }`}
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-lg bg-blue-50 border border-blue-200 px-4 py-2.5 text-xs text-blue-900">
                    <strong>Candidate Preview Mode:</strong> Correct answers are hidden below just as in the live candidate exam portal.
                  </div>
                  {questions.map((q, idx) => (
                    <div key={q.id || idx} className="p-5 rounded-xl border border-slate-200 bg-white space-y-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-blue-700">
                          Question {idx + 1} of {questions.length} &bull; {q.skill_name}
                        </span>
                        <span className="font-semibold text-slate-500">{q.marks} Marks</span>
                      </div>
                      <p className="text-sm font-semibold text-navy-950">{q.question_text}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {(['A', 'B', 'C', 'D'] as const).map((letter) => {
                          const field = `option_${letter.toLowerCase()}` as keyof Question;
                          return (
                            <div
                              key={letter}
                              className="px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm text-slate-700 flex items-center gap-2.5"
                            >
                              <span className="w-6 h-6 rounded-full bg-slate-100 text-xs font-bold flex items-center justify-center text-navy-900">
                                {letter}
                              </span>
                              <span>{String(q[field] || '')}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {modalTab === 'edit' && (
              <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2 shrink-0">
                <button
                  onClick={() => setActiveAssessment(null)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700 bg-white"
                >
                  Close
                </button>
                <button
                  onClick={handleSaveQuestions}
                  disabled={savingQuestions}
                  className="px-5 py-2 rounded-lg bg-navy-900 hover:bg-navy-800 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {savingQuestions ? 'Saving...' : 'Save Questions & Answers'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Assign Assessment Modal */}
      {assignModalAssessment && (
        <div className="fixed inset-0 z-50 bg-navy-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-navy-950 text-white flex items-center justify-between">
              <h3 className="text-base font-bold">Assign {assignModalAssessment.assessment_id}</h3>
              <button onClick={() => setAssignModalAssessment(null)} className="text-navy-300 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Select Candidate</label>
                <select
                  value={assignCandidateId}
                  onChange={(e) => setAssignCandidateId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
                >
                  {candidates.map((c) => (
                    <option key={c.candidate_id} value={c.candidate_id}>
                      {c.candidate_name} ({c.candidate_id})
                    </option>
                  ))}
                </select>
              </div>

              {assignedLink ? (
                <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 space-y-2">
                  <div className="text-xs font-bold text-emerald-800">Unique Invitation Link Generated!</div>
                  <code className="block text-xs text-emerald-900 break-all">{assignedLink}</code>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(assignedLink);
                      setCopiedLink(true);
                      setTimeout(() => setCopiedLink(false), 2000);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-emerald-700 text-white text-xs font-semibold"
                  >
                    {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedLink ? 'Copied' : 'Copy Link'}</span>
                  </button>
                </div>
              ) : (
                <button
                  onClick={handleAssignSubmit}
                  className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold"
                >
                  Generate Unique Assessment Link
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
