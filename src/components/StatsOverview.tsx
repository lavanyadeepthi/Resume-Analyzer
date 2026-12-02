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

  const cardClass = isDark
    ? 'bg-[#111113] border-zinc-800/90 hover:border-zinc-700/90 text-zinc-100'
    : 'bg-white border-zinc-200/90 hover:border-zinc-300 text-zinc-950 shadow-[0_1px_2px_rgba(0,0,0,0.04)]';

  const labelClass = isDark ? 'text-zinc-400' : 'text-zinc-500';
  const subClass = isDark ? 'text-zinc-500' : 'text-zinc-500';

  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Active Role */}
      <div className={`${cardClass} border rounded-xl p-5 flex flex-col justify-between transition-colors`}>
        <div className="flex items-center justify-between">
          <span className={`text-xs font-medium ${labelClass}`}>Active Role</span>
          <Briefcase className={`w-4 h-4 ${isDark ? 'text-sky-400' : 'text-sky-600'}`} />
        </div>
        <div className="mt-3">
          <h3 className="text-[15px] font-semibold leading-snug truncate" title={selectedJob.title}>
            {selectedJob.title}
          </h3>
          <p className={`text-xs mt-1 truncate ${subClass}`}>
            {selectedJob.department} · {selectedJob.location}
          </p>
        </div>
      </div>

      {/* Candidate Pool */}
      <div className={`${cardClass} border rounded-xl p-5 flex flex-col justify-between transition-colors`}>
        <div className="flex items-center justify-between">
          <span className={`text-xs font-medium ${labelClass}`}>Candidates</span>
          <Users className={`w-4 h-4 ${isDark ? 'text-indigo-400' : 'text-indigo-600'}`} />
        </div>
        <div className="mt-3">
          <div className="text-2xl font-semibold tracking-tight tabular-nums">{candidateCount}</div>
          <p className={`text-xs mt-1 ${subClass}`}>Parsed &amp; vector-indexed</p>
        </div>
      </div>

      {/* Strong Matches */}
      <div className={`${cardClass} border rounded-xl p-5 flex flex-col justify-between transition-colors`}>
        <div className="flex items-center justify-between">
          <span className={`text-xs font-medium ${labelClass}`}>Strong Matches (80%+)</span>
          <CheckCircle2 className={`w-4 h-4 ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`} />
        </div>
        <div className="mt-3">
          <div
            className={`text-2xl font-semibold tracking-tight tabular-nums ${
              isDark ? 'text-emerald-400' : 'text-emerald-600'
            }`}
          >
            {topFitCount}
          </div>
          <p className={`text-xs mt-1 ${subClass}`}>Shortlist recommended</p>
        </div>
      </div>

      {/* Mean Role Fit */}
      <div className={`${cardClass} border rounded-xl p-5 flex flex-col justify-between transition-colors`}>
        <div className="flex items-center justify-between">
          <span className={`text-xs font-medium ${labelClass}`}>Mean Role Fit</span>
          <BarChart3 className={`w-4 h-4 ${isDark ? 'text-blue-400' : 'text-blue-600'}`} />
        </div>
        <div className="mt-3">
          <div className="text-2xl font-semibold tracking-tight tabular-nums">{avgScore}%</div>
          <p className={`text-xs mt-1 ${subClass}`}>Weighted across active pool</p>
        </div>
      </div>
    </section>
  );
};
