import React, { useState } from 'react';
import { ExternalLink, Search, Database, ArrowUpDown, Trash2 } from 'lucide-react';
import { Candidate, CandidateScore, JobDescription, ThemeMode } from '../types';

interface CandidateLeaderboardProps {
  candidates: Candidate[];
  scores: Record<string, CandidateScore>;
  selectedJob: JobDescription;
  theme: ThemeMode;
  onSelectCandidate: (candidate: Candidate, score: CandidateScore) => void;
  onOpenVectorVisualizer: (candidate: Candidate) => void;
  onDeleteCandidate?: (candidate: Candidate) => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const CandidateLeaderboard: React.FC<CandidateLeaderboardProps> = ({
  candidates,
  scores,
  selectedJob,
  theme,
  onSelectCandidate,
  onOpenVectorVisualizer,
  onDeleteCandidate
}) => {
  const isDark = theme === 'dark';
  const [searchTerm, setSearchTerm] = useState('');
  const [filterTier, setFilterTier] = useState<'all' | 'high'>('all');
  const [sortField, setSortField] = useState<'score' | 'cosine' | 'exp'>('score');

  const cardClass = isDark
    ? 'bg-[#181B20] border-[#2A2E37] text-stone-100'
    : 'bg-white border-stone-200/90 text-stone-900 shadow-[0_1px_2px_rgba(28,25,23,0.04)]';

  const mutedClass = isDark ? 'text-stone-400' : 'text-stone-500';
  const borderClass = isDark ? 'border-[#2A2E37]' : 'border-stone-200/80';

  const sortedCandidates = [...candidates]
    .map((cand) => {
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
      const matchesSearch =
        cand.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        cand.skills.some((s) => s.toLowerCase().includes(searchTerm.toLowerCase()));

      if (!matchesSearch) return false;
      if (filterTier === 'high') return score.overallMatchScore >= 80;
      return true;
    })
    .sort((a, b) => {
      if (sortField === 'cosine') return b.score.cosineSimilarity - a.score.cosineSimilarity;
      if (sortField === 'exp') return b.cand.yearsExperience - a.cand.yearsExperience;
      return b.score.overallMatchScore - a.score.overallMatchScore;
    });

  const cycleSort = () => {
    setSortField((prev) => (prev === 'score' ? 'cosine' : prev === 'cosine' ? 'exp' : 'score'));
  };

  const sortLabel = sortField === 'score' ? 'Fit Score' : sortField === 'cosine' ? 'Similarity' : 'Experience';

  return (
    <section className={`${cardClass} border rounded-lg overflow-hidden transition-colors`}>
      {/* Toolbar */}
      <div className={`px-6 py-4 border-b ${borderClass} flex flex-col md:flex-row md:items-center justify-between gap-3`}>
        <div>
          <div className="flex items-center gap-2.5">
            <h3 className="text-base font-semibold">Candidate Pipeline</h3>
            <span
              className={`text-xs font-medium px-2 py-0.5 rounded-full tabular-nums ${
                isDark ? 'bg-[#262B33] text-stone-300' : 'bg-stone-100 text-stone-600'
              }`}
            >
              {sortedCandidates.length}
            </span>
          </div>
          <p className={`text-xs mt-0.5 ${mutedClass}`}>
            Ranked for <span className="font-medium">{selectedJob.title}</span> by skill match, experience, and semantic similarity.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Search */}
          <div className="relative">
            <input
              type="text"
              placeholder="Search name or skill..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={`text-xs pl-8 pr-3 py-1.5 rounded-md border outline-none w-48 transition-colors ${
                isDark
                  ? 'bg-[#111315] text-stone-200 border-[#303641] focus:border-[#5B8EC9] placeholder:text-stone-500'
                  : 'bg-[#FAFAF8] text-stone-900 border-stone-300 focus:border-[#1E3A5F] placeholder:text-stone-400'
              }`}
            />
            <Search className={`w-3.5 h-3.5 absolute left-2.5 top-2 ${mutedClass}`} />
          </div>

          {/* Sort */}
          <button
            type="button"
            onClick={cycleSort}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${
              isDark
                ? 'bg-[#1E2229] hover:bg-[#262B33] text-stone-200 border-[#303641]'
                : 'bg-white hover:bg-stone-50 text-stone-700 border-stone-300'
            }`}
          >
            <ArrowUpDown className={`w-3.5 h-3.5 ${mutedClass}`} />
            <span>Sort: {sortLabel}</span>
          </button>

          {/* Filter Tier */}
          <div
            className={`inline-flex items-center p-0.5 rounded-md border ${
              isDark ? 'bg-[#13161A] border-[#252932]' : 'bg-[#F3F3F0] border-stone-200'
            }`}
          >
            <button
              type="button"
              onClick={() => setFilterTier('all')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                filterTier === 'all'
                  ? isDark
                    ? 'bg-[#262B33] text-white'
                    : 'bg-white text-stone-900 shadow-sm'
                  : mutedClass
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setFilterTier('high')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                filterTier === 'high'
                  ? isDark
                    ? 'bg-[#262B33] text-emerald-300'
                    : 'bg-white text-emerald-800 shadow-sm'
                  : mutedClass
              }`}
            >
              80%+ Match
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      {sortedCandidates.length === 0 ? (
        <div className={`text-center py-12 text-sm ${mutedClass}`}>
          No candidates match your current filter.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr
                className={`border-b text-[11px] font-medium uppercase tracking-wider ${
                  isDark
                    ? 'bg-[#13161A] border-[#2A2E37] text-stone-400'
                    : 'bg-[#FAFAF8] border-stone-200/80 text-stone-500'
                }`}
              >
                <th className="py-3 pl-6 pr-3 w-12">Rank</th>
                <th className="py-3 px-3">Candidate</th>
                <th className="py-3 px-3">Key Skills</th>
                <th className="py-3 px-3 text-right">Similarity</th>
                <th className="py-3 px-3 text-right">Overall Fit</th>
                <th className="py-3 pl-3 pr-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isDark ? 'divide-[#252932]' : 'divide-stone-200/70'}`}>
              {sortedCandidates.map(({ cand, score }, index) => {
                const isStrong = score.overallMatchScore >= 80;
                const isModerate = score.overallMatchScore >= 60 && score.overallMatchScore < 80;

                const scoreBadgeClass = isStrong
                  ? isDark
                    ? 'bg-emerald-950/50 text-emerald-300 border-emerald-800/70'
                    : 'bg-[#F0FDF4] text-emerald-800 border-emerald-200'
                  : isModerate
                  ? isDark
                    ? 'bg-amber-950/40 text-amber-300 border-amber-800/60'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                  : isDark
                  ? 'bg-[#1E2229] text-stone-300 border-[#303641]'
                  : 'bg-stone-100 text-stone-700 border-stone-200';

                return (
                  <tr
                    key={cand.id}
                    className={`transition-colors ${
                      isDark ? 'hover:bg-[#1D2128]' : 'hover:bg-[#FAFAF8]'
                    }`}
                  >
                    {/* Rank */}
                    <td className={`py-3.5 pl-6 pr-3 text-xs font-medium tabular-nums ${mutedClass}`}>
                      #{index + 1}
                    </td>

                    {/* Candidate */}
                    <td className="py-3.5 px-3">
                      <div className="flex items-center gap-3 min-w-[220px]">
                        <div
                          className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 border ${
                            isDark
                              ? 'bg-[#1E2A38] text-[#9CC0E8] border-[#2F435A]'
                              : 'bg-[#EEF3F8] text-[#1E3A5F] border-[#D6E1EE]'
                          }`}
                        >
                          {getInitials(cand.fullName)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onSelectCandidate(cand, score)}
                              className={`text-sm font-semibold truncate transition-colors ${
                                isDark ? 'hover:text-[#7EB0E6]' : 'hover:text-[#1E3A5F]'
                              }`}
                            >
                              {cand.fullName}
                            </button>
                            {cand.gdriveLink && (
                              <a
                                href={cand.gdriveLink}
                                target="_blank"
                                rel="noreferrer"
                                className={`${mutedClass} ${
                                  isDark ? 'hover:text-stone-200' : 'hover:text-[#1E3A5F]'
                                }`}
                                title="Open Google Drive Resume"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            )}
                          </div>
                          <div className={`text-xs truncate mt-0.5 ${mutedClass}`}>
                            {cand.yearsExperience} yrs · {cand.email}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Skills */}
                    <td className="py-3.5 px-3">
                      <div className="flex flex-wrap gap-1.5 max-w-sm">
                        {cand.skills.slice(0, 4).map((skill, sIdx) => {
                          const isMatched = score.matchedSkills.some(
                            (ms) =>
                              ms.toLowerCase() === skill.toLowerCase() ||
                              skill.toLowerCase().includes(ms.toLowerCase()) ||
                              ms.toLowerCase().includes(skill.toLowerCase())
                          );
                          return (
                            <span
                              key={sIdx}
                              className={`text-[11px] font-medium px-2 py-0.5 rounded border ${
                                isMatched
                                  ? isDark
                                    ? 'bg-[#1E2A38] text-[#9CC0E8] border-[#2F435A]'
                                    : 'bg-[#EEF3F8] text-[#1E3A5F] border-[#C5D4E5]'
                                  : isDark
                                  ? 'bg-[#13161A] text-stone-400 border-[#252932]'
                                  : 'bg-stone-50 text-stone-600 border-stone-200/80'
                              }`}
                            >
                              {skill}
                            </span>
                          );
                        })}
                        {cand.skills.length > 4 && (
                          <span className={`text-[11px] self-center ${mutedClass}`}>
                            +{cand.skills.length - 4}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Cosine Similarity */}
                    <td className="py-3.5 px-3 text-right">
                      <span
                        className={`text-xs font-mono tabular-nums ${
                          isDark ? 'text-stone-300' : 'text-stone-700'
                        }`}
                      >
                        {score.cosineSimilarity.toFixed(3)}
                      </span>
                    </td>

                    {/* Overall Fit */}
                    <td className="py-3.5 px-3 text-right">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border tabular-nums ${scoreBadgeClass}`}
                      >
                        {score.overallMatchScore}%
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 pl-3 pr-6 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenVectorVisualizer(cand)}
                          className={`p-1.5 rounded-md border transition-colors ${
                            isDark
                              ? 'bg-[#1E2229] hover:bg-[#262B33] text-stone-300 border-[#303641]'
                              : 'bg-white hover:bg-stone-50 text-stone-600 border-stone-200'
                          }`}
                          title="Inspect Vector Similarity"
                        >
                          <Database className="w-3.5 h-3.5" />
                        </button>

                        {onDeleteCandidate && (
                          <button
                            type="button"
                            onClick={() => onDeleteCandidate(cand)}
                            className={`p-1.5 rounded-md border transition-colors ${
                              isDark
                                ? 'bg-[#1E2229] hover:bg-rose-950/50 text-stone-400 hover:text-rose-300 border-[#303641]'
                                : 'bg-white hover:bg-rose-50 text-stone-400 hover:text-rose-700 border-stone-200'
                            }`}
                            title="Remove Candidate"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onSelectCandidate(cand, score)}
                          className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                            isDark
                              ? 'bg-[#2C5282] hover:bg-[#23436B] text-white border-[#2C5282]'
                              : 'bg-[#1E3A5F] hover:bg-[#162D4A] text-white border-[#1E3A5F]'
                          }`}
                        >
                          Review
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
