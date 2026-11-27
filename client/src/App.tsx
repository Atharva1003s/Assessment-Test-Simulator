import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import {
  AUTH_REQUIRED_EVENT,
  ensureRecruiterSession,
  loginWithAccessCode,
} from './services/api';
import { Layout } from './components/Layout';
import { DashboardPage } from './pages/DashboardPage';
import { CandidatesPage } from './pages/CandidatesPage';
import { JobsPage } from './pages/JobsPage';
import { AssessmentsPage } from './pages/AssessmentsPage';
import { ResultsListPage } from './pages/ResultsListPage';
import { ResultDetailPage } from './pages/ResultDetailPage';
import { IntegrationPage } from './pages/IntegrationPage';
import { CandidatePortalPage, UniversalAssessmentEntry } from './pages/CandidatePortalPage';

const RecruiterShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [ready, setReady] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [accessCode, setAccessCode] = useState('');
  const [recruiterName, setRecruiterName] = useState('Recruiter Admin');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    ensureRecruiterSession()
      .then((token) => setAuthenticated(Boolean(token)))
      .catch((err: unknown) => {
        console.error('Session initialization failed:', err);
        const msg =
          (err as { response?: { data?: { error?: string } } })?.response?.data?.error ||
          'Unable to connect to the backend API. Check server logs or sign in below.';
        setLoginError(msg);
        setAuthenticated(false);
      })
      .finally(() => setReady(true));

    const handleAuthRequired = () => setAuthenticated(false);
    window.addEventListener(AUTH_REQUIRED_EVENT, handleAuthRequired);
    return () => window.removeEventListener(AUTH_REQUIRED_EVENT, handleAuthRequired);
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setSubmitting(true);
    try {
      await loginWithAccessCode(accessCode.trim(), recruiterName.trim() || 'Recruiter Admin');
      setAuthenticated(true);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ||
        'Sign-in failed. Verify your recruiter access code.';
      setLoginError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (!ready) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm font-medium text-slate-600">
        Initializing TalentAssess AI Workspace...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-lg border border-slate-200 p-6 sm:p-8">
          <h1 className="text-xl font-bold text-slate-900">TalentAssess AI Recruiter Sign-In</h1>
          <p className="mt-1 text-sm text-slate-600">
            Enter your recruiter access code to manage candidates, jobs, and assessments.
          </p>
          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Recruiter Name
              </label>
              <input
                type="text"
                value={recruiterName}
                onChange={(e) => setRecruiterName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                placeholder="Recruiter Admin"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Access Code
              </label>
              <input
                type="password"
                required
                value={accessCode}
                onChange={(e) => setAccessCode(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                placeholder="Enter RECRUITER_ACCESS_CODE"
              />
            </div>
            {loginError && (
              <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs font-medium text-red-700">
                {loginError}
              </div>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white font-semibold py-2.5 text-sm transition-colors"
            >
              {submitting ? 'Signing in...' : 'Open Recruiter Console'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return <Layout>{children}</Layout>;
};

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Candidate-facing isolated examination portal */}
        <Route path="/assessment" element={<UniversalAssessmentEntry />} />
        <Route path="/assessment/start" element={<UniversalAssessmentEntry />} />
        <Route path="/start-assessment" element={<UniversalAssessmentEntry />} />
        <Route path="/assessment/:token" element={<CandidatePortalPage />} />

        {/* Recruiter SaaS Modules */}
        <Route
          path="/"
          element={
            <RecruiterShell>
              <DashboardPage />
            </RecruiterShell>
          }
        />
        <Route
          path="/candidates"
          element={
            <RecruiterShell>
              <CandidatesPage />
            </RecruiterShell>
          }
        />
        <Route
          path="/jobs"
          element={
            <RecruiterShell>
              <JobsPage />
            </RecruiterShell>
          }
        />
        <Route
          path="/assessments"
          element={
            <RecruiterShell>
              <AssessmentsPage />
            </RecruiterShell>
          }
        />
        <Route
          path="/results"
          element={
            <RecruiterShell>
              <ResultsListPage />
            </RecruiterShell>
          }
        />
        <Route
          path="/results/:candidateId"
          element={
            <RecruiterShell>
              <ResultDetailPage />
            </RecruiterShell>
          }
        />
        <Route
          path="/integration"
          element={
            <RecruiterShell>
              <IntegrationPage />
            </RecruiterShell>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
