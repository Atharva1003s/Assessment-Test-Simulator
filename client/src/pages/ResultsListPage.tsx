import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Award, Search, XCircle } from 'lucide-react';
import { api } from '../services/api';
import { AssessmentResult } from '../types';
import { StatusBadge } from '../components/StatusBadge';

export const ResultsListPage: React.FC = () => {
  const [results, setResults] = useState<AssessmentResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterResult, setFilterResult] = useState<'ALL' | 'PASS' | 'FAIL'>('ALL');
  const [search, setSearch] = useState('');

  useEffect(() => {
    api
      .get<{ results: AssessmentResult[] }>('/results')
      .then((res) => setResults(res.data.results))
      .catch((err) => console.error('Failed to fetch results:', err))
      .finally(() => setLoading(false));
  }, []);

  const filtered = results.filter((r) => {
    if (filterResult !== 'ALL' && r.result !== filterResult) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        r.candidate_name.toLowerCase().includes(q) ||
        r.candidate_id.toLowerCase().includes(q) ||
        r.job_title.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const passedCount = results.filter((r) => r.result === 'PASS').length;
  const failedCount = results.filter((r) => r.result === 'FAIL').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-950 tracking-tight">Assessment Results</h1>
          <p className="text-sm text-slate-600 mt-1">
            Automated evaluation outcomes compared against the fixed 75% passing cutoff.
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs font-semibold">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
            <Award className="w-4 h-4" /> Passed: {passedCount}
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200">
            <XCircle className="w-4 h-4" /> Failed: {failedCount}
          </span>
        </div>
      </div>

      <div className="card-surface p-4 flex flex-col sm:flex-row gap-3 justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search candidate, ID, or job title..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-sm"
          />
        </div>
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg text-xs font-semibold">
          {(['ALL', 'PASS', 'FAIL'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilterResult(tab)}
              className={`px-3 py-1.5 rounded-md transition-colors ${
                filterResult === tab ? 'bg-white text-navy-950 shadow-sm' : 'text-slate-600 hover:text-navy-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="card-surface overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <th className="py-3 px-5">Candidate</th>
                <th className="py-3 px-4">Job Title</th>
                <th className="py-3 px-4">Correct</th>
                <th className="py-3 px-4">Score</th>
                <th className="py-3 px-4">Result</th>
                <th className="py-3 px-4">Next Stage</th>
                <th className="py-3 px-5 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    Loading evaluation results...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    No assessment results match your filter.
                  </td>
                </tr>
              ) : (
                filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5">
                      <div className="font-semibold text-navy-950">{r.candidate_name}</div>
                      <div className="text-xs font-mono text-slate-500">{r.candidate_id}</div>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-700">{r.job_title}</td>
                    <td className="py-3.5 px-4 text-slate-700">
                      {r.correct_answers}/{r.total_questions}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-20 h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${r.result === 'PASS' ? 'bg-emerald-500' : 'bg-rose-500'}`}
                            style={{ width: `${r.percentage}%` }}
                          />
                        </div>
                        <span className="font-bold text-navy-950">{r.percentage}%</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={r.result} />
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={r.next_stage} />
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <Link
                        to={`/results/${r.candidate_id}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800"
                      >
                        Full Report <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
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
