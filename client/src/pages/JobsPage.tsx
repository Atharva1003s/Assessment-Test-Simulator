import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Edit3, Trash2, MapPin, Clock, Sparkles, X, Briefcase } from 'lucide-react';
import { api } from '../services/api';
import { JobOpening } from '../types';
import { StatusBadge } from '../components/StatusBadge';

function computeMarksDistributionPreview(count: number): number[] {
  if (count <= 0) return [];
  const base = Math.floor(100 / count);
  const rem = 100 % count;
  return Array.from({ length: count }, (_, i) => (i < rem ? base + 1 : base));
}

export const JobsPage: React.FC = () => {
  const navigate = useNavigate();
  const [jobs, setJobs] = useState<JobOpening[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<JobOpening | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [form, setForm] = useState({
    job_opening_id: '',
    job_title: '',
    department: 'Engineering',
    required_skills: '',
    required_experience: '1-3 years',
    job_location: 'Remote',
    job_opening_status: 'Open',
    auto_generate_assessment: true,
  });

  const loadJobs = async () => {
    setLoading(true);
    try {
      const res = await api.get<{ jobs: JobOpening[] }>('/jobs');
      setJobs(res.data.jobs);
    } catch (err) {
      console.error('Failed to load job openings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJobs();
  }, []);

  const openCreateModal = () => {
    setEditingJob(null);
    setForm({
      job_opening_id: '',
      job_title: '',
      department: 'Engineering',
      required_skills: 'Python, SQL, Machine Learning',
      required_experience: '1-3 years',
      job_location: 'Remote',
      job_opening_status: 'Open',
      auto_generate_assessment: true,
    });
    setModalOpen(true);
  };

  const openEditModal = (job: JobOpening) => {
    setEditingJob(job);
    setForm({
      job_opening_id: job.job_opening_id,
      job_title: job.job_title,
      department: job.department,
      required_skills: job.required_skills.join(', '),
      required_experience: job.required_experience,
      job_location: job.job_location,
      job_opening_status: job.job_opening_status,
      auto_generate_assessment: false,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const skillsArr = form.required_skills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      if (editingJob) {
        await api.put(`/jobs/${editingJob.job_opening_id}`, {
          job_title: form.job_title,
          department: form.department,
          required_skills: skillsArr,
          required_experience: form.required_experience,
          job_location: form.job_location,
          job_opening_status: form.job_opening_status,
        });
        setFeedback(`Updated job opening "${form.job_title}".`);
      } else {
        await api.post('/jobs', {
          job_opening_id: form.job_opening_id || undefined,
          job_title: form.job_title,
          department: form.department,
          required_skills: skillsArr,
          required_experience: form.required_experience,
          job_location: form.job_location,
          job_opening_status: form.job_opening_status,
          auto_generate_assessment: form.auto_generate_assessment,
        });
        setFeedback(`Created job opening "${form.job_title}".`);
      }
      setModalOpen(false);
      await loadJobs();
    } catch (err: any) {
      setFeedback(err.response?.data?.error || 'Failed to save job opening.');
    }
  };

  const handleDelete = async (job: JobOpening) => {
    if (!window.confirm(`Delete job opening "${job.job_title}"?`)) return;
    try {
      await api.delete(`/jobs/${job.job_opening_id}`);
      setFeedback(`Deleted job opening "${job.job_title}".`);
      await loadJobs();
    } catch (err: any) {
      setFeedback(err.response?.data?.error || 'Failed to delete job opening.');
    }
  };

  const handleGenerateAssessment = async (job: JobOpening) => {
    try {
      const res = await api.post('/assessments/generate', { job_opening_id: job.job_opening_id });
      setFeedback(res.data.message);
      navigate('/assessments');
    } catch (err: any) {
      setFeedback(err.response?.data?.error || 'Could not generate assessment.');
    }
  };

  const previewSkills = form.required_skills
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const previewMarks = computeMarksDistributionPreview(previewSkills.length);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-950 tracking-tight">Job Opening Management</h1>
          <p className="text-sm text-slate-600 mt-1">
            Configure job openings and required skills. Each required skill automatically generates 1 MCQ (100 marks total).
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-sm font-semibold text-white shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>New Job Opening</span>
        </button>
      </div>

      {feedback && (
        <div className="rounded-lg bg-blue-50 border border-blue-200 px-4 py-3 text-sm text-blue-900 flex items-center justify-between">
          <span>{feedback}</span>
          <button onClick={() => setFeedback(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[1, 2].map((i) => (
            <div key={i} className="h-52 bg-white rounded-xl border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {jobs.map((job) => {
            const dist = computeMarksDistributionPreview(job.required_skills.length);
            return (
              <div key={job.job_opening_id} className="card-surface p-5 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <Briefcase className="w-4 h-4 text-blue-600" />
                        <h3 className="text-lg font-bold text-navy-950">{job.job_title}</h3>
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {job.department} &bull; <span className="font-mono">ID: {job.job_opening_id}</span>
                      </div>
                    </div>
                    <StatusBadge status={job.job_opening_status} />
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 mt-3">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      {job.required_experience}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      {job.job_location}
                    </span>
                  </div>

                  <div className="mt-4">
                    <div className="text-xs font-semibold text-slate-700 mb-2">
                      Required Skills ({job.required_skills.length} Questions &bull; 100 Marks Total)
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {job.required_skills.map((skill, idx) => (
                        <span
                          key={skill}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-navy-50 text-navy-900 text-xs font-medium border border-navy-100"
                        >
                          <span>{skill}</span>
                          <span className="text-[10px] font-bold text-blue-700 bg-white px-1.5 py-0.2 rounded">
                            {dist[idx]}m
                          </span>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs text-slate-500">
                    {job.candidate_count ?? 0} candidates &bull; {job.assessment_count ?? 0} assessments
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => openEditModal(job)}
                      className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                      title="Edit Job Opening"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(job)}
                      className="p-1.5 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50"
                      title="Delete Job Opening"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleGenerateAssessment(job)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Generate Assessment</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create/Edit Job Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-navy-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-navy-950 text-white flex items-center justify-between">
              <h3 className="text-lg font-bold">
                {editingJob ? 'Edit Job Opening' : 'Create Demo Job Opening'}
              </h3>
              <button onClick={() => setModalOpen(false)} className="text-navy-300 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4 text-sm">
              {!editingJob && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Job Opening ID (Optional)
                  </label>
                  <input
                    type="text"
                    value={form.job_opening_id}
                    onChange={(e) => setForm({ ...form, job_opening_id: e.target.value })}
                    placeholder="e.g. 2490640000000401199"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Job Title *</label>
                  <input
                    required
                    type="text"
                    value={form.job_title}
                    onChange={(e) => setForm({ ...form, job_title: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
                  <input
                    type="text"
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Required Skills (comma-separated) *
                </label>
                <input
                  required
                  type="text"
                  value={form.required_skills}
                  onChange={(e) => setForm({ ...form, required_skills: e.target.value })}
                  placeholder="Python, SQL, Machine Learning, Artificial Intelligence"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200"
                />
                {previewSkills.length > 0 && (
                  <div className="mt-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                    <div className="font-semibold text-navy-900 mb-1">
                      Dynamic Assessment Blueprint: {previewSkills.length} Questions = 100 Marks
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {previewSkills.map((sk, i) => (
                        <span key={`${sk}-${i}`} className="px-2 py-0.5 rounded bg-white border border-slate-200">
                          {sk}: <strong>{previewMarks[i]} pts</strong>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Experience</label>
                  <input
                    type="text"
                    value={form.required_experience}
                    onChange={(e) => setForm({ ...form, required_experience: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Location</label>
                  <input
                    type="text"
                    value={form.job_location}
                    onChange={(e) => setForm({ ...form, job_location: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={form.job_opening_status}
                    onChange={(e) => setForm({ ...form, job_opening_status: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
                  >
                    <option value="Open">Open</option>
                    <option value="On Hold">On Hold</option>
                    <option value="Closed">Closed</option>
                  </select>
                </div>
              </div>
              {!editingJob && (
                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.auto_generate_assessment}
                    onChange={(e) => setForm({ ...form, auto_generate_assessment: e.target.checked })}
                    className="rounded border-slate-300 text-blue-600"
                  />
                  <span>Automatically generate skill-based MCQ assessment upon creation</span>
                </label>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-navy-900 hover:bg-navy-800 text-white font-semibold"
                >
                  {editingJob ? 'Save Changes' : 'Create Job Opening'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
