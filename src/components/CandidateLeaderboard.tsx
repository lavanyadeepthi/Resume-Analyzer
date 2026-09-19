import React, { useState } from 'react';
import { ExternalLink, Eye, Search, Database, ArrowUpDown, Sparkles } from 'lucide-react';
import { Candidate, CandidateScore, JobDescription, ThemeMode } from '../types';

interface CandidateLeaderboardProps {
  candidates: Candidate[];
  scores: Record<string, CandidateScore>;
  selectedJob: JobDescription;
  theme: ThemeMode;
  onSelectCandidate: (candidate: Candidate, score: CandidateScore) => void;
  onOpenVectorVisualizer: (candidate: Candidate) => void;
}

export const CandidateLeaderboard: React.FC<CandidateLeaderboardProps> = ({
  candidates,
  scores,
  selectedJob,
  theme,
  onSelectCandidate,
  onOpenVectorVisualizer
}) => {
  const isDark = theme === 'dark';
  const [searchTerm, setSearchTerm] = useState('');
  const [filterTier, setFilterTier] = useState<'all' | 'high' | 'medium'>('all');
  const [sortField, setSortField] = useState<'score' | 'cosine' | 'exp'>('score');

  const cardStyle = isDark
    ? 'bg-[#121215] border-[#27272a] text-[#fafafa]'
    : 'bg-white border-slate-200 text-slate-900 shadow-sm';

  const subTextStyle = isDark ? 'text-zinc-400' : 'text-slate-500';
  const rowHoverStyle = isDark ? 'hover:bg-[#18181b] border-[#27272a]' : 'hover:bg-slate-50 border-slate-200';

  const sortedCandidates = [...candidates].map((cand) => {
    const score = scores[cand.id] || {
      id: `score_${cand.id}_${selectedJob.id}`,
      candidateId: cand.id,
      jobId: selectedJob.id,
      cosineSimilarity: 0.75,
      overallMatchScore: 75,
      subScores: { technical: 75, experience: 70, softSkills: 80, education: 80 },
      matchedSkills: cand.skills.slice(0, 3),
      missingSkills: [],
      aiRationale: 'Evaluated fit.',
      suggestedInterviewQuestions: [],
      scoredAt: new Date().toISOString()
    };
    return { cand, score };
  })
  .filter(({ cand, score }) => {
    const matchesSearch = cand.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          cand.skills.some((s) => s.toLowerCase().includes(searchTerm.toLowerCase()));
    
    if (!matchesSearch) return false;
    if (filterTier === 'high') return score.overallMatchScore >= 80;
    if (filterTier === 'medium') return score.overallMatchScore >= 60 && score.overallMatchScore < 80;
    return true;
  })
  .sort((a, b) => {
    if (sortField === 'cosine') return b.score.cosineSimilarity - a.score.cosineSimilarity;
    if (sortField === 'exp') return b.cand.yearsExperience - a.cand.yearsExperience;
    return b.score.overallMatchScore - a.score.overallMatchScore;
  });

  return (
    <div className={`${cardStyle} border rounded-none p-5 shadow-none transition-colors`}>
      {/* Header Controls */}
      <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b ${isDark ? 'border-[#27272a]' : 'border-slate-200'}`}>
        <div>
          <h3 className="text-base font-bold flex items-center gap-2">
            Candidate Pipeline Leaderboard
            <span className={`text-xs font-normal ${subTextStyle}`}>({sortedCandidates.length} Ranked)</span>
          </h3>
          <p className={`text-xs mt-0.5 ${subTextStyle}`}>Ranked via Pinecone vector cosine distance and OpenRouter multi-LLM scores</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Search */}
          <div className="relative">
            <input
              type="text"
              placeholder="Filter by name or skill..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={`text-xs pl-7 pr-3 py-1.5 rounded-none border outline-none w-44 transition-colors ${
                isDark ? 'bg-[#09090b] text-zinc-200 border-[#27272a] focus:border-blue-500' : 'bg-slate-50 text-slate-900 border-slate-300 focus:border-blue-500'
              }`}
            />
            <Search className={`w-3.5 h-3.5 absolute left-2 top-2 ${subTextStyle}`} />
          </div>

          {/* Sort By Toggle */}
          <button
            onClick={() => setSortField(sortField === 'score' ? 'cosine' : sortField === 'cosine' ? 'exp' : 'score')}
            className={`flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-none border transition-colors ${
              isDark ? 'bg-[#18181b] text-zinc-300 border-[#27272a]' : 'bg-slate-100 text-slate-700 border-slate-300'
            }`}
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            <span>Sort: <strong className="text-blue-500 capitalize">{sortField}</strong></span>
          </button>

          {/* Filter Tier Tabs */}
          <div className={`flex items-center gap-1 p-1 rounded-none border ${isDark ? 'bg-[#09090b] border-[#27272a]' : 'bg-slate-100 border-slate-200'}`}>
            <button
              onClick={() => setFilterTier('all')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-none transition-colors ${
                filterTier === 'all'
                  ? 'bg-blue-600 text-white'
                  : subTextStyle
              }`}
            >
              All
            </button>
            <button
              onClick={() => setFilterTier('high')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-none transition-colors ${
                filterTier === 'high'
                  ? 'bg-emerald-600 text-white'
                  : subTextStyle
              }`}
            >
              High Match (&gt;80%)
            </button>
          </div>
        </div>
      </div>

      {/* Candidate List */}
      <div className={`mt-3 divide-y ${isDark ? 'divide-[#27272a]' : 'divide-slate-200'}`}>
        {sortedCandidates.length === 0 ? (
          <div className={`text-center py-10 text-xs ${subTextStyle}`}>
            No candidates match current criteria.
          </div>
        ) : (
          sortedCandidates.map(({ cand, score }, index) => {
            const isTopMatch = score.overallMatchScore >= 80;

            return (
              <div
                key={cand.id}
                className={`py-3.5 px-3 transition-colors flex flex-col md:flex-row items-start md:items-center justify-between gap-3 rounded-none border-b ${rowHoverStyle}`}
              >
                {/* Candidate Info */}
                <div className="flex items-center gap-3.5 min-w-[230px]">
                  <span className={`font-mono text-xs font-bold w-6 h-6 rounded-none flex items-center justify-center border ${
                    index === 0
                      ? 'bg-amber-500/10 text-amber-500 border-amber-500/30'
                      : isDark ? 'bg-[#18181b] text-zinc-400 border-[#27272a]' : 'bg-slate-100 text-slate-600 border-slate-300'
                  }`}>
                    #{index + 1}
                  </span>

                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        onClick={() => onSelectCandidate(cand, score)}
                        className="text-xs font-bold hover:text-blue-500 transition-colors cursor-pointer"
                      >
                        {cand.fullName}
                      </span>
                      {cand.gdriveLink && (
                        <a
                          href={cand.gdriveLink}
                          target="_blank"
                          rel="noreferrer"
                          className={`${subTextStyle} hover:text-blue-500`}
                          title="Google Drive Document"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                    <span className={`text-[11px] block mt-0.5 ${subTextStyle}`}>
                      {cand.yearsExperience} Yrs Exp • {cand.email}
                    </span>
                  </div>
                </div>

                {/* Skills */}
                <div className="flex-1 max-w-md">
                  <div className="flex flex-wrap gap-1">
                    {cand.skills.slice(0, 4).map((skill, sIdx) => {
                      const isMatched = score.matchedSkills.includes(skill);
                      return (
                        <span
                          key={sIdx}
                          className={`text-[10px] font-mono px-2 py-0.5 rounded-none border ${
                            isMatched
                              ? isDark ? 'bg-blue-950/50 text-blue-300 border-blue-800/80 font-semibold' : 'bg-blue-50 text-blue-700 border-blue-200 font-semibold'
                              : isDark ? 'bg-[#09090b] text-zinc-400 border-[#27272a]' : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          {skill}
                        </span>
                      );
                    })}
                    {cand.skills.length > 4 && (
                      <span className={`text-[10px] font-mono self-center ${subTextStyle}`}>
                        +{cand.skills.length - 4}
                      </span>
                    )}
                  </div>
                </div>

                {/* Match Metrics & Actions */}
                <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-end">
                  <div className="text-right">
                    <span className={`text-[10px] uppercase font-mono block ${subTextStyle}`}>Cosine Distance</span>
                    <span className="text-xs font-mono font-semibold text-blue-500">{score.cosineSimilarity.toFixed(4)}</span>
                  </div>

                  <div className={`px-3 py-1 rounded-none text-xs font-mono font-extrabold border ${
                    isTopMatch
                      ? isDark ? 'bg-emerald-950/50 text-emerald-400 border-emerald-800/80' : 'bg-emerald-50 text-emerald-700 border-emerald-300'
                      : isDark ? 'bg-[#18181b] text-zinc-300 border-[#27272a]' : 'bg-slate-100 text-slate-800 border-slate-300'
                  }`}>
                    {score.overallMatchScore}% Match
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => onOpenVectorVisualizer(cand)}
                      className={`p-1.5 rounded-none border transition-colors ${
                        isDark ? 'bg-[#18181b] hover:bg-[#27272a] text-zinc-300 border-[#27272a]' : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'
                      }`}
                      title="Inspect Pinecone Vector Space"
                    >
                      <Database className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={() => onSelectCandidate(cand, score)}
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white rounded-none transition-colors"
                    >
                      Evaluate
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
