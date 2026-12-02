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

  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Active Role - Warm Peach / Terracotta */}
      <div
        className={`rounded-2xl border p-5 flex flex-col justify-between transition-colors ${
          isDark
            ? 'bg-[#211A16] border-[#3F2E24] text-stone-100'
            : 'bg-[#FFF4EC] border-[#FAD9C1] text-stone-900 shadow-[0_2px_8px_rgba(224,90,54,0.06)]'
        }`}
      >
        <div className="flex items-center justify-between">
          <span className={`text-xs font-semibold ${isDark ? 'text-orange-300' : 'text-[#B84323]'}`}>
            Active Role
          </span>
          <span
            className={`p-2 rounded-xl ${
              isDark ? 'bg-orange-950/70 text-orange-300' : 'bg-[#FDE4D2] text-[#C2410C]'
            }`}
          >
            <Briefcase className="w-4 h-4" />
          </span>
        </div>
        <div className="mt-3">
          <h3 className="text-[15px] font-bold leading-snug truncate" title={selectedJob.title}>
            {selectedJob.title}
          </h3>
          <p className={`text-xs mt-1 truncate ${isDark ? 'text-stone-400' : 'text-[#8C4A32]'}`}>
            {selectedJob.department} · {selectedJob.location}
          </p>
        </div>
      </div>

      {/* Candidate Pool - Soft Petrol Teal */}
      <div
        className={`rounded-2xl border p-5 flex flex-col justify-between transition-colors ${
          isDark
            ? 'bg-[#142022] border-[#223B3E] text-stone-100'
            : 'bg-[#ECF8F8] border-[#BCE6E5] text-stone-900 shadow-[0_2px_8px_rgba(15,118,110,0.06)]'
        }`}
      >
        <div className="flex items-center justify-between">
          <span className={`text-xs font-semibold ${isDark ? 'text-teal-300' : 'text-[#0F5E59]'}`}>
            Candidates
          </span>
          <span
            className={`p-2 rounded-xl ${
              isDark ? 'bg-teal-950/70 text-teal-300' : 'bg-[#D3F0EF] text-[#0F766E]'
            }`}
          >
            <Users className="w-4 h-4" />
          </span>
        </div>
        <div className="mt-3">
          <div className={`text-2xl font-bold tracking-tight tabular-nums ${isDark ? 'text-teal-200' : 'text-[#0B4F4A]'}`}>
            {candidateCount}
          </div>
          <p className={`text-xs mt-1 ${isDark ? 'text-stone-400' : 'text-[#2D6A66]'}`}>
            Parsed &amp; vector-indexed
          </p>
        </div>
      </div>

      {/* Strong Matches - Fresh Sage Emerald */}
      <div
        className={`rounded-2xl border p-5 flex flex-col justify-between transition-colors ${
          isDark
            ? 'bg-[#14211B] border-[#223E30] text-stone-100'
            : 'bg-[#ECFDF3] border-[#B7F0CE] text-stone-900 shadow-[0_2px_8px_rgba(5,150,105,0.06)]'
        }`}
      >
        <div className="flex items-center justify-between">
          <span className={`text-xs font-semibold ${isDark ? 'text-emerald-300' : 'text-[#065F46]'}`}>
            Strong Matches (80%+)
          </span>
          <span
            className={`p-2 rounded-xl ${
              isDark ? 'bg-emerald-950/70 text-emerald-300' : 'bg-[#CEF6DE] text-[#047857]'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
          </span>
        </div>
        <div className="mt-3">
          <div
            className={`text-2xl font-bold tracking-tight tabular-nums ${
              isDark ? 'text-emerald-300' : 'text-[#047857]'
            }`}
          >
            {topFitCount}
          </div>
          <p className={`text-xs mt-1 ${isDark ? 'text-stone-400' : 'text-[#166534]'}`}>
            Shortlist recommended
          </p>
        </div>
      </div>

      {/* Mean Role Fit - Soft Honey Amber / Lavender */}
      <div
        className={`rounded-2xl border p-5 flex flex-col justify-between transition-colors ${
          isDark
            ? 'bg-[#1D1924] border-[#332A42] text-stone-100'
            : 'bg-[#F5F1FE] border-[#DDD2FA] text-stone-900 shadow-[0_2px_8px_rgba(109,40,217,0.06)]'
        }`}
      >
        <div className="flex items-center justify-between">
          <span className={`text-xs font-semibold ${isDark ? 'text-violet-300' : 'text-[#5B21B6]'}`}>
            Mean Role Fit
          </span>
          <span
            className={`p-2 rounded-xl ${
              isDark ? 'bg-violet-950/70 text-violet-300' : 'bg-[#E8DFFD] text-[#6D28D9]'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
          </span>
        </div>
        <div className="mt-3">
          <div
            className={`text-2xl font-bold tracking-tight tabular-nums ${
              isDark ? 'text-violet-200' : 'text-[#5B21B6]'
            }`}
          >
            {avgScore}%
          </div>
          <p className={`text-xs mt-1 ${isDark ? 'text-stone-400' : 'text-[#6D28D9]/80'}`}>
            Weighted across active pool
          </p>
        </div>
      </div>
    </section>
  );
};
