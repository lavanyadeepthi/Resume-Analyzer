import React from 'react';
import { Briefcase, Users, CheckCircle2, BarChart3 } from 'lucide-react';
import { JobDescription, CandidateScore, ThemeMode } from '../types';

interface StatsOverviewProps {
  selectedJob: JobDescription;
  candidateCount: number;
  scores: Record<string, CandidateScore>;
  theme: ThemeMode;
}

export const StatsOverview: React.FC<StatsOverviewProps> = ({
  selectedJob,
  candidateCount,
  scores,
  theme
}) => {
  const isDark = theme === 'dark';
  const scoreList = Object.values(scores);
  const avgScore =
    scoreList.length > 0
      ? Math.round(scoreList.reduce((acc, curr) => acc + curr.overallMatchScore, 0) / scoreList.length)
      : 0;

  const topFitCount = scoreList.filter((s) => s.overallMatchScore >= 80).length;

  const baseCard = isDark
    ? 'bg-[#161B22] border-[#262C36] text-slate-100'
    : 'bg-white border-slate-200/90 text-slate-900 shadow-[0_1px_3px_rgba(15,23,42,0.05)]';

  const labelClass = isDark ? 'text-slate-400' : 'text-slate-500';

  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Active Role - Cobalt Blue Accent */}
      <div
        className={`${baseCard} border border-t-[3px] ${
          isDark ? 'border-t-blue-500' : 'border-t-blue-600'
        } rounded-xl p-5 flex flex-col justify-between transition-colors`}
      >
        <div className="flex items-center justify-between">
          <span className={`text-xs font-medium ${labelClass}`}>Active Role</span>
          <span
            className={`p-2 rounded-lg ${
              isDark ? 'bg-blue-950/60 text-blue-400' : 'bg-blue-50 text-blue-600'
            }`}
          >
            <Briefcase className="w-4 h-4" />
          </span>
        </div>
        <div className="mt-2.5">
          <h3 className="text-[15px] font-semibold leading-snug truncate" title={selectedJob.title}>
            {selectedJob.title}
          </h3>
          <p className={`text-xs mt-1 truncate ${isDark ? 'text-blue-400' : 'text-blue-700'}`}>
            {selectedJob.department} · {selectedJob.location}
          </p>
        </div>
      </div>

      {/* Candidate Pool - Indigo Accent */}
      <div
        className={`${baseCard} border border-t-[3px] ${
          isDark ? 'border-t-indigo-500' : 'border-t-indigo-600'
        } rounded-xl p-5 flex flex-col justify-between transition-colors`}
      >
        <div className="flex items-center justify-between">
          <span className={`text-xs font-medium ${labelClass}`}>Candidates</span>
          <span
            className={`p-2 rounded-lg ${
              isDark ? 'bg-indigo-950/60 text-indigo-400' : 'bg-indigo-50 text-indigo-600'
            }`}
          >
            <Users className="w-4 h-4" />
          </span>
        </div>
        <div className="mt-2.5">
          <div className="text-2xl font-bold tracking-tight tabular-nums">{candidateCount}</div>
          <p className={`text-xs mt-1 ${labelClass}`}>Parsed &amp; vector-indexed</p>
        </div>
      </div>

      {/* Strong Matches - Emerald Accent */}
      <div
        className={`${baseCard} border border-t-[3px] ${
          isDark ? 'border-t-emerald-500' : 'border-t-emerald-600'
        } rounded-xl p-5 flex flex-col justify-between transition-colors`}
      >
        <div className="flex items-center justify-between">
          <span className={`text-xs font-medium ${labelClass}`}>Strong Matches (80%+)</span>
          <span
            className={`p-2 rounded-lg ${
              isDark ? 'bg-emerald-950/60 text-emerald-400' : 'bg-emerald-50 text-emerald-600'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
          </span>
        </div>
        <div className="mt-2.5">
          <div
            className={`text-2xl font-bold tracking-tight tabular-nums ${
              isDark ? 'text-emerald-400' : 'text-emerald-700'
            }`}
          >
            {topFitCount}
          </div>
          <p className={`text-xs mt-1 ${labelClass}`}>Shortlist recommended</p>
        </div>
      </div>

      {/* Mean Role Fit - Amber Accent */}
      <div
        className={`${baseCard} border border-t-[3px] ${
          isDark ? 'border-t-amber-400' : 'border-t-amber-500'
        } rounded-xl p-5 flex flex-col justify-between transition-colors`}
      >
        <div className="flex items-center justify-between">
          <span className={`text-xs font-medium ${labelClass}`}>Mean Role Fit</span>
          <span
            className={`p-2 rounded-lg ${
              isDark ? 'bg-amber-950/50 text-amber-400' : 'bg-amber-50 text-amber-600'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
          </span>
        </div>
        <div className="mt-2.5">
          <div
            className={`text-2xl font-bold tracking-tight tabular-nums ${
              isDark ? 'text-amber-300' : 'text-amber-700'
            }`}
          >
            {avgScore}%
          </div>
          <p className={`text-xs mt-1 ${labelClass}`}>Weighted across active pool</p>
        </div>
      </div>
    </section>
  );
};
