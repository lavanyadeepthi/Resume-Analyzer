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
  'bg-[#FDE4D2] text-[#B84323] border-[#F7C7A8]',
  'bg-[#D3F0EF] text-[#0F5E59] border-[#A7DFDC]',
  'bg-[#E8DFFD] text-[#5B21B6] border-[#D2C2FA]',
  'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]',
  'bg-[#FCE7F3] text-[#BE185D] border-[#FBCFE8]',
  'bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]'
];

const AVATAR_PALETTES_DARK = [
  'bg-orange-950/70 text-orange-300 border-orange-800/70',
  'bg-teal-950/70 text-teal-300 border-teal-800/70',
  'bg-violet-950/70 text-violet-300 border-violet-800/70',
  'bg-amber-950/60 text-amber-300 border-amber-800/70',
  'bg-pink-950/70 text-pink-300 border-pink-800/70',
  'bg-emerald-950/70 text-emerald-300 border-emerald-800/70'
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
    ? 'bg-[#171B1E] border-[#293036] text-stone-100'
    : 'bg-white border-[#E6DFD3] text-stone-900 shadow-[0_2px_10px_rgba(28,25,23,0.04)]';

  const mutedClass = isDark ? 'text-stone-400' : 'text-stone-500';
  const borderClass = isDark ? 'border-[#293036]' : 'border-[#EAE3D7]';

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
    <section className={`${cardClass} border rounded-2xl overflow-hidden transition-colors`}>
      {/* Toolbar */}
      <div className={`px-6 py-4 border-b ${borderClass} flex flex-col md:flex-row md:items-center justify-between gap-3`}>
        <div>
          <div className="flex items-center gap-2.5">
            <h3 className="text-base font-bold">Candidate Pipeline</h3>
            <span
              className={`text-xs font-semibold px-2.5 py-0.5 rounded-full tabular-nums ${
                isDark ? 'bg-teal-950/70 text-teal-300' : 'bg-[#D3F0EF] text-[#0F5E59]'
              }`}
            >
              {sortedCandidates.length}
            </span>
          </div>
          <p className={`text-xs mt-0.5 ${mutedClass}`}>
            Ranked for <span className={`font-semibold ${isDark ? 'text-stone-200' : 'text-stone-700'}`}>{selectedJob.title}</span> by semantic skill alignment, experience, and vector similarity.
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
              className={`text-xs pl-8 pr-3 py-1.5 rounded-xl border outline-none w-48 transition-colors ${
                isDark
                  ? 'bg-[#111417] text-stone-200 border-[#303840] focus:border-teal-500 placeholder:text-stone-500'
                  : 'bg-[#FAF7F2] text-stone-900 border-[#D8CFC2] focus:border-[#0F766E] placeholder:text-stone-400'
              }`}
            />
            <Search className={`w-3.5 h-3.5 absolute left-2.5 top-2 ${mutedClass}`} />
          </div>

          {/* Sort */}
          <button
            type="button"
            onClick={cycleSort}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl border transition-colors ${
              isDark
                ? 'bg-[#22282D] hover:bg-[#2A3238] text-stone-200 border-[#323B42]'
                : 'bg-white hover:bg-[#FAF7F2] text-stone-700 border-[#D8CFC2]'
            }`}
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-[#0F766E]" />
            <span>Sort: {sortLabel}</span>
          </button>

          {/* Filter Tier */}
          <div
            className={`inline-flex items-center p-0.5 rounded-xl border ${
              isDark ? 'bg-[#111417] border-[#293036]' : 'bg-[#F3EFE8] border-[#E4DDD1]'
            }`}
          >
            <button
              type="button"
              onClick={() => setFilterTier('all')}
              className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors ${
                filterTier === 'all'
                  ? isDark
                    ? 'bg-[#0F766E] text-white'
                    : 'bg-white text-[#0F4C5C] font-semibold shadow-xs'
                  : mutedClass
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setFilterTier('high')}
              className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors ${
                filterTier === 'high'
                  ? isDark
                    ? 'bg-emerald-700 text-white'
                    : 'bg-white text-[#047857] font-semibold shadow-xs'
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
                    ? 'bg-[#121619] border-[#293036] text-stone-400'
                    : 'bg-[#F8F5EF] border-[#EAE3D7] text-stone-500'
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
            <tbody className={`divide-y ${isDark ? 'divide-[#23292E]' : 'divide-[#EFEAE1]'}`}>
              {sortedCandidates.map(({ cand, score }, index) => {
                const isStrong = score.overallMatchScore >= 80;
                const isModerate = score.overallMatchScore >= 60 && score.overallMatchScore < 80;

                const rankBadgeClass =
                  index === 0
                    ? isDark
                      ? 'bg-amber-950/60 text-amber-300 border-amber-700/60'
                      : 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]'
                    : index === 1
                    ? isDark
                      ? 'bg-teal-950/50 text-teal-300 border-teal-800/60'
                      : 'bg-[#ECF8F8] text-[#0F766E] border-[#BCE6E5]'
                    : isDark
                    ? 'bg-[#22282D] text-stone-400 border-[#323B42]'
                    : 'bg-[#F5F1EB] text-stone-600 border-[#E5DEC9]';

                const scoreBadgeClass = isStrong
                  ? isDark
                    ? 'bg-emerald-950/50 text-emerald-300 border-emerald-700/70'
                    : 'bg-[#ECFDF3] text-[#047857] border-[#B7F0CE]'
                  : isModerate
                  ? isDark
                    ? 'bg-amber-950/40 text-amber-300 border-amber-700/60'
                    : 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]'
                  : isDark
                  ? 'bg-rose-950/40 text-rose-300 border-rose-800/60'
                  : 'bg-[#FFF1F2] text-[#BE123C] border-[#FECDD3]';

                const scoreBarColor = isStrong
                  ? 'bg-[#10B981]'
                  : isModerate
                  ? 'bg-[#F59E0B]'
                  : 'bg-[#F43F5E]';

                return (
                  <tr
                    key={cand.id}
                    className={`transition-colors ${
                      isDark ? 'hover:bg-[#1D2226]' : 'hover:bg-[#FFF9F2]'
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
                                isDark ? 'hover:text-teal-300' : 'hover:text-[#0F766E]'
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
                                  isDark ? 'hover:text-teal-300' : 'hover:text-[#0F766E]'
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
                                    ? 'bg-teal-950/60 text-teal-200 border-teal-800/70'
                                    : 'bg-[#E6F6F5] text-[#0F5E59] border-[#B6E4E1]'
                                  : isDark
                                  ? 'bg-[#111417] text-stone-400 border-[#293036]'
                                  : 'bg-[#FAF7F2] text-stone-600 border-[#E7E0D4]'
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
                        className={`text-xs font-mono font-semibold tabular-nums ${
                          isDark ? 'text-violet-300' : 'text-[#6D28D9]'
                        }`}
                      >
                        {score.cosineSimilarity.toFixed(3)}
                      </span>
                    </td>

                    {/* Overall Fit */}
                    <td className="py-3.5 px-3 text-right">
                      <div className="inline-flex flex-col items-end gap-1">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border tabular-nums ${scoreBadgeClass}`}
                        >
                          {score.overallMatchScore}%
                        </span>
                        <div className={`w-16 h-1.5 rounded-full overflow-hidden ${isDark ? 'bg-[#262D33]' : 'bg-[#ECE6DC]'}`}>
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
                              ? 'bg-[#22282D] hover:bg-violet-950/60 text-violet-300 border-[#323B42]'
                              : 'bg-white hover:bg-[#F5F1FE] text-[#6D28D9] border-[#E4DDD1]'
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
                                ? 'bg-[#22282D] hover:bg-rose-950/60 text-stone-400 hover:text-rose-300 border-[#323B42]'
                                : 'bg-white hover:bg-[#FFF1F2] text-stone-400 hover:text-[#E11D48] border-[#E4DDD1]'
                            }`}
                            title="Remove Candidate"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onSelectCandidate(cand, score)}
                          className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0D625B] shadow-xs transition-colors"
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
