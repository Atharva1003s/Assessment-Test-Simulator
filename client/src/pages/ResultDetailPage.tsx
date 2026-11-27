import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Send,
  Calendar,
  Award,
  Layers,
  Code2,
} from 'lucide-react';
import { api } from '../services/api';
import { AssessmentResult, AutomationEdgePayload } from '../types';
import { StatusBadge } from '../components/StatusBadge';

export const ResultDetailPage: React.FC = () => {
  const { candidateId } = useParams<{ candidateId: string }>();
  const [result, setResult] = useState<AssessmentResult | null>(null);
  const [aePayload, setAePayload] = useState<AutomationEdgePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dispatchMsg, setDispatchMsg] = useState('');
  const [dispatching, setDispatching] = useState(false);

  useEffect(() => {
    if (!candidateId) return;
    setLoading(true);
    api
      .get<{ result: AssessmentResult; automationedge_payload: AutomationEdgePayload }>(
        `/results/${candidateId}`
      )
      .then((res) => {
        setResult(res.data.result);
        setAePayload(res.data.automationedge_payload);
      })
      .catch((err) => {
        setError(err.response?.data?.error || 'Could not load assessment result.');
      })
      .finally(() => setLoading(false));
  }, [candidateId]);

  const handleResendWebhook = async () => {
    if (!result) return;
    setDispatching(true);
    setDispatchMsg('');
    try {
      const res = await api.post('/webhooks/automationedge', {
        candidate_id: result.candidate_id,
      });
      setDispatchMsg(res.data.message || 'Webhook dispatched.');
    } catch (err: any) {
      setDispatchMsg(err.response?.data?.error || 'Failed to dispatch webhook.');
    } finally {
      setDispatching(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-slate-500">Loading detailed assessment report...</div>;
  }

  if (error || !result) {
    return (
      <div className="card-surface p-8 text-center space-y-3">
        <p className="text-rose-600 font-semibold">{error || 'Result not found.'}</p>
        <Link to="/results" className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600">
          <ArrowLeft className="w-4 h-4" /> Back to Results
        </Link>
      </div>
    );
  }

  const isPass = result.result === 'PASS';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/results"
            className="p-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-navy-950 tracking-tight">Assessment Result Report</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Assessment ID: <span className="font-mono font-semibold">{result.assessment_id}</span> &bull; Candidate ID:{' '}
              <span className="font-mono font-semibold">{result.candidate_id}</span>
            </p>
          </div>
        </div>

        <button
          onClick={handleResendWebhook}
          disabled={dispatching}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-sm font-semibold disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
          <span>{dispatching ? 'Dispatching...' : 'Send Result to AutomationEdge'}</span>
        </button>
      </div>

      {dispatchMsg && (
        <div className="rounded-lg bg-blue-50 border border-blue-200 px-4 py-3 text-sm text-blue-900 font-medium">
          {dispatchMsg}
        </div>
      )}

      {/* Top Pass/Fail Summary Banner */}
      <div
        className={`rounded-2xl p-6 border ${
          isPass
            ? 'bg-gradient-to-r from-emerald-50 via-white to-emerald-50/40 border-emerald-200'
            : 'bg-gradient-to-r from-rose-50 via-white to-rose-50/40 border-rose-200'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="flex items-start gap-4">
            <div
              className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${
                isPass ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
              }`}
            >
              {isPass ? <Award className="w-7 h-7" /> : <XCircle className="w-7 h-7" />}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-xl font-bold text-navy-950">{result.candidate_name}</h2>
                <StatusBadge status={result.result} />
                <StatusBadge status={result.next_stage} />
              </div>
              <p className="text-sm text-slate-600 mt-1">
                {result.job_title} &bull; {result.email}
              </p>
              <div className="flex items-center gap-2 text-xs text-slate-500 mt-2">
                <Calendar className="w-3.5 h-3.5" />
                <span>Assessment Date: {result.submitted_at}</span>
              </div>
            </div>
          </div>

          <div className="lg:text-right">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">Final Score</div>
            <div className={`text-4xl font-extrabold ${isPass ? 'text-emerald-600' : 'text-rose-600'}`}>
              {result.percentage}%
            </div>
            <div className="text-xs font-medium text-slate-600 mt-0.5">
              {result.marks_obtained} / {result.total_marks} Marks (Cutoff: {result.cutoff_percentage}%)
            </div>
          </div>
        </div>

        {/* Progress Bar with 75% Cutoff Marker */}
        <div className="mt-6">
          <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
            <span className="text-slate-600">Score Progress</span>
            <span className="text-navy-900">Passing Cutoff: 75%</span>
          </div>
          <div className="relative h-4 w-full bg-slate-200 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-700 ${
                isPass ? 'bg-emerald-500' : 'bg-rose-500'
              }`}
              style={{ width: `${Math.min(100, Math.max(0, result.percentage))}%` }}
            />
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-navy-950 z-10"
              style={{ left: '75%' }}
              title="75% Passing Cutoff"
            />
          </div>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
        {[
          { label: 'Total Questions', value: result.total_questions },
          { label: 'Correct Answers', value: result.correct_answers, tone: 'text-emerald-600' },
          { label: 'Incorrect Answers', value: result.incorrect_answers, tone: 'text-rose-600' },
          { label: 'Total Marks', value: result.total_marks },
          { label: 'Marks Obtained', value: result.marks_obtained },
          { label: 'Passing Cutoff', value: `${result.cutoff_percentage}%` },
        ].map((stat) => (
          <div key={stat.label} className="card-surface p-4">
            <div className="text-xs text-slate-500">{stat.label}</div>
            <div className={`text-2xl font-bold mt-1 ${stat.tone || 'text-navy-950'}`}>{stat.value}</div>
          </div>
        ))}
      </div>

      {/* Skill-wise Performance Breakdown */}
      <div className="card-surface overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
          <Layers className="w-4 h-4 text-blue-600" />
          <h3 className="text-base font-bold text-navy-950">Skill-Wise Performance Breakdown</h3>
        </div>
        <div className="divide-y divide-slate-100">
          {result.skill_breakdown.map((item, idx) => (
            <div key={item.question_id || idx} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1 flex-1">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded bg-navy-50 text-navy-900 text-xs font-bold">
                    {item.skill_name}
                  </span>
                  {item.is_correct ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Correct
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700">
                      <XCircle className="w-3.5 h-3.5" /> Incorrect
                    </span>
                  )}
                </div>
                <p className="text-sm font-medium text-slate-800">{item.question_text}</p>
                <div className="text-xs text-slate-500 flex flex-wrap gap-4">
                  <span>
                    Candidate Answer: <strong>{item.selected_option || 'Unanswered'}</strong>
                  </span>
                  <span>
                    Correct Answer: <strong className="text-emerald-700">{item.correct_option}</strong>
                  </span>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-lg font-bold text-navy-950">
                  {item.marks_obtained} / {item.max_marks}
                </div>
                <div className="text-[11px] text-slate-500">Marks</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* AutomationEdge JSON Result Payload */}
      {aePayload && (
        <div className="card-surface overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
            <Code2 className="w-4 h-4 text-blue-600" />
            <h3 className="text-base font-bold text-navy-950">AutomationEdge JSON Result Payload</h3>
          </div>
          <pre className="p-5 bg-navy-950 text-blue-100 text-xs overflow-x-auto leading-relaxed">
            {JSON.stringify(aePayload, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
};
