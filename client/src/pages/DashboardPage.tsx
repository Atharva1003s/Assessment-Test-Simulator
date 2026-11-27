import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Briefcase,
  FileCheck2,
  Send,
  CheckCircle2,
  Award,
  XCircle,
  ExternalLink,
  Copy,
  Check,
  ArrowUpRight,
  Activity,
  Sparkles,
} from 'lucide-react';
import { api } from '../services/api';
import { DashboardStats } from '../types';
import { StatusBadge } from '../components/StatusBadge';

export const DashboardPage: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedDemo, setCopiedDemo] = useState(false);

  const demoLink = `${window.location.origin}/assessment/demo-bob-daminion-ai-ml`;

  useEffect(() => {
    let mounted = true;
    api
      .get<DashboardStats>('/dashboard/stats')
      .then((res) => {
        if (mounted) setStats(res.data);
      })
      .catch((err) => console.error('Failed to load dashboard stats:', err))
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const copyDemoLink = () => {
    navigator.clipboard.writeText(demoLink);
    setCopiedDemo(true);
    setTimeout(() => setCopiedDemo(false), 2000);
  };

  if (loading || !stats) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-28 bg-white rounded-xl border border-slate-200" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-white rounded-xl border border-slate-200" />
          ))}
        </div>
      </div>
    );
  }

  const { summary, recentAssessments, jobStats, recentActivities } = stats;
  const totalEvaluated = summary.candidatesPassed + summary.candidatesFailed;
  const passRate = totalEvaluated > 0 ? Math.round((summary.candidatesPassed / totalEvaluated) * 100) : 0;
  const failRate = totalEvaluated > 0 ? 100 - passRate : 0;

  // SVG Donut math
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const passArc = (passRate / 100) * circumference;

  const kpiCards = [
    { label: 'Total Candidates', value: summary.totalCandidates, icon: Users, color: 'text-blue-600 bg-blue-50' },
    { label: 'Total Job Openings', value: summary.totalJobOpenings, icon: Briefcase, color: 'text-navy-700 bg-navy-50' },
    { label: 'Assessments Created', value: summary.assessmentsCreated, icon: FileCheck2, color: 'text-indigo-600 bg-indigo-50' },
    { label: 'Assessments Assigned', value: summary.assessmentsAssigned, icon: Send, color: 'text-amber-600 bg-amber-50' },
    { label: 'Assessments Completed', value: summary.assessmentsCompleted, icon: CheckCircle2, color: 'text-cyan-600 bg-cyan-50' },
    { label: 'Candidates Passed', value: summary.candidatesPassed, icon: Award, color: 'text-emerald-600 bg-emerald-50' },
    { label: 'Candidates Failed', value: summary.candidatesFailed, icon: XCircle, color: 'text-rose-600 bg-rose-50' },
  ];

  return (
    <div className="space-y-6">
      {/* Header + Demo Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-950 tracking-tight">Recruiter Assessment Dashboard</h1>
          <p className="text-sm text-slate-600 mt-1">
            Real-time overview of Zoho Recruit candidates, skill-based assessments, and AutomationEdge results.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/candidates"
            className="px-4 py-2 rounded-lg bg-white border border-slate-200 text-sm font-semibold text-navy-900 hover:bg-slate-50 transition-colors"
          >
            Manage Candidates
          </Link>
          <Link
            to="/assessments"
            className="px-4 py-2 rounded-lg bg-navy-900 text-sm font-semibold text-white hover:bg-navy-800 transition-colors"
          >
            Generate Assessment
          </Link>
        </div>
      </div>

      {/* Bob DaMinion Quick Demo Card */}
      <div className="rounded-xl bg-gradient-to-r from-navy-950 via-navy-900 to-blue-900 text-white p-5 shadow-md">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-blue-300">
              <Sparkles className="w-3.5 h-3.5" />
              Ready-to-Test Candidate Invitation
            </div>
            <h2 className="text-lg font-bold">
              Bob DaMinion (ID: 249064000000417018) &mdash; AI/ML Engineer
            </h2>
            <p className="text-xs text-navy-200">
              4 Skills (Python, SQL, Machine Learning, Artificial Intelligence) &bull; 100 Marks &bull; 15 Minutes &bull; 75% Cutoff
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={copyDemoLink}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold transition-colors"
            >
              {copiedDemo ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
              <span>{copiedDemo ? 'Copied URL' : 'Copy Demo Link'}</span>
            </button>
            <Link
              to="/assessment/demo-bob-daminion-ai-ml"
              target="_blank"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-500 hover:bg-blue-400 text-xs font-semibold text-white shadow-sm transition-colors"
            >
              <span>Open Candidate Exam Portal</span>
              <ExternalLink className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>

      {/* 7 Required KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="card-surface p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${card.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div>
                <div className="text-2xl font-bold text-navy-950">{card.value}</div>
                <div className="text-xs font-medium text-slate-500 mt-0.5 leading-snug">{card.label}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts + Activity Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Assessment Completion Statistics Chart */}
        <div className="card-surface p-5 lg:col-span-1">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-navy-950">Assessment Completion Statistics</h3>
              <p className="text-xs text-slate-500">Assigned vs Completed by Job Opening</p>
            </div>
          </div>
          <div className="space-y-4 mt-4">
            {jobStats.map((job) => {
              const maxVal = Math.max(job.assigned_count, 1);
              const completedPct = Math.round((job.completed_count / maxVal) * 100);
              return (
                <div key={job.job_opening_id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800 truncate pr-2">{job.job_title}</span>
                    <span className="text-slate-500 shrink-0">
                      {job.completed_count}/{job.assigned_count} completed
                    </span>
                  </div>
                  <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden flex">
                    <div
                      className="h-full bg-navy-800 rounded-full transition-all duration-500"
                      style={{ width: `${completedPct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span className="text-emerald-600 font-medium">{job.passed_count} Passed</span>
                    <span className="text-rose-600 font-medium">{job.failed_count} Failed</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Pass vs Fail Distribution Donut */}
        <div className="card-surface p-5 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-navy-950">Pass vs Fail Distribution</h3>
            <p className="text-xs text-slate-500">Evaluated against fixed 75% cutoff</p>
          </div>
          <div className="flex items-center justify-center my-4">
            <div className="relative w-36 h-36 flex items-center justify-center">
              <svg className="w-36 h-36 -rotate-90" viewBox="0 0 128 128">
                <circle
                  cx="64"
                  cy="64"
                  r={radius}
                  fill="none"
                  stroke="#FEE2E2"
                  strokeWidth="14"
                />
                {totalEvaluated > 0 && (
                  <circle
                    cx="64"
                    cy="64"
                    r={radius}
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="14"
                    strokeDasharray={`${passArc} ${circumference}`}
                    strokeLinecap="round"
                  />
                )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-bold text-navy-950">{passRate}%</span>
                <span className="text-[11px] font-medium text-slate-500">Pass Rate</span>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
            <div className="rounded-lg bg-emerald-50/70 p-2.5 text-center">
              <div className="text-xs font-medium text-emerald-700">PASS (&ge; 75%)</div>
              <div className="text-lg font-bold text-emerald-800">
                {summary.candidatesPassed} <span className="text-xs font-normal">({passRate}%)</span>
              </div>
            </div>
            <div className="rounded-lg bg-rose-50/70 p-2.5 text-center">
              <div className="text-xs font-medium text-rose-700">FAIL (&lt; 75%)</div>
              <div className="text-lg font-bold text-rose-800">
                {summary.candidatesFailed} <span className="text-xs font-normal">({failRate}%)</span>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Assessment Activities */}
        <div className="card-surface p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-navy-950">Recent Assessment Activities</h3>
              <p className="text-xs text-slate-500">Live AutomationEdge &amp; evaluation events</p>
            </div>
            <Activity className="w-4 h-4 text-navy-600" />
          </div>
          <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
            {recentActivities.length === 0 ? (
              <p className="text-xs text-slate-500">No integration events logged yet.</p>
            ) : (
              recentActivities.map((act) => (
                <div key={act.id} className="flex items-start gap-3 text-xs pb-3 border-b border-slate-100 last:border-0 last:pb-0">
                  <span
                    className={`mt-1 w-2 h-2 rounded-full shrink-0 ${
                      act.delivery_status === 'SUCCESS' ? 'bg-emerald-500' : 'bg-amber-500'
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-slate-800 truncate">
                      {act.direction === 'OUTBOUND' ? 'Webhook Sent' : 'Inbound Sync'}:{' '}
                      {act.candidate_name || act.candidate_id || 'System'}
                    </div>
                    <div className="text-slate-500 truncate">
                      {act.endpoint} &bull; HTTP {act.http_status || 'N/A'}
                    </div>
                  </div>
                  <StatusBadge status={act.delivery_status} />
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Assessments Table */}
      <div className="card-surface overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-navy-950">Recent Assessments</h3>
            <p className="text-xs text-slate-500">Latest candidate invitations and evaluation outcomes</p>
          </div>
          <Link to="/results" className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1">
            View All Results <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <th className="py-3 px-5">Candidate</th>
                <th className="py-3 px-4">Job Title</th>
                <th className="py-3 px-4">Assessment Status</th>
                <th className="py-3 px-4">Score</th>
                <th className="py-3 px-4">Result</th>
                <th className="py-3 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {recentAssessments.map((row) => (
                <tr key={row.assignment_id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3.5 px-5">
                    <div className="font-semibold text-navy-950">{row.candidate_name}</div>
                    <div className="text-xs text-slate-500 font-mono">{row.candidate_id}</div>
                  </td>
                  <td className="py-3.5 px-4 text-slate-700 font-medium">{row.job_title}</td>
                  <td className="py-3.5 px-4">
                    <StatusBadge status={row.assessment_status} />
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-slate-800">
                    {row.percentage !== null && row.percentage !== undefined ? `${row.percentage}%` : '—'}
                  </td>
                  <td className="py-3.5 px-4">
                    {row.result ? <StatusBadge status={row.result} /> : <span className="text-xs text-slate-400">Pending</span>}
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    {row.result ? (
                      <Link
                        to={`/results/${row.candidate_id}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800"
                      >
                        View Result <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    ) : (
                      <Link
                        to={`/assessment/${row.token}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-navy-700 hover:text-navy-950"
                      >
                        Open Exam <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
