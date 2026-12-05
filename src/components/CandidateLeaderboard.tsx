import React, { useState } from 'react';
import { ExternalLink, Search, Database, ArrowUpDown, Trash2, Lock } from 'lucide-react';
import { Candidate, CandidateScore, JobDescription, ThemeMode } from '../types';
import { termAppearsInText } from '../services/vectorEngine';

interface CandidateLeaderboardProps {
  candidates: Candidate[];
  scores: Record<string, CandidateScore>;
  selectedJob: JobDescription;
  ownedCandidateIds: string[];
  theme?: ThemeMode;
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
  ownedCandidateIds,
  onSelectCandidate,
  onOpenVectorVisualizer,
  onDeleteCandidate
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterTier, setFilterTier] = useState<'all' | 'high'>('all');
  const [sortField, setSortField] = useState<'score' | 'cosine' | 'exp'>('score');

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
    <section className="bg-surface-card border border-line rounded-lg shadow-sm overflow-hidden transition-colors">
      {/* Toolbar */}
      <div className="px-4 sm:px-6 py-4 border-b border-line flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h3 className="text-base font-semibold text-ink-primary">Candidate Pipeline</h3>
            <span className="text-xs font-medium px-2 py-0.5 rounded-full tabular-nums bg-surface-secondary border border-line text-ink-secondary">
              {sortedCandidates.length}
            </span>
          </div>
          <p className="text-xs mt-0.5 text-ink-secondary">
            Ranked for <span className="font-medium text-ink-primary">{selectedJob.title}</span> by semantic skill alignment, experience, and vector similarity.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap w-full md:w-auto">
          {/* Search */}
          <div className="relative w-full sm:w-48">
            <input
              type="text"
              placeholder="Search name or skill..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="text-xs pl-8 pr-3 py-1.5 rounded-md border border-line bg-surface-input text-ink-primary focus:border-accent-teal placeholder:text-ink-secondary/60 outline-none w-full transition-colors"
            />
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-ink-secondary" />
          </div>

          {/* Sort */}
          <button
            type="button"
            onClick={cycleSort}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-line bg-transparent hover:bg-surface-secondary text-ink-primary transition-colors"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-ink-secondary" />
            <span>Sort: {sortLabel}</span>
          </button>

          {/* Filter Tier */}
          <div className="inline-flex items-center p-0.5 rounded-md border border-line bg-surface-secondary">
            <button
              type="button"
              onClick={() => setFilterTier('all')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                filterTier === 'all'
                  ? 'bg-accent-teal text-white'
                  : 'text-ink-secondary hover:text-ink-primary'
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setFilterTier('high')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                filterTier === 'high'
                  ? 'bg-accent-sage/20 text-accent-sage font-semibold'
                  : 'text-ink-secondary hover:text-ink-primary'
              }`}
            >
              80%+ Match
            </button>
          </div>
        </div>
      </div>

      {/* Table (Desktop) + Stacked Cards (Mobile) */}
      {sortedCandidates.length === 0 ? (
        <div className="text-center py-12 text-sm text-ink-secondary">
          No candidates match your current filter.
        </div>
      ) : (
        <>
          {/* Mobile Card Layout */}
          <div className="md:hidden divide-y divide-line">
            {sortedCandidates.map(({ cand, score }, index) => {
              const isOwned = ownedCandidateIds.includes(cand.id);
              const isStrong = score.overallMatchScore >= 80;
              const isModerate = score.overallMatchScore >= 60 && score.overallMatchScore < 80;

              const scoreBadgeClass = isStrong
                ? 'bg-accent-sage/15 text-accent-sage border-accent-sage/35'
                : isModerate
                ? 'bg-accent-amber/15 text-accent-amber border-accent-amber/35'
                : 'bg-surface-secondary text-ink-secondary border-line';

              return (
                <div key={cand.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 border border-line bg-surface-secondary text-ink-primary">
                        {getInitials(cand.fullName)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[11px] font-mono text-ink-secondary">#{index + 1}</span>
                          <button
                            type="button"
                            onClick={() => onSelectCandidate(cand, score)}
                            className="text-sm font-semibold text-ink-primary hover:text-accent-sage truncate text-left"
                          >
                            {cand.fullName}
                          </button>
                          {isOwned ? (
                            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded border border-accent-sage/40 bg-accent-sage/15 text-accent-sage shrink-0">
                              Your Resume
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-medium px-1.5 py-0.5 rounded border border-line bg-surface-secondary text-ink-secondary shrink-0">
                              <Lock className="w-2.5 h-2.5" />
                              <span>Peer</span>
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] truncate text-ink-secondary mt-0.5">
                          {isOwned
                            ? `${cand.yearsExperience} yrs · ${cand.email || 'No email'}`
                            : 'Benchmark profile · Contact hidden'}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col items-end shrink-0">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border tabular-nums ${scoreBadgeClass}`}
                      >
                        {score.overallMatchScore}%
                      </span>
                      <span className="text-[10px] font-mono text-ink-secondary mt-1">
                        sim {score.cosineSimilarity.toFixed(3)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {cand.skills.slice(0, 4).map((skill, sIdx) => {
                      const skillLower = skill.toLowerCase();
                      const isMatched =
                        score.matchedSkills.some(
                          (ms) =>
                            ms.toLowerCase() === skillLower ||
                            termAppearsInText(ms.toLowerCase(), skillLower) ||
                            termAppearsInText(skillLower, ms.toLowerCase())
                        ) ||
                        Boolean(
                          score.skillMatchDetails?.some(
                            (d) => d.matched && termAppearsInText(d.evidence.toLowerCase(), skillLower)
                          )
                        );
                      return (
                        <span
                          key={sIdx}
                          className={`text-[11px] font-medium px-2 py-0.5 rounded border ${
                            isMatched
                              ? 'bg-[#336CA3]/28 text-[#C6DEF4] border-[#5B8EC2]/45'
                              : 'bg-surface-secondary text-ink-secondary border-line'
                          }`}
                        >
                          {skill}
                        </span>
                      );
                    })}
                    {cand.skills.length > 4 && (
                      <span className="text-[11px] self-center text-ink-secondary">
                        +{cand.skills.length - 4}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onOpenVectorVisualizer(cand)}
                        className="p-2 rounded-md border border-line bg-transparent hover:bg-surface-secondary text-ink-secondary hover:text-ink-primary transition-colors"
                        title="Inspect Vector Similarity"
                      >
                        <Database className="w-3.5 h-3.5" />
                      </button>

                      {isOwned && onDeleteCandidate && (
                        <button
                          type="button"
                          onClick={() => onDeleteCandidate(cand)}
                          className="p-2 rounded-md border border-line bg-transparent text-ink-secondary hover:text-accent-danger hover:border-accent-danger/50 hover:bg-accent-danger/10 transition-colors"
                          title="Remove Your Resume"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectCandidate(cand, score)}
                      className={`flex-1 sm:flex-initial px-3.5 py-2 rounded-md text-xs font-medium text-center transition-colors ${
                        isOwned
                          ? 'text-white bg-accent-teal hover:bg-accent-tealHover'
                          : 'text-ink-primary border border-line bg-surface-secondary hover:bg-surface-nav'
                      }`}
                    >
                      {isOwned ? 'Review' : 'View Benchmark'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table Layout */}
          <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-line bg-surface-nav text-[11px] font-medium uppercase tracking-wider text-ink-secondary">
                <th className="py-3 pl-6 pr-3 w-12">Rank</th>
                <th className="py-3 px-3">Candidate</th>
                <th className="py-3 px-3">Key Skills</th>
                <th className="py-3 px-3 text-right">Similarity</th>
                <th className="py-3 px-3 text-right">Overall Fit</th>
                <th className="py-3 pl-3 pr-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {sortedCandidates.map(({ cand, score }, index) => {
                const isOwned = ownedCandidateIds.includes(cand.id);
                const isStrong = score.overallMatchScore >= 80;
                const isModerate = score.overallMatchScore >= 60 && score.overallMatchScore < 80;

                const scoreBadgeClass = isStrong
                  ? 'bg-accent-sage/15 text-accent-sage border-accent-sage/35'
                  : isModerate
                  ? 'bg-accent-amber/15 text-accent-amber border-accent-amber/35'
                  : 'bg-surface-secondary text-ink-secondary border-line';

                return (
                  <tr key={cand.id} className="transition-colors hover:bg-surface-secondary/80">
                    {/* Rank */}
                    <td className="py-3.5 pl-6 pr-3 text-xs font-medium tabular-nums text-ink-secondary">
                      #{index + 1}
                    </td>

                    {/* Candidate */}
                    <td className="py-3.5 px-3">
                      <div className="flex items-center gap-3 min-w-[220px]">
                        <div className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 border border-line bg-surface-secondary text-ink-primary">
                          {getInitials(cand.fullName)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onSelectCandidate(cand, score)}
                              className="text-sm font-semibold text-ink-primary hover:text-accent-sage truncate transition-colors"
                            >
                              {cand.fullName}
                            </button>
                            {isOwned ? (
                              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded border border-accent-sage/40 bg-accent-sage/15 text-accent-sage shrink-0">
                                Your Resume
                              </span>
                            ) : (
                              <span
                                className="inline-flex items-center gap-0.5 text-[10px] font-medium px-1.5 py-0.5 rounded border border-line bg-surface-secondary text-ink-secondary shrink-0"
                                title="Personal details hidden — benchmark view only"
                              >
                                <Lock className="w-2.5 h-2.5" />
                                <span>Peer</span>
                              </span>
                            )}
                            {isOwned && cand.gdriveLink && (
                              <a
                                href={cand.gdriveLink}
                                target="_blank"
                                rel="noreferrer"
                                className="text-ink-secondary hover:text-ink-primary"
                                title="Open Google Drive Resume"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            )}
                          </div>
                          <div className="text-xs truncate mt-0.5 text-ink-secondary">
                            {isOwned
                              ? `${cand.yearsExperience} yrs · ${cand.email || 'No email'}`
                              : 'Benchmark profile · Contact hidden'}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Skills */}
                    <td className="py-3.5 px-3">
                      <div className="flex flex-wrap gap-1.5 max-w-sm">
                        {cand.skills.slice(0, 4).map((skill, sIdx) => {
                          const skillLower = skill.toLowerCase();
                          const isMatched =
                            score.matchedSkills.some(
                              (ms) =>
                                ms.toLowerCase() === skillLower ||
                                termAppearsInText(ms.toLowerCase(), skillLower) ||
                                termAppearsInText(skillLower, ms.toLowerCase())
                            ) ||
                            Boolean(
                              score.skillMatchDetails?.some(
                                (d) => d.matched && termAppearsInText(d.evidence.toLowerCase(), skillLower)
                              )
                            );
                          return (
                            <span
                              key={sIdx}
                              className={`text-[11px] font-medium px-2 py-0.5 rounded border ${
                                isMatched
                                  ? 'bg-[#336CA3]/28 text-[#C6DEF4] border-[#5B8EC2]/45 font-medium'
                                  : 'bg-surface-secondary text-ink-secondary border-line'
                              }`}
                            >
                              {skill}
                            </span>
                          );
                        })}
                        {cand.skills.length > 4 && (
                          <span className="text-[11px] self-center text-ink-secondary">
                            +{cand.skills.length - 4}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Cosine Similarity */}
                    <td className="py-3.5 px-3 text-right">
                      <span className="text-xs font-mono tabular-nums text-ink-secondary">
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
                          className="p-1.5 rounded-md border border-line bg-transparent hover:bg-surface-secondary text-ink-secondary hover:text-ink-primary transition-colors"
                          title="Inspect Vector Similarity"
                        >
                          <Database className="w-3.5 h-3.5" />
                        </button>

                        {isOwned && onDeleteCandidate && (
                          <button
                            type="button"
                            onClick={() => onDeleteCandidate(cand)}
                            className="p-1.5 rounded-md border border-line bg-transparent text-ink-secondary hover:text-accent-danger hover:border-accent-danger/50 hover:bg-accent-danger/10 transition-colors"
                            title="Remove Your Resume"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onSelectCandidate(cand, score)}
                          className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                            isOwned
                              ? 'text-white bg-accent-teal hover:bg-accent-tealHover'
                              : 'text-ink-primary border border-line bg-surface-secondary hover:bg-surface-nav'
                          }`}
                        >
                          {isOwned ? 'Review' : 'View Benchmark'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        </>
      )}
    </section>
  );
};
