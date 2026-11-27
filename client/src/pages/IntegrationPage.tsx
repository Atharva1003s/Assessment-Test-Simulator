import React, { useEffect, useState } from 'react';
import {
  Webhook,
  ArrowRight,
  Send,
  RefreshCw,
  CheckCircle2,
  Code2,
  UserCheck,
  Briefcase,
} from 'lucide-react';
import { api } from '../services/api';
import { AssessmentResult, IntegrationLog } from '../types';
import { StatusBadge } from '../components/StatusBadge';

export const IntegrationPage: React.FC = () => {
  const [logs, setLogs] = useState<IntegrationLog[]>([]);
  const [results, setResults] = useState<AssessmentResult[]>([]);
  const [selectedCandidateId, setSelectedCandidateId] = useState('');
  const [dispatchResponse, setDispatchResponse] = useState<Record<string, unknown> | null>(null);
  const [inboundResponse, setInboundResponse] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [sampleCandidateJson, setSampleCandidateJson] = useState(
    JSON.stringify(
      {
        candidate_id: '249064000000417088',
        first_name: 'Aria',
        last_name: 'Chen',
        candidate_name: 'Aria Chen',
        email: 'aria.chen@example.com',
        mobile_number: '+1-555-0199',
        job_opening_id: '2490640000000401110',
        job_title: 'AI/ML Engineer',
        required_skills: ['Python', 'SQL', 'Machine Learning', 'Artificial Intelligence'],
        candidate_skills: ['Python', 'SQL', 'Machine Learning', 'Artificial Intelligence'],
        recruitment_stage: 'Engaged',
      },
      null,
      2
    )
  );

  const loadData = async () => {
    setLoading(true);
    try {
      const [logsRes, resultsRes] = await Promise.all([
        api.get<{ logs: IntegrationLog[] }>('/webhooks/logs'),
        api.get<{ results: AssessmentResult[] }>('/results'),
      ]);
      setLogs(logsRes.data.logs);
      setResults(resultsRes.data.results);
      if (!selectedCandidateId && resultsRes.data.results.length > 0) {
        setSelectedCandidateId(resultsRes.data.results[0].candidate_id);
      }
    } catch (err) {
      console.error('Failed to load integration logs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleDispatchWebhook = async () => {
    if (!selectedCandidateId) return;
    setBusy(true);
    setDispatchResponse(null);
    try {
      const res = await api.post('/webhooks/automationedge', {
        candidate_id: selectedCandidateId,
      });
      setDispatchResponse(res.data);
      await loadData();
    } catch (err: any) {
      setDispatchResponse(err.response?.data || { error: err.message });
    } finally {
      setBusy(false);
    }
  };

  const handleSimulateInboundCandidate = async () => {
    setBusy(true);
    setInboundResponse(null);
    try {
      const payload = JSON.parse(sampleCandidateJson);
      const res = await api.post('/candidates', payload);
      setInboundResponse(res.data);
      await loadData();
    } catch (err: any) {
      setInboundResponse(err.response?.data || { error: err.message });
    } finally {
      setBusy(false);
    }
  };

  const flowSteps = [
    'Candidate Matched (Engaged)',
    'Invitation Generated',
    'Candidate Takes Exam',
    'Backend Evaluates',
    'Score vs 75% Cutoff',
    'PASS -> Interview / FAIL -> Rejection',
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-950 tracking-tight">AutomationEdge Integration Hub</h1>
          <p className="text-sm text-slate-600 mt-1">
            REST API contracts, webhook delivery logs, and live workflow testing between Zoho Recruit, AutomationEdge, and TalentAssess AI.
          </p>
        </div>
        <button
          onClick={loadData}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 bg-white text-sm font-semibold text-navy-900 hover:bg-slate-50"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Refresh Logs</span>
        </button>
      </div>

      {/* Recruitment Workflow Diagram */}
      <div className="card-surface p-5">
        <div className="text-xs font-bold uppercase tracking-wider text-navy-600 mb-3">
          Automated Recruitment Pipeline (Steps 5–8)
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {flowSteps.map((step, idx) => (
            <React.Fragment key={step}>
              <div className="px-3 py-2 rounded-lg bg-navy-50 border border-navy-100 text-xs font-semibold text-navy-900">
                {idx + 1}. {step}
              </div>
              {idx < flowSteps.length - 1 && <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Endpoints Reference */}
      <div className="card-surface p-5">
        <h3 className="text-sm font-bold text-navy-950 mb-3 flex items-center gap-2">
          <Code2 className="w-4 h-4 text-blue-600" />
          REST API Endpoints (Secured with <code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded">x-api-key</code> / JWT)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {[
            { method: 'POST', path: '/api/candidates', desc: 'Receive candidate records from AutomationEdge' },
            { method: 'POST', path: '/api/jobs', desc: 'Receive job openings & required skills' },
            { method: 'POST', path: '/api/assessments/assign', desc: 'Assign assessment & generate unique URL' },
            { method: 'GET', path: '/api/assessments/:token', desc: 'Fetch candidate-safe exam questions' },
            { method: 'POST', path: '/api/assessments/:token/submit', desc: 'Submit answers & trigger evaluation' },
            { method: 'GET', path: '/api/results/:candidateId', desc: 'Retrieve candidate evaluation result' },
            { method: 'POST', path: '/api/webhooks/automationedge', desc: 'Dispatch result JSON to AutomationEdge' },
          ].map((ep) => (
            <div key={ep.path} className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <div className="flex items-center gap-2 font-mono font-bold">
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] ${
                    ep.method === 'POST' ? 'bg-blue-100 text-blue-800' : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {ep.method}
                </span>
                <span className="text-navy-950 truncate">{ep.path}</span>
              </div>
              <div className="text-slate-600 mt-1">{ep.desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Interactive Simulators */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Outbound Webhook Trigger */}
        <div className="card-surface p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Webhook className="w-4 h-4 text-blue-600" />
            <h3 className="text-base font-bold text-navy-950">Dispatch Result Webhook to AutomationEdge</h3>
          </div>
          <p className="text-xs text-slate-600">
            Triggers <code className="bg-slate-100 px-1 rounded">POST /api/webhooks/automationedge</code> with the standardized AutomationEdge JSON result payload.
          </p>
          <div className="flex gap-2">
            <select
              value={selectedCandidateId}
              onChange={(e) => setSelectedCandidateId(e.target.value)}
              className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white"
            >
              {results.map((r) => (
                <option key={r.id} value={r.candidate_id}>
                  {r.candidate_name} &mdash; {r.result} ({r.percentage}%)
                </option>
              ))}
            </select>
            <button
              onClick={handleDispatchWebhook}
              disabled={busy || !selectedCandidateId}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span>Send Webhook</span>
            </button>
          </div>
          {dispatchResponse && (
            <pre className="p-3 rounded-lg bg-navy-950 text-emerald-300 text-xs overflow-x-auto max-h-60">
              {JSON.stringify(dispatchResponse, null, 2)}
            </pre>
          )}
        </div>

        {/* Inbound Candidate Sync Simulator */}
        <div className="card-surface p-5 space-y-4">
          <div className="flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-emerald-600" />
            <h3 className="text-base font-bold text-navy-950">Simulate Inbound Candidate (POST /api/candidates)</h3>
          </div>
          <textarea
            rows={7}
            value={sampleCandidateJson}
            onChange={(e) => setSampleCandidateJson(e.target.value)}
            className="w-full p-3 rounded-lg border border-slate-200 font-mono text-xs bg-slate-50"
          />
          <button
            onClick={handleSimulateInboundCandidate}
            disabled={busy}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-sm font-semibold disabled:opacity-50"
          >
            <Briefcase className="w-4 h-4" />
            <span>Push Candidate to TalentAssess AI</span>
          </button>
          {inboundResponse && (
            <pre className="p-3 rounded-lg bg-navy-950 text-blue-200 text-xs overflow-x-auto max-h-48">
              {JSON.stringify(inboundResponse, null, 2)}
            </pre>
          )}
        </div>
      </div>

      {/* Integration Logs Table */}
      <div className="card-surface overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-navy-950">Integration &amp; Webhook Logs</h3>
            <p className="text-xs text-slate-500">Audit trail of all inbound Zoho Recruit syncs and outbound AutomationEdge webhooks</p>
          </div>
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <th className="py-3 px-4">Direction</th>
                <th className="py-3 px-4">Endpoint</th>
                <th className="py-3 px-4">Candidate</th>
                <th className="py-3 px-4">HTTP</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-500">
                    Loading logs...
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-bold ${
                          log.direction === 'OUTBOUND'
                            ? 'bg-indigo-50 text-indigo-700'
                            : 'bg-sky-50 text-sky-700'
                        }`}
                      >
                        {log.direction}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-700 max-w-xs truncate">{log.endpoint}</td>
                    <td className="py-3 px-4 text-xs">
                      <div className="font-semibold text-navy-950">{log.candidate_name || '—'}</div>
                      <div className="font-mono text-slate-500">{log.candidate_id || '—'}</div>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs">{log.http_status || '—'}</td>
                    <td className="py-3 px-4">
                      <StatusBadge status={log.delivery_status} />
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500">{log.created_at}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
