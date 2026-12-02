import React, { useState } from 'react';
import {
  X,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  ExternalLink,
  Download,
  Building2,
  GraduationCap,
  Loader2,
  RefreshCw
} from 'lucide-react';
import {
  ApiSettings,
  Candidate,
  CandidateScore,
  JobDescription,
  SkillMatchDetail,
  ThemeMode
} from '../types';
import { analyzeResumeWithOpenRouter } from '../services/openRouterService';

interface CandidateDetailModalProps {
  candidate: Candidate;
  score: CandidateScore;
  job: JobDescription;
  theme: ThemeMode;
  apiSettings: ApiSettings;
  onSaveAiEvaluation: (result: {
    rationale: string;
    questions: string[];
    matchedSkills?: string[];
    missingSkills?: string[];
    skillMatchDetails?: SkillMatchDetail[];
  }) => Promise<void> | void;
  onClose: () => void;
}

export const CandidateDetailModal: React.FC<CandidateDetailModalProps> = ({
  candidate,
  score,
  job,
  theme,
  apiSettings,
  onSaveAiEvaluation,
  onClose
}) => {
  const isDark = theme === 'dark';
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiSource, setAiSource] = useState<'openrouter' | 'fallback' | null>(null);
  const [aiWarning, setAiWarning] = useState<string | null>(null);

  const modalClass = isDark
    ? 'bg-[#171B1E] border-[#293036] text-stone-100'
    : 'bg-white border-[#E6DFD3] text-stone-900';
  const insetClass = isDark
    ? 'bg-[#111417] border-[#293036]'
    : 'bg-[#FAF7F2] border-[#EAE3D7]';
  const mutedClass = isDark ? 'text-stone-400' : 'text-stone-500';
  const borderClass = isDark ? 'border-[#293036]' : 'border-[#EAE3D7]';

  const handleExportJSON = () => {
    const reportData = {
      evaluatedAt: new Date().toISOString(),
      jobTitle: job.title,
      candidate,
      scoringEvaluation: score
    };

    const dataStr =
      'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(reportData, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute(
      'download',
      `${candidate.fullName.replace(/\s+/g, '_')}_Evaluation_Report.json`
    );
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleRunDeepAssessment = async () => {
    setIsAnalyzing(true);
    setAiWarning(null);
    try {
      const result = await analyzeResumeWithOpenRouter(candidate, job, apiSettings);
      setAiSource(result.source);
      if (result.warning) {
        setAiWarning(result.warning);
      }
      await onSaveAiEvaluation({
        rationale: result.rationale,
        questions: result.questions,
        matchedSkills: result.matchedSkills,
        missingSkills: result.missingSkills,
        skillMatchDetails: result.skillMatchDetails
      });
    } catch (err) {
      setAiWarning(err instanceof Error ? err.message : 'Failed to run assessment');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const matchedDetails = (score.skillMatchDetails || []).filter((d) => d.matched);
  const vectorLabel =
    score.vectorSource === 'pinecone'
      ? 'Pinecone 1536-dim cosine'
      : score.vectorSource === 'openrouter-embedding'
      ? 'OpenRouter 1536-dim embedding'
      : 'Semantic concept vector';

  return (
    <div className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto">
      <div
        className={`${modalClass} border rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-2xl relative flex flex-col`}
      >
        {/* Modal Header */}
        <div
          className={`sticky top-0 ${
            isDark
              ? 'bg-[#1C2124]'
              : 'bg-gradient-to-r from-[#ECF8F8] via-white to-[#FFF6EE]'
          } border-b ${borderClass} px-6 py-4 flex items-start sm:items-center justify-between gap-4 z-10`}
        >
          <div>
            <span className={`text-xs font-semibold block ${isDark ? 'text-teal-300' : 'text-[#0F766E]'}`}>
              Candidate Evaluation · {job.title}
            </span>
            <div className="flex flex-wrap items-center gap-2.5 mt-0.5">
              <h2 className="text-lg font-bold">{candidate.fullName}</h2>
              {candidate.gdriveLink && (
                <a
                  href={candidate.gdriveLink}
                  target="_blank"
                  rel="noreferrer"
                  className={`text-xs font-medium inline-flex items-center gap-1 transition-colors ${
                    isDark ? 'text-teal-300 hover:text-teal-200' : 'text-[#0F766E] hover:underline'
                  }`}
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Resume File</span>
                </a>
              )}
            </div>
            <p className={`text-xs mt-0.5 ${mutedClass}`}>
              {[
                candidate.email || 'No email listed',
                candidate.phone || 'No phone listed',
                `${candidate.yearsExperience} years experience`
              ].join(' · ')}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportJSON}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                isDark
                  ? 'bg-[#22282D] hover:bg-[#2A3238] text-stone-200 border-[#323B42]'
                  : 'bg-white hover:bg-[#FAF7F2] text-stone-700 border-[#D8CFC2] shadow-xs'
              }`}
            >
              <Download className="w-3.5 h-3.5 text-[#0F766E]" />
              <span>Export</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className={`p-1.5 rounded-xl border transition-colors ${
                isDark
                  ? 'bg-[#22282D] hover:bg-[#2A3238] text-stone-400 hover:text-stone-200 border-[#323B42]'
                  : 'bg-white hover:bg-[#FAF7F2] text-stone-500 hover:text-stone-900 border-[#D8CFC2]'
              }`}
              aria-label="Close modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5 text-sm">
          {/* Score Summary Banner */}
          <div className={`${insetClass} p-4 rounded-xl border grid grid-cols-1 sm:grid-cols-3 gap-5 items-center`}>
            <div>
              <span className={`text-xs font-medium block ${mutedClass}`}>Overall Fit Score</span>
              <div
                className={`text-3xl font-bold tracking-tight tabular-nums mt-1 ${
                  score.overallMatchScore >= 80
                    ? isDark
                      ? 'text-emerald-400'
                      : 'text-[#047857]'
                    : score.overallMatchScore >= 60
                    ? isDark
                      ? 'text-amber-300'
                      : 'text-[#B45309]'
                    : isDark
                    ? 'text-rose-400'
                    : 'text-[#BE123C]'
                }`}
              >
                {score.overallMatchScore}%
              </div>
              <span className={`text-xs ${mutedClass}`}>Weighted assessment</span>
            </div>

            <div>
              <span className={`text-xs font-medium block ${mutedClass}`}>Semantic Similarity</span>
              <div
                className={`text-2xl font-bold font-mono tabular-nums mt-1 ${
                  isDark ? 'text-violet-300' : 'text-[#6D28D9]'
                }`}
              >
                {score.cosineSimilarity.toFixed(4)}
              </div>
              <span className={`text-xs ${mutedClass}`}>{vectorLabel}</span>
            </div>

            <div className="space-y-2.5 text-xs">
              <div>
                <div className="flex justify-between mb-1">
                  <span className={mutedClass}>Technical Skills</span>
                  <span className={`font-semibold tabular-nums ${isDark ? 'text-teal-300' : 'text-[#0F766E]'}`}>
                    {score.subScores.technical}%
                  </span>
                </div>
                <div className={`w-full h-2 rounded-full overflow-hidden ${isDark ? 'bg-[#262D33]' : 'bg-[#E6DFD3]'}`}>
                  <div
                    className="h-full rounded-full bg-[#0F766E]"
                    style={{ width: `${score.subScores.technical}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className={mutedClass}>Experience</span>
                  <span className={`font-semibold tabular-nums ${isDark ? 'text-orange-300' : 'text-[#E05A36]'}`}>
                    {score.subScores.experience}%
                  </span>
                </div>
                <div className={`w-full h-2 rounded-full overflow-hidden ${isDark ? 'bg-[#262D33]' : 'bg-[#E6DFD3]'}`}>
                  <div
                    className="h-full rounded-full bg-[#E05A36]"
                    style={{ width: `${score.subScores.experience}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Executive Assessment */}
          <div className={`${insetClass} p-4 rounded-xl border space-y-2.5`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h4 className={`text-xs font-bold uppercase tracking-wider ${isDark ? 'text-teal-300' : 'text-[#0F766E]'}`}>
                  Assessment Summary
                </h4>
                {aiSource === 'openrouter' && (
                  <span
                    className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                      isDark
                        ? 'bg-emerald-950/40 text-emerald-300 border-emerald-800/60'
                        : 'bg-[#ECFDF3] text-[#047857] border-[#B7F0CE]'
                    }`}
                  >
                    OpenRouter Semantic AI
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={handleRunDeepAssessment}
                disabled={isAnalyzing}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0D625B] shadow-xs transition-colors disabled:opacity-50"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Running Semantic Review...</span>
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Refresh with OpenRouter AI</span>
                  </>
                )}
              </button>
            </div>
            {aiWarning && (
              <p className={`text-xs ${isDark ? 'text-amber-300' : 'text-[#B45309]'}`}>
                Note: {aiWarning}
              </p>
            )}
            <p className={`text-xs leading-relaxed ${isDark ? 'text-stone-300' : 'text-stone-700'}`}>
              {score.aiRationale}
            </p>
          </div>

          {/* Matched vs Missing Skills */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div
              className={`p-4 rounded-xl border space-y-2.5 ${
                isDark
                  ? 'bg-[#14211B] border-[#223E30]'
                  : 'bg-[#ECFDF3] border-[#B7F0CE]'
              }`}
            >
              <h4
                className={`text-xs font-semibold flex items-center gap-1.5 ${
                  isDark ? 'text-emerald-400' : 'text-[#047857]'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Matched Skills ({score.matchedSkills.length})</span>
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {score.matchedSkills.length > 0 ? (
                  score.matchedSkills.map((skill, idx) => {
                    const detail = matchedDetails.find((d) => d.requiredSkill === skill);
                    return (
                      <span
                        key={idx}
                        title={detail?.evidence || 'Matched'}
                        className={`text-xs font-medium px-2.5 py-0.5 rounded-lg border ${
                          isDark
                            ? 'bg-emerald-950/60 text-emerald-300 border-emerald-800/70'
                            : 'bg-white text-[#065F46] border-[#A7F3D0] shadow-xs'
                        }`}
                      >
                        {skill}
                      </span>
                    );
                  })
                ) : (
                  <span className={`text-xs italic ${mutedClass}`}>No required skills matched.</span>
                )}
              </div>
              {matchedDetails.some((d) => d.matchType !== 'exact') && (
                <div
                  className={`pt-2 border-t text-[11px] space-y-1 ${
                    isDark ? 'border-emerald-900/40 text-stone-300' : 'border-[#B7F0CE] text-[#065F46]'
                  }`}
                >
                  {matchedDetails
                    .filter((d) => d.matchType !== 'exact')
                    .slice(0, 4)
                    .map((d, i) => (
                      <div key={i}>
                        <strong>{d.requiredSkill}:</strong> {d.evidence}
                      </div>
                    ))}
                </div>
              )}
            </div>

            <div
              className={`p-4 rounded-xl border space-y-2.5 ${
                isDark
                  ? 'bg-[#211A16] border-[#3F2E24]'
                  : 'bg-[#FFF4EC] border-[#FAD9C1]'
              }`}
            >
              <h4
                className={`text-xs font-semibold flex items-center gap-1.5 ${
                  isDark ? 'text-orange-300' : 'text-[#C2410C]'
                }`}
              >
                <AlertCircle className="w-4 h-4" />
                <span>Skill Gaps ({score.missingSkills.length})</span>
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {score.missingSkills.length > 0 ? (
                  score.missingSkills.map((skill, idx) => (
                    <span
                      key={idx}
                      className={`text-xs font-medium px-2.5 py-0.5 rounded-lg border ${
                        isDark
                          ? 'bg-orange-950/50 text-orange-300 border-orange-800/60'
                          : 'bg-white text-[#9A3412] border-[#FED7AA] shadow-xs'
                      }`}
                    >
                      {skill}
                    </span>
                  ))
                ) : (
                  <span className={`text-xs font-medium ${isDark ? 'text-emerald-400' : 'text-[#047857]'}`}>
                    All required skills covered.
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Interview Questions */}
          {score.suggestedInterviewQuestions.length > 0 && (
            <div
              className={`p-4 rounded-xl border space-y-2 ${
                isDark
                  ? 'bg-[#1D1924] border-[#332A42]'
                  : 'bg-[#F5F1FE] border-[#DDD2FA]'
              }`}
            >
              <h4
                className={`text-xs font-semibold flex items-center gap-1.5 ${
                  isDark ? 'text-violet-300' : 'text-[#5B21B6]'
                }`}
              >
                <HelpCircle className="w-4 h-4" />
                <span>Suggested Interview Questions</span>
              </h4>
              <ol
                className={`space-y-1.5 list-decimal list-inside text-xs leading-relaxed ${
                  isDark ? 'text-stone-300' : 'text-stone-700'
                }`}
              >
                {score.suggestedInterviewQuestions.map((q, idx) => (
                  <li key={idx}>{q}</li>
                ))}
              </ol>
            </div>
          )}

          {/* Work Experience */}
          <div className="space-y-2.5">
            <h4 className={`text-xs font-semibold uppercase tracking-wider ${mutedClass}`}>
              Work Experience &amp; Projects
            </h4>
            {candidate.workHistory.length > 0 ? (
              <div className="space-y-2.5">
                {candidate.workHistory.map((work, idx) => (
                  <div key={idx} className={`${insetClass} p-4 rounded-xl border space-y-1.5`}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                      <span className="font-semibold flex items-center gap-1.5">
                        <Building2 className={`w-3.5 h-3.5 ${isDark ? 'text-orange-300' : 'text-[#E05A36]'}`} />
                        <span>{work.role}</span>
                        {work.company && (
                          <span className={`font-normal ${mutedClass}`}>at {work.company}</span>
                        )}
                      </span>
                      <span className={`text-xs tabular-nums ${mutedClass}`}>{work.duration}</span>
                    </div>
                    <ul
                      className={`pl-5 list-disc space-y-1 text-xs leading-relaxed ${
                        isDark ? 'text-stone-400' : 'text-stone-600'
                      }`}
                    >
                      {work.highlights.map((h, hIdx) => (
                        <li key={hIdx}>{h}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            ) : (
              <p className={`text-xs ${mutedClass}`}>No work history entries extracted.</p>
            )}
          </div>

          {/* Education */}
          {candidate.education.length > 0 && (
            <div className="space-y-2">
              <h4 className={`text-xs font-semibold uppercase tracking-wider ${mutedClass}`}>
                Education
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {candidate.education.map((edu, idx) => (
                  <div
                    key={idx}
                    className={`${insetClass} p-3.5 rounded-xl border flex items-start gap-2.5 text-xs`}
                  >
                    <GraduationCap className={`w-4 h-4 mt-0.5 shrink-0 ${isDark ? 'text-teal-300' : 'text-[#0F766E]'}`} />
                    <div>
                      <div className="font-semibold">{edu.degree}</div>
                      <div className={mutedClass}>
                        {edu.institution} {edu.year ? `· ${edu.year}` : ''}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
