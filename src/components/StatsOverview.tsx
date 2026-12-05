import React from 'react';
import { Briefcase, Users, CheckCircle2, BarChart3 } from 'lucide-react';
import { JobDescription, CandidateScore, ThemeMode } from '../types';

interface StatsOverviewProps {
  selectedJob: JobDescription;
  candidateCount: number;
  scores: Record<string, CandidateScore>;
  theme?: ThemeMode;
}

export const StatsOverview: React.FC<StatsOverviewProps> = ({
  selectedJob,
  candidateCount,
  scores
}) => {
  const scoreList = Object.values(scores);
  const avgScore =
    scoreList.length > 0
      ? Math.round(scoreList.reduce((acc, curr) => acc + curr.overallMatchScore, 0) / scoreList.length)
      : 0;

  const topFitCount = scoreList.filter((s) => s.overallMatchScore >= 80).length;

  return (
    <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {/* Active Role */}
      <div className="bg-surface-card border border-line rounded-lg p-3.5 sm:p-5 shadow-sm flex flex-col justify-between transition-colors hover:border-[#4B6285]">
        <div className="flex items-center justify-between gap-1">
          <span className="text-[11px] sm:text-xs font-medium text-ink-secondary">Active Role</span>
          <Briefcase className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-ink-secondary shrink-0" />
        </div>
        <div className="mt-2 sm:mt-3 min-w-0">
          <h3 className="text-xs sm:text-[15px] font-semibold leading-snug text-ink-primary truncate" title={selectedJob.title}>
            {selectedJob.title}
          </h3>
          <p className="text-[11px] sm:text-xs mt-1 text-ink-secondary truncate">
            {selectedJob.department} · {selectedJob.location}
          </p>
        </div>
      </div>

      {/* Candidate Pool */}
      <div className="bg-surface-card border border-line rounded-lg p-3.5 sm:p-5 shadow-sm flex flex-col justify-between transition-colors hover:border-[#4B6285]">
        <div className="flex items-center justify-between gap-1">
          <span className="text-[11px] sm:text-xs font-medium text-ink-secondary">Candidates</span>
          <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-ink-secondary shrink-0" />
        </div>
        <div className="mt-2 sm:mt-3">
          <div className="text-xl sm:text-2xl font-semibold tracking-tight tabular-nums text-ink-primary">
            {candidateCount}
          </div>
          <p className="text-[11px] sm:text-xs mt-1 text-ink-secondary truncate">Parsed &amp; vector-indexed</p>
        </div>
      </div>

      {/* Strong Matches */}
      <div className="bg-surface-card border border-line rounded-lg p-3.5 sm:p-5 shadow-sm flex flex-col justify-between transition-colors hover:border-[#4B6285]">
        <div className="flex items-center justify-between gap-1">
          <span className="text-[11px] sm:text-xs font-medium text-ink-secondary">Strong (80%+)</span>
          <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-accent-sage shrink-0" />
        </div>
        <div className="mt-2 sm:mt-3">
          <div className="text-xl sm:text-2xl font-semibold tracking-tight tabular-nums text-accent-sage">
            {topFitCount}
          </div>
          <p className="text-[11px] sm:text-xs mt-1 text-ink-secondary truncate">Shortlist recommended</p>
        </div>
      </div>

      {/* Pool Average Fit */}
      <div className="bg-surface-card border border-line rounded-lg p-3.5 sm:p-5 shadow-sm flex flex-col justify-between transition-colors hover:border-[#4B6285]">
        <div className="flex items-center justify-between gap-1">
          <span className="text-[11px] sm:text-xs font-medium text-ink-secondary">Pool Average</span>
          <BarChart3 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-accent-sage shrink-0" />
        </div>
        <div className="mt-2 sm:mt-3">
          <div className="text-xl sm:text-2xl font-semibold tracking-tight tabular-nums text-accent-sage">
            {avgScore}%
          </div>
          <p className="text-[11px] sm:text-xs mt-1 text-ink-secondary truncate">Avg across {scoreList.length} candidates</p>
        </div>
      </div>
    </section>
  );
};
