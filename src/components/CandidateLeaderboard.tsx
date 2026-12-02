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
    ? 'bg-[#111113] border-zinc-800/90 text-zinc-100'
    : 'bg-white border-zinc-200/90 text-zinc-950 shadow-[0_1px_2px_rgba(0,0,0,0.04)]';

  const mutedClass = isDark ? 'text-zinc-400' : 'text-zinc-500';
  const borderClass = isDark ? 'border-zinc-800' : 'border-zinc-200/80';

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
    <section className={`${cardClass} border rounded-xl overflow-hidden transition-colors`}>
      {/* Toolbar */}
      <div className={`px-6 py-4 border-b ${borderClass} flex flex-col md:flex-row md:items-center justify-between gap-3`}>
        <div>
          <div className="flex items-center gap-2.5">
            <h3 className="text-base font-semibold">Candidate Pipeline</h3>
            <span
              className={`text-xs font-medium px-2 py-0.5 rounded-full tabular-nums ${
                isDark ? 'bg-zinc-800 text-zinc-300' : 'bg-zinc-100 text-zinc-600'
              }`}
            >
              {sortedCandidates.length}
            </span>
          </div>
          <p className={`text-xs mt-0.5 ${mutedClass}`}>
            Ranked for <span className={`font-medium ${isDark ? 'text-zinc-200' : 'text-zinc-800'}`}>{selectedJob.title}</span> by semantic skill alignment, experience, and vector similarity.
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
              className={`text-xs pl-8 pr-3 py-1.5 rounded-lg border outline-none w-48 transition-colors ${
                isDark
                  ? 'bg-[#09090B] text-zinc-200 border-zinc-800 focus:border-blue-500 placeholder:text-zinc-500'
                  : 'bg-zinc-50 text-zinc-950 border-zinc-300 focus:border-blue-600 placeholder:text-zinc-400'
              }`}
            />
            <Search className={`w-3.5 h-3.5 absolute left-2.5 top-2 ${mutedClass}`} />
          </div>

          {/* Sort */}
          <button
            type="button"
            onClick={cycleSort}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
              isDark
                ? 'bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border-zinc-800'
                : 'bg-white hover:bg-zinc-50 text-zinc-700 border-zinc-300'
            }`}
          >
            <ArrowUpDown className={`w-3.5 h-3.5 ${mutedClass}`} />
            <span>Sort: {sortLabel}</span>
          </button>

          {/* Filter Tier */}
          <div
            className={`inline-flex items-center p-0.5 rounded-lg border ${
              isDark ? 'bg-zinc-900 border-zinc-800' : 'bg-zinc-100 border-zinc-200'
            }`}
          >
            <button
              type="button"
              onClick={() => setFilterTier('all')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                filterTier === 'all'
                  ? isDark
                    ? 'bg-zinc-800 text-white'
                    : 'bg-white text-zinc-950 shadow-sm'
                  : mutedClass
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setFilterTier('high')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                filterTier === 'high'
                  ? isDark
                    ? 'bg-zinc-800 text-emerald-400'
                    : 'bg-white text-emerald-700 shadow-sm'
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
                    ? 'bg-[#16161A] border-zinc-800 text-zinc-400'
                    : 'bg-zinc-50 border-zinc-200/80 text-zinc-500'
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
            <tbody className={`divide-y ${isDark ? 'divide-zinc-800/80' : 'divide-zinc-200/70'}`}>
              {sortedCandidates.map(({ cand, score }, index) => {
                const isStrong = score.overallMatchScore >= 80;
                const isModerate = score.overallMatchScore >= 60 && score.overallMatchScore < 80;

                const scoreBadgeClass = isStrong
                  ? isDark
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : isModerate
                  ? isDark
                    ? 'bg-amber-500/10 text-amber-400 border-amber-500/25'
                    : 'bg-amber-50 text-amber-700 border-amber-200'
                  : isDark
                  ? 'bg-zinc-800 text-zinc-300 border-zinc-700'
                  : 'bg-zinc-100 text-zinc-700 border-zinc-200';

                return (
                  <tr
                    key={cand.id}
                    className={`transition-colors ${
                      isDark ? 'hover:bg-zinc-900/60' : 'hover:bg-zinc-50/90'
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
                              ? 'bg-zinc-800 text-zinc-200 border-zinc-700'
                              : 'bg-zinc-100 text-zinc-800 border-zinc-200'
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
                                isDark ? 'hover:text-blue-400' : 'hover:text-blue-600'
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
                                  isDark ? 'hover:text-zinc-200' : 'hover:text-zinc-900'
                                }`}
                                title="Open Google Drive Resume"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            )}
                          </div>
                          <div className={`text-xs truncate mt-0.5 ${mutedClass}`}>
                            {cand.yearsExperience} yrs · {cand.email || 'No email'}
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
                              className={`text-[11px] font-medium px-2 py-0.5 rounded-md border ${
                                isMatched
                                  ? isDark
                                    ? 'bg-blue-500/10 text-blue-400 border-blue-500/25'
                                    : 'bg-blue-50 text-blue-700 border-blue-200/80'
                                  : isDark
                                  ? 'bg-zinc-900 text-zinc-400 border-zinc-800'
                                  : 'bg-zinc-50 text-zinc-600 border-zinc-200/80'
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
                          isDark ? 'text-zinc-300' : 'text-zinc-700'
                        }`}
                      >
                        {score.cosineSimilarity.toFixed(3)}
                      </span>
                    </td>

                    {/* Overall Fit */}
                    <td className="py-3.5 px-3 text-right">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border tabular-nums ${scoreBadgeClass}`}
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
                          className={`p-1.5 rounded-lg border transition-colors ${
                            isDark
                              ? 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border-zinc-800'
                              : 'bg-white hover:bg-zinc-50 text-zinc-600 border-zinc-200'
                          }`}
                          title="Inspect Vector Similarity"
                        >
                          <Database className="w-3.5 h-3.5" />
                        </button>

                        {onDeleteCandidate && (
                          <button
                            type="button"
                            onClick={() => onDeleteCandidate(cand)}
                            className={`p-1.5 rounded-lg border transition-colors ${
                              isDark
                                ? 'bg-zinc-900 hover:bg-rose-500/15 text-zinc-400 hover:text-rose-400 border-zinc-800'
                                : 'bg-white hover:bg-rose-50 text-zinc-400 hover:text-rose-600 border-zinc-200'
                            }`}
                            title="Remove Candidate"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onSelectCandidate(cand, score)}
                          className="px-3 py-1.5 rounded-lg text-xs font-medium text-white bg-blue-600 hover:bg-blue-500 transition-colors"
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
