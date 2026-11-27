import React, { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Briefcase,
  FileCheck2,
  BarChart3,
  Webhook,
  Menu,
  X,
  ExternalLink,
  ShieldCheck,
  Cpu,
} from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
}

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/candidates', label: 'Candidates', icon: Users },
  { to: '/jobs', label: 'Job Openings', icon: Briefcase },
  { to: '/assessments', label: 'Assessments', icon: FileCheck2 },
  { to: '/results', label: 'Assessment Results', icon: BarChart3 },
  { to: '/integration', label: 'AutomationEdge', icon: Webhook },
];

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-navy-950/60 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Navy Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-navy-950 text-white flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-navy-800/80">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center shadow-md shadow-blue-900/40">
              <Cpu className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-bold text-base tracking-tight leading-tight">TalentAssess AI</div>
              <div className="text-[11px] text-navy-300 font-medium">Recruit &bull; AutomationEdge</div>
            </div>
          </Link>
          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1 text-navy-300 hover:text-white"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
          <div className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-navy-400">
            Recruitment Suite
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-navy-200 hover:bg-navy-900 hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-navy-800/80 space-y-3">
          <div className="rounded-lg bg-navy-900/90 border border-navy-800 p-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-300 mb-1">
              <ShieldCheck className="w-4 h-4" />
              Demo Candidate Portal
            </div>
            <p className="text-[11px] text-navy-300 leading-relaxed mb-2">
              Test Bob DaMinion&apos;s live AI/ML Engineer assessment flow.
            </p>
            <Link
              to="/assessment/demo-bob-daminion-ai-ml"
              target="_blank"
              className="inline-flex items-center justify-center gap-1.5 w-full py-1.5 px-2.5 rounded-md bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white transition-colors"
            >
              <span>Launch Exam Portal</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="text-[11px] text-navy-400 px-1 flex items-center justify-between">
            <span>Cutoff: 75%</span>
            <span>Timer: 15 min</span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-slate-500">
              <span className="inline-block w-2 h-2 rounded-full bg-emerald-500" />
              <span>Zoho Recruit &harr; AutomationEdge Assessment Engine Active</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden md:inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-navy-50 text-navy-800 border border-navy-100">
              Passing Cutoff: 75%
            </span>
            <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
              <div className="w-8 h-8 rounded-full bg-navy-900 text-white flex items-center justify-center text-xs font-bold">
                HR
              </div>
              <div className="hidden sm:block text-left">
                <div className="text-xs font-semibold text-slate-800">Recruiter Console</div>
                <div className="text-[11px] text-slate-500">Automated Screening</div>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
