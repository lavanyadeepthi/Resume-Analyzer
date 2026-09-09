import React from 'react';
import { Briefcase, Users, Award, Database, TrendingUp } from 'lucide-react';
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
  const avgScore = scoreList.length > 0
    ? Math.round(scoreList.reduce((acc, curr) => acc + curr.overallMatchScore, 0) / scoreList.length)
    : 0;

  const topFitCount = scoreList.filter((s) => s.overallMatchScore >= 80).length;

  const cardStyle = isDark
    ? 'bg-[#121215] border-[#27272a] text-[#fafafa]'
    : 'bg-white border-slate-200 text-slate-900 shadow-sm';

  const subTextStyle = isDark ? 'text-zinc-400' : 'text-slate-500';

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Target Opening */}
      <div className={`${cardStyle} border p-4 rounded-none flex items-center justify-between transition-colors`}>
        <div>
          <span className={`text-xs font-semibold uppercase tracking-wider block mb-1 ${subTextStyle}`}>Target Opening</span>
          <h3 className="text-sm font-bold truncate max-w-[170px]">
            {selectedJob.title}
          </h3>
          <span className="text-[11px] font-mono text-blue-400 font-semibold mt-0.5 block">{selectedJob.department}</span>
        </div>
        <div className={`p-2.5 rounded-none border ${
          isDark ? 'bg-blue-950/50 text-blue-400 border-blue-800/80' : 'bg-blue-50 text-blue-600 border-blue-200'
        }`}>
          <Briefcase className="w-4 h-4" />
        </div>
      </div>

      {/* Total Candidates */}
      <div className={`${cardStyle} border p-4 rounded-none flex items-center justify-between transition-colors`}>
        <div>
          <span className={`text-xs font-semibold uppercase tracking-wider block mb-1 ${subTextStyle}`}>Parsed Candidates</span>
          <div className="text-xl font-bold font-mono">{candidateCount}</div>
          <span className={`text-[11px] font-mono mt-0.5 block ${subTextStyle}`}>Indexed in Pinecone</span>
        </div>
        <div className={`p-2.5 rounded-none border ${
          isDark ? 'bg-[#18181b] text-zinc-300 border-[#27272a]' : 'bg-slate-100 text-slate-700 border-slate-200'
        }`}>
          <Users className="w-4 h-4" />
        </div>
      </div>

      {/* High Match */}
      <div className={`${cardStyle} border p-4 rounded-none flex items-center justify-between transition-colors`}>
        <div>
          <span className={`text-xs font-semibold uppercase tracking-wider block mb-1 ${subTextStyle}`}>High Match (&gt;80%)</span>
          <div className="text-xl font-bold text-emerald-400 font-mono">{topFitCount} Candidates</div>
          <span className={`text-[11px] font-mono mt-0.5 block ${subTextStyle}`}>Ready for Interview</span>
        </div>
        <div className={`p-2.5 rounded-none border ${
          isDark ? 'bg-emerald-950/50 text-emerald-400 border-emerald-800/80' : 'bg-emerald-50 text-emerald-600 border-emerald-200'
        }`}>
          <Award className="w-4 h-4" />
        </div>
      </div>

      {/* Pipeline Precision */}
      <div className={`${cardStyle} border p-4 rounded-none flex items-center justify-between transition-colors`}>
        <div>
          <span className={`text-xs font-semibold uppercase tracking-wider block mb-1 ${subTextStyle}`}>Pipeline Precision</span>
          <div className="text-xl font-bold font-mono flex items-center gap-1.5">
            <span>{avgScore}%</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <span className={`text-[11px] font-mono mt-0.5 block ${subTextStyle}`}>Vector Cosine Mean</span>
        </div>
        <div className={`p-2.5 rounded-none border ${
          isDark ? 'bg-indigo-950/50 text-indigo-400 border-indigo-800/80' : 'bg-indigo-50 text-indigo-600 border-indigo-200'
        }`}>
          <Database className="w-4 h-4" />
        </div>
      </div>
    </div>
  );
};
