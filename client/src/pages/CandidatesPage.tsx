import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  UserPlus,
  Send,
  Eye,
  Copy,
  Check,
  ExternalLink,
  X,
  FileText,
  Filter,
  Trash2,
} from 'lucide-react';
import { api } from '../services/api';
import { Candidate, JobOpening } from '../types';
import { StatusBadge } from '../components/StatusBadge';

export const CandidatesPage: React.FC = () => {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [jobs, setJobs] = useState<JobOpening[]>([]);
  const [search, setSearch] = useState('');
  const [jobFilter, setJobFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [assigningId, setAssigningId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  // Add Candidate Modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [formState, setFormState] = useState({
    candidate_id: '',
    first_name: '',
    last_name: '',
    email: '',
    mobile_number: '',
    job_opening_id: '',
    candidate_skills: '',
  });
  const [formError, setFormError] = useState('');

  const fetchCandidates = useCallback(async () => {
    setLoading(true);
    try {
      const [candRes, jobsRes] = await Promise.all([
        api.get<{ candidates: Candidate[] }>('/candidates', {
          params: {
            search: search || undefined,
            jobId: jobFilter || undefined,
            status: statusFilter || undefined,
          },
        }),
        api.get<{ jobs: JobOpening[] }>('/jobs'),
      ]);
      setCandidates(candRes.data.candidates);
      setJobs(jobsRes.data.jobs);
      if (!formState.job_opening_id && jobsRes.data.jobs.length > 0) {
        setFormState((prev) => ({ ...prev, job_opening_id: jobsRes.data.jobs[0].job_opening_id }));
      }
    } catch (err) {
      console.error('Failed to fetch candidates:', err);
    } finally {
      setLoading(false);
    }
  }, [search, jobFilter, statusFilter]);

  useEffect(() => {
    fetchCandidates();
  }, [fetchCandidates]);

  const handleAssignAssessment = async (candidate: Candidate) => {
    setAssigningId(candidate.candidate_id);
    setBannerMsg(null);
    try {
      const res = await api.post('/assessments/assign', {
        candidate_id: candidate.candidate_id,
        job_opening_id: candidate.job_opening_id,
      });
      setBannerMsg(`Invitation generated for ${candidate.candidate_name}: ${res.data.invitation_url}`);
      await fetchCandidates();
    } catch (err: any) {
      setBannerMsg(err.response?.data?.error || 'Failed to assign assessment.');
    } finally {
      setAssigningId(null);
    }
  };

  const handleCopyUrl = (url: string, id: string) => {
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleDeleteCandidate = async (candidate: Candidate) => {
    const confirmed = window.confirm(
      `Delete candidate "${candidate.candidate_name}" (ID: ${candidate.candidate_id}) and all their assessment records?`
    );
    if (!confirmed) return;

    setDeletingId(candidate.candidate_id);
    setBannerMsg(null);
    try {
      const res = await api.delete(`/candidates/${encodeURIComponent(candidate.candidate_id)}`);
      if (selectedCandidate?.candidate_id === candidate.candidate_id) {
        setSelectedCandidate(null);
      }
      setBannerMsg(res.data.message || `Deleted candidate ${candidate.candidate_name}.`);
      await fetchCandidates();
    } catch (err: any) {
      setBannerMsg(err.response?.data?.error || 'Failed to delete candidate.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleCreateCandidate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    try {
      const selectedJob = jobs.find((j) => j.job_opening_id === formState.job_opening_id);
      await api.post('/candidates', {
        candidate_id: formState.candidate_id || undefined,
        first_name: formState.first_name,
        last_name: formState.last_name,
        email: formState.email,
        mobile_number: formState.mobile_number,
        job_opening_id: formState.job_opening_id,
        job_title: selectedJob?.job_title || '',
        required_skills: selectedJob?.required_skills || [],
        candidate_skills: formState.candidate_skills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        recruitment_stage: 'Engaged',
      });
      setShowAddModal(false);
      setFormState({
        candidate_id: '',
        first_name: '',
        last_name: '',
        email: '',
        mobile_number: '',
        job_opening_id: jobs[0]?.job_opening_id || '',
        candidate_skills: '',
      });
      await fetchCandidates();
    } catch (err: any) {
      setFormError(err.response?.data?.error || 'Could not create candidate.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-950 tracking-tight">Candidate Management</h1>
          <p className="text-sm text-slate-600 mt-1">
            Engaged candidates synced from Zoho Recruit / AutomationEdge ready for technical assessment.
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-sm font-semibold text-white transition-colors shadow-sm"
        >
          <UserPlus className="w-4 h-4" />
          <span>Add / Sync Candidate</span>
        </button>
      </div>

      {bannerMsg && (
        <div className="rounded-lg bg-blue-50 border border-blue-200 px-4 py-3 text-sm text-blue-900 flex items-center justify-between gap-4">
          <span className="break-all font-medium">{bannerMsg}</span>
          <button onClick={() => setBannerMsg(null)} className="text-blue-600 hover:text-blue-800">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Search & Filters */}
      <div className="card-surface p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="md:col-span-2 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by candidate name, ID, email, or job title..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="relative">
          <Filter className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <select
            value={jobFilter}
            onChange={(e) => setJobFilter(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Job Openings</option>
            {jobs.map((j) => (
              <option key={j.job_opening_id} value={j.job_opening_id}>
                {j.job_title}
              </option>
            ))}
          </select>
        </div>
        <div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Assessment Statuses</option>
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
            <option value="Not Assigned">Not Assigned</option>
          </select>
        </div>
      </div>

      {/* Candidates Table */}
      <div className="card-surface overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <th className="py-3 px-4">Candidate</th>
                <th className="py-3 px-4">Contact</th>
                <th className="py-3 px-4">Matched Job Opening</th>
                <th className="py-3 px-4">Skills</th>
                <th className="py-3 px-4">Stage / Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    Loading candidates...
                  </td>
                </tr>
              ) : candidates.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    No candidates match the current filters.
                  </td>
                </tr>
              ) : (
                candidates.map((c) => (
                  <tr key={c.candidate_id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-navy-950">{c.candidate_name}</div>
                      <div className="text-xs font-mono text-slate-500">ID: {c.candidate_id}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="text-slate-700">{c.email}</div>
                      <div className="text-xs text-slate-500">{c.mobile_number || '—'}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-navy-900">{c.job_title || 'Unassigned'}</div>
                      <div className="text-xs font-mono text-slate-400">{c.job_opening_id || '—'}</div>
                    </td>
                    <td className="py-3.5 px-4 max-w-xs">
                      <div className="flex flex-wrap gap-1">
                        {c.candidate_skills.slice(0, 4).map((skill) => (
                          <span
                            key={skill}
                            className="px-2 py-0.5 rounded bg-navy-50 text-navy-800 text-[11px] font-medium"
                          >
                            {skill}
                          </span>
                        ))}
                        {c.candidate_skills.length > 4 && (
                          <span className="px-1.5 py-0.5 text-[11px] text-slate-500">
                            +{c.candidate_skills.length - 4}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 space-y-1">
                      <div className="flex flex-wrap gap-1.5">
                        <StatusBadge status={c.recruitment_stage} />
                        <StatusBadge status={c.assessment_status || 'Not Assigned'} />
                      </div>
                      {c.result && (
                        <div className="flex items-center gap-1.5 pt-0.5">
                          <StatusBadge status={c.result} />
                          <span className="text-xs font-bold text-slate-700">{c.percentage}%</span>
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => setSelectedCandidate(c)}
                          title="View Details"
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {c.invitation_url ? (
                          <button
                            onClick={() => handleCopyUrl(c.invitation_url!, c.candidate_id)}
                            title="Copy Assessment Invitation Link"
                            className="p-1.5 rounded-lg border border-slate-200 text-blue-600 hover:bg-blue-50"
                          >
                            {copiedId === c.candidate_id ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                          </button>
                        ) : (
                          <button
                            onClick={() => handleAssignAssessment(c)}
                            disabled={assigningId === c.candidate_id}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-50"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>{assigningId === c.candidate_id ? 'Assigning...' : 'Assign'}</span>
                          </button>
                        )}
                        {c.result ? (
                          <Link
                            to={`/results/${c.candidate_id}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>Result</span>
                          </Link>
                        ) : c.assessment_token ? (
                          <Link
                            to={`/assessment/${c.assessment_token}`}
                            target="_blank"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold"
                          >
                            <span>Exam</span>
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        ) : null}
                        <button
                          onClick={() => handleDeleteCandidate(c)}
                          disabled={deletingId === c.candidate_id}
                          title="Delete Candidate"
                          aria-label={`Delete ${c.candidate_name}`}
                          className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Candidate Detail Modal */}
      {selectedCandidate && (
        <div className="fixed inset-0 z-50 bg-navy-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full shadow-xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-navy-950 text-white flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold">{selectedCandidate.candidate_name}</h3>
                <p className="text-xs text-navy-200 font-mono">Candidate ID: {selectedCandidate.candidate_id}</p>
              </div>
              <button onClick={() => setSelectedCandidate(null)} className="text-navy-300 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-xs text-slate-500">First Name</div>
                  <div className="font-semibold text-slate-900">{selectedCandidate.first_name}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Last Name</div>
                  <div className="font-semibold text-slate-900">{selectedCandidate.last_name}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Email</div>
                  <div className="font-semibold text-slate-900">{selectedCandidate.email}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Mobile Number</div>
                  <div className="font-semibold text-slate-900">{selectedCandidate.mobile_number || '—'}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Job Title</div>
                  <div className="font-semibold text-slate-900">{selectedCandidate.job_title}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Job Opening ID</div>
                  <div className="font-mono text-xs font-semibold text-slate-800">{selectedCandidate.job_opening_id}</div>
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-500 mb-1.5">Required Skills</div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedCandidate.required_skills.map((s) => (
                    <span key={s} className="px-2.5 py-1 rounded-md bg-blue-50 text-blue-800 text-xs font-medium">
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-500 mb-1.5">Candidate Skills</div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedCandidate.candidate_skills.map((s) => (
                    <span key={s} className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-800 text-xs font-medium">
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              {selectedCandidate.invitation_url ? (
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                  <div className="text-xs font-semibold text-slate-700 mb-1">Unique Assessment Invitation Link</div>
                  <div className="flex items-center justify-between gap-2">
                    <code className="text-xs text-blue-700 break-all">{selectedCandidate.invitation_url}</code>
                    <button
                      onClick={() => handleCopyUrl(selectedCandidate.invitation_url!, 'modal')}
                      className="shrink-0 px-2.5 py-1 rounded bg-navy-900 text-white text-xs font-semibold"
                    >
                      {copiedId === 'modal' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={async () => {
                    await handleAssignAssessment(selectedCandidate);
                    setSelectedCandidate(null);
                  }}
                  className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm"
                >
                  Assign Assessment &amp; Generate Link
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add Candidate Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-navy-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-navy-950 text-white flex items-center justify-between">
              <h3 className="text-lg font-bold">Add / Sync Candidate</h3>
              <button onClick={() => setShowAddModal(false)} className="text-navy-300 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateCandidate} className="p-6 space-y-4 text-sm">
              {formError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                  {formError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Candidate ID (Optional — Zoho Recruit ID)
                </label>
                <input
                  type="text"
                  value={formState.candidate_id}
                  onChange={(e) => setFormState({ ...formState, candidate_id: e.target.value })}
                  placeholder="e.g. 249064000000417099"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">First Name *</label>
                  <input
                    required
                    type="text"
                    value={formState.first_name}
                    onChange={(e) => setFormState({ ...formState, first_name: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Last Name *</label>
                  <input
                    required
                    type="text"
                    value={formState.last_name}
                    onChange={(e) => setFormState({ ...formState, last_name: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email *</label>
                  <input
                    required
                    type="email"
                    value={formState.email}
                    onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Number</label>
                  <input
                    type="text"
                    value={formState.mobile_number}
                    onChange={(e) => setFormState({ ...formState, mobile_number: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Job Opening *</label>
                <select
                  value={formState.job_opening_id}
                  onChange={(e) => setFormState({ ...formState, job_opening_id: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
                >
                  {jobs.map((j) => (
                    <option key={j.job_opening_id} value={j.job_opening_id}>
                      {j.job_title} ({j.job_opening_id})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Candidate Skills (comma-separated)
                </label>
                <input
                  type="text"
                  value={formState.candidate_skills}
                  onChange={(e) => setFormState({ ...formState, candidate_skills: e.target.value })}
                  placeholder="Python, SQL, Machine Learning"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-navy-900 hover:bg-navy-800 text-white font-semibold"
                >
                  Save Candidate (Engaged)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
