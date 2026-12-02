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
    ? 'bg-[#111113] border-zinc-800 text-zinc-100'
    : 'bg-white border-zinc-200 text-zinc-950';
  const insetClass = isDark
    ? 'bg-[#16161A] border-zinc-800/80'
    : 'bg-zinc-50 border-zinc-200/80';
  const mutedClass = isDark ? 'text-zinc-400' : 'text-zinc-500';
  const borderClass = isDark ? 'border-zinc-800' : 'border-zinc-200';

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
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div
        className={`${modalClass} border rounded-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-2xl relative flex flex-col`}
      >
        {/* Modal Header */}
        <div
          className={`sticky top-0 ${
            isDark ? 'bg-[#111113]' : 'bg-white'
          } border-b ${borderClass} px-6 py-4 flex items-start sm:items-center justify-between gap-4 z-10`}
        >
          <div>
            <span className={`text-xs font-medium block ${mutedClass}`}>
              Candidate Evaluation · {job.title}
            </span>
            <div className="flex flex-wrap items-center gap-2.5 mt-0.5">
              <h2 className="text-lg font-semibold">{candidate.fullName}</h2>
              {candidate.gdriveLink && (
                <a
                  href={candidate.gdriveLink}
                  target="_blank"
                  rel="noreferrer"
                  className={`text-xs font-medium inline-flex items-center gap-1 transition-colors ${
                    isDark ? 'text-blue-400 hover:text-blue-300' : 'text-blue-600 hover:underline'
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
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                isDark
                  ? 'bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border-zinc-800'
                  : 'bg-white hover:bg-zinc-50 text-zinc-700 border-zinc-300'
              }`}
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className={`p-1.5 rounded-lg border transition-colors ${
                isDark
                  ? 'bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 border-zinc-800'
                  : 'bg-white hover:bg-zinc-50 text-zinc-500 hover:text-zinc-900 border-zinc-300'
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
                className={`text-3xl font-semibold tracking-tight tabular-nums mt-1 ${
                  score.overallMatchScore >= 80
                    ? isDark
                      ? 'text-emerald-400'
                      : 'text-emerald-600'
                    : score.overallMatchScore >= 60
                    ? isDark
                      ? 'text-amber-400'
                      : 'text-amber-600'
                    : isDark
                    ? 'text-zinc-200'
                    : 'text-zinc-900'
                }`}
              >
                {score.overallMatchScore}%
              </div>
              <span className={`text-xs ${mutedClass}`}>Weighted assessment</span>
            </div>

            <div>
              <span className={`text-xs font-medium block ${mutedClass}`}>Semantic Similarity</span>
              <div
                className={`text-2xl font-semibold font-mono tabular-nums mt-1 ${
                  isDark ? 'text-blue-400' : 'text-blue-600'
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
                  <span className="font-semibold tabular-nums">{score.subScores.technical}%</span>
                </div>
                <div className={`w-full h-1.5 rounded-full overflow-hidden ${isDark ? 'bg-zinc-800' : 'bg-zinc-200'}`}>
                  <div
                    className="h-full rounded-full bg-blue-600"
                    style={{ width: `${score.subScores.technical}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className={mutedClass}>Experience</span>
                  <span className="font-semibold tabular-nums">{score.subScores.experience}%</span>
                </div>
                <div className={`w-full h-1.5 rounded-full overflow-hidden ${isDark ? 'bg-zinc-800' : 'bg-zinc-200'}`}>
                  <div
                    className="h-full rounded-full bg-emerald-500"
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
                <h4 className="text-xs font-semibold uppercase tracking-wider">Assessment Summary</h4>
                {aiSource === 'openrouter' && (
                  <span
                    className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${
                      isDark
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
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
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors disabled:opacity-50 ${
                  isDark
                    ? 'bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border-zinc-700'
                    : 'bg-white hover:bg-zinc-50 text-zinc-700 border-zinc-300'
                }`}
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
              <p className={`text-xs ${isDark ? 'text-amber-400' : 'text-amber-700'}`}>
                Note: {aiWarning}
              </p>
            )}
            <p className={`text-xs leading-relaxed ${isDark ? 'text-zinc-300' : 'text-zinc-700'}`}>
              {score.aiRationale}
            </p>
          </div>

          {/* Matched vs Missing Skills */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className={`${insetClass} p-4 rounded-xl border space-y-2.5`}>
              <h4
                className={`text-xs font-semibold flex items-center gap-1.5 ${
                  isDark ? 'text-emerald-400' : 'text-emerald-700'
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
                        className={`text-xs font-medium px-2.5 py-0.5 rounded-md border ${
                          isDark
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200'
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
                  className={`pt-2 border-t text-[11px] space-y-1 ${borderClass} ${mutedClass}`}
                >
                  {matchedDetails
                    .filter((d) => d.matchType !== 'exact')
                    .slice(0, 4)
                    .map((d, i) => (
                      <div key={i}>
                        <strong className={isDark ? 'text-zinc-200' : 'text-zinc-800'}>
                          {d.requiredSkill}:
                        </strong>{' '}
                        {d.evidence}
                      </div>
                    ))}
                </div>
              )}
            </div>

            <div className={`${insetClass} p-4 rounded-xl border space-y-2.5`}>
              <h4
                className={`text-xs font-semibold flex items-center gap-1.5 ${
                  isDark ? 'text-amber-400' : 'text-amber-700'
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
                      className={`text-xs font-medium px-2.5 py-0.5 rounded-md border ${
                        isDark
                          ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      {skill}
                    </span>
                  ))
                ) : (
                  <span className={`text-xs font-medium ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}>
                    All required skills covered.
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Interview Questions */}
          {score.suggestedInterviewQuestions.length > 0 && (
            <div className={`${insetClass} p-4 rounded-xl border space-y-2`}>
              <h4
                className={`text-xs font-semibold flex items-center gap-1.5 ${
                  isDark ? 'text-blue-400' : 'text-blue-600'
                }`}
              >
                <HelpCircle className="w-4 h-4" />
                <span>Suggested Interview Questions</span>
              </h4>
              <ol
                className={`space-y-1.5 list-decimal list-inside text-xs leading-relaxed ${
                  isDark ? 'text-zinc-300' : 'text-zinc-700'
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
                        <Building2 className={`w-3.5 h-3.5 ${mutedClass}`} />
                        <span>{work.role}</span>
                        {work.company && (
                          <span className={`font-normal ${mutedClass}`}>at {work.company}</span>
                        )}
                      </span>
                      <span className={`text-xs tabular-nums ${mutedClass}`}>{work.duration}</span>
                    </div>
                    <ul
                      className={`pl-5 list-disc space-y-1 text-xs leading-relaxed ${
                        isDark ? 'text-zinc-400' : 'text-zinc-600'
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
                    <GraduationCap className={`w-4 h-4 mt-0.5 shrink-0 ${mutedClass}`} />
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
