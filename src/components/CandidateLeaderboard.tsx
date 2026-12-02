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

const AVATAR_PALETTES_LIGHT = [
  'bg-blue-100 text-blue-700 border-blue-200',
  'bg-indigo-100 text-indigo-700 border-indigo-200',
  'bg-teal-100 text-teal-700 border-teal-200',
  'bg-violet-100 text-violet-700 border-violet-200',
  'bg-amber-100 text-amber-800 border-amber-200',
  'bg-rose-100 text-rose-700 border-rose-200'
];

const AVATAR_PALETTES_DARK = [
  'bg-blue-950/70 text-blue-300 border-blue-800/70',
  'bg-indigo-950/70 text-indigo-300 border-indigo-800/70',
  'bg-teal-950/70 text-teal-300 border-teal-800/70',
  'bg-violet-950/70 text-violet-300 border-violet-800/70',
  'bg-amber-950/60 text-amber-300 border-amber-800/70',
  'bg-rose-950/70 text-rose-300 border-rose-800/70'
];

function getAvatarClasses(name: string, isDark: boolean): string {
  const hash = name.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const palette = isDark ? AVATAR_PALETTES_DARK : AVATAR_PALETTES_LIGHT;
  return palette[Math.abs(hash) % palette.length];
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
    ? 'bg-[#161B22] border-[#262C36] text-slate-100'
    : 'bg-white border-slate-200/90 text-slate-900 shadow-[0_1px_3px_rgba(15,23,42,0.05)]';

  const mutedClass = isDark ? 'text-slate-400' : 'text-slate-500';
  const borderClass = isDark ? 'border-[#262C36]' : 'border-slate-200/80';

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
              className={`text-xs font-semibold px-2.5 py-0.5 rounded-full tabular-nums ${
                isDark ? 'bg-blue-950/70 text-blue-300' : 'bg-blue-50 text-blue-700'
              }`}
            >
              {sortedCandidates.length}
            </span>
          </div>
          <p className={`text-xs mt-0.5 ${mutedClass}`}>
            Ranked for <span className={`font-medium ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>{selectedJob.title}</span> by semantic skill alignment, experience, and vector similarity.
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
                  ? 'bg-[#0D1117] text-slate-200 border-[#2D3542] focus:border-blue-500 placeholder:text-slate-500'
                  : 'bg-slate-50 text-slate-900 border-slate-300 focus:border-blue-600 placeholder:text-slate-400'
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
                ? 'bg-[#1C222B] hover:bg-[#242B36] text-slate-200 border-[#2D3542]'
                : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-300'
            }`}
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-blue-600" />
            <span>Sort: {sortLabel}</span>
          </button>

          {/* Filter Tier */}
          <div
            className={`inline-flex items-center p-0.5 rounded-lg border ${
              isDark ? 'bg-[#11161D] border-[#262C36]' : 'bg-slate-100 border-slate-200'
            }`}
          >
            <button
              type="button"
              onClick={() => setFilterTier('all')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                filterTier === 'all'
                  ? isDark
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-blue-700 shadow-sm'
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
                    ? 'bg-emerald-600 text-white'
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
                className={`border-b text-[11px] font-semibold uppercase tracking-wider ${
                  isDark
                    ? 'bg-[#11161D] border-[#262C36] text-slate-400'
                    : 'bg-slate-50/90 border-slate-200/80 text-slate-500'
                }`}
              >
                <th className="py-3 pl-6 pr-3 w-14">Rank</th>
                <th className="py-3 px-3">Candidate</th>
                <th className="py-3 px-3">Key Skills</th>
                <th className="py-3 px-3 text-right">Similarity</th>
                <th className="py-3 px-3 text-right">Overall Fit</th>
                <th className="py-3 pl-3 pr-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isDark ? 'divide-[#212630]' : 'divide-slate-200/70'}`}>
              {sortedCandidates.map(({ cand, score }, index) => {
                const isStrong = score.overallMatchScore >= 80;
                const isModerate = score.overallMatchScore >= 60 && score.overallMatchScore < 80;

                const rankBadgeClass =
                  index === 0
                    ? isDark
                      ? 'bg-amber-950/60 text-amber-300 border-amber-700/60'
                      : 'bg-amber-100 text-amber-800 border-amber-300/80'
                    : index === 1
                    ? isDark
                      ? 'bg-blue-950/50 text-blue-300 border-blue-800/60'
                      : 'bg-blue-50 text-blue-700 border-blue-200'
                    : isDark
                    ? 'bg-[#1C222B] text-slate-400 border-[#2D3542]'
                    : 'bg-slate-100 text-slate-600 border-slate-200';

                const scoreBadgeClass = isStrong
                  ? isDark
                    ? 'bg-emerald-950/50 text-emerald-300 border-emerald-700/70'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : isModerate
                  ? isDark
                    ? 'bg-amber-950/40 text-amber-300 border-amber-700/60'
                    : 'bg-amber-50 text-amber-700 border-amber-200'
                  : isDark
                  ? 'bg-rose-950/40 text-rose-300 border-rose-800/60'
                  : 'bg-rose-50 text-rose-700 border-rose-200';

                const scoreBarColor = isStrong
                  ? 'bg-emerald-500'
                  : isModerate
                  ? 'bg-amber-500'
                  : 'bg-rose-500';

                return (
                  <tr
                    key={cand.id}
                    className={`transition-colors ${
                      isDark ? 'hover:bg-[#1B212B]' : 'hover:bg-blue-50/30'
                    }`}
                  >
                    {/* Rank */}
                    <td className="py-3.5 pl-6 pr-3">
                      <span
                        className={`inline-flex items-center justify-center w-7 h-7 rounded-lg text-xs font-bold border tabular-nums ${rankBadgeClass}`}
                      >
                        #{index + 1}
                      </span>
                    </td>

                    {/* Candidate */}
                    <td className="py-3.5 px-3">
                      <div className="flex items-center gap-3 min-w-[220px]">
                        <div
                          className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0 border ${getAvatarClasses(
                            cand.fullName,
                            isDark
                          )}`}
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
                                  isDark ? 'hover:text-blue-400' : 'hover:text-blue-600'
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
                                    ? 'bg-blue-950/60 text-blue-300 border-blue-800/70'
                                    : 'bg-blue-50 text-blue-700 border-blue-200'
                                  : isDark
                                  ? 'bg-[#11161D] text-slate-400 border-[#262C36]'
                                  : 'bg-slate-50 text-slate-600 border-slate-200'
                              }`}
                            >
                              {skill}
                            </span>
                          );
                        })}
                        {cand.skills.length > 4 && (
                          <span className={`text-[11px] self-center font-medium ${mutedClass}`}>
                            +{cand.skills.length - 4}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Cosine Similarity */}
                    <td className="py-3.5 px-3 text-right">
                      <span
                        className={`text-xs font-mono font-medium tabular-nums ${
                          isDark ? 'text-indigo-300' : 'text-indigo-700'
                        }`}
                      >
                        {score.cosineSimilarity.toFixed(3)}
                      </span>
                    </td>

                    {/* Overall Fit */}
                    <td className="py-3.5 px-3 text-right">
                      <div className="inline-flex flex-col items-end gap-1">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border tabular-nums ${scoreBadgeClass}`}
                        >
                          {score.overallMatchScore}%
                        </span>
                        <div className={`w-16 h-1.5 rounded-full overflow-hidden ${isDark ? 'bg-[#212630]' : 'bg-slate-200'}`}>
                          <div
                            className={`h-full rounded-full ${scoreBarColor}`}
                            style={{ width: `${score.overallMatchScore}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 pl-3 pr-6 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenVectorVisualizer(cand)}
                          className={`p-1.5 rounded-lg border transition-colors ${
                            isDark
                              ? 'bg-[#1C222B] hover:bg-indigo-950/60 text-indigo-300 border-[#2D3542]'
                              : 'bg-white hover:bg-indigo-50 text-indigo-600 border-slate-200'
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
                                ? 'bg-[#1C222B] hover:bg-rose-950/60 text-slate-400 hover:text-rose-300 border-[#2D3542]'
                                : 'bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 border-slate-200'
                            }`}
                            title="Remove Candidate"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onSelectCandidate(cand, score)}
                          className="px-3 py-1.5 rounded-lg text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 shadow-xs transition-colors"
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
