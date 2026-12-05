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
  RefreshCw,
  Info,
  ShieldCheck,
  FolderGit2,
  Trash2,
  KeyRound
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
import { isProjectWorkItem } from '../services/vectorEngine';

interface CandidateDetailModalProps {
  candidate: Candidate;
  score: CandidateScore;
  job: JobDescription;
  isOwnResume: boolean;
  canClaimByEmail?: boolean;
  theme?: ThemeMode;
  apiSettings: ApiSettings;
  onSaveAiEvaluation: (result: {
    rationale: string;
    questions: string[];
    matchedSkills?: string[];
    missingSkills?: string[];
    skillMatchDetails?: SkillMatchDetail[];
  }) => Promise<void> | void;
  onVerifyAndClaim?: (candidateId: string, email: string) => boolean;
  onDeleteResume?: (candidate: Candidate) => Promise<void> | void;
  onClose: () => void;
}

export const CandidateDetailModal: React.FC<CandidateDetailModalProps> = ({
  candidate,
  score,
  job,
  isOwnResume,
  canClaimByEmail = false,
  apiSettings,
  onSaveAiEvaluation,
  onVerifyAndClaim,
  onDeleteResume,
  onClose
}) => {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiSource, setAiSource] = useState<'openrouter' | 'fallback' | null>(null);
  const [aiWarning, setAiWarning] = useState<string | null>(null);
  const [showClaimForm, setShowClaimForm] = useState(false);
  const [claimEmail, setClaimEmail] = useState('');
  const [claimError, setClaimError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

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

  const weights = job.weights || {
    technicalSkills: 40,
    experience: 30,
    softSkills: 15,
    education: 15
  };
  const formatPts = (val: number) => Number(val.toFixed(1)).toString();
  const techRaw = (score.subScores.technical * weights.technicalSkills) / 100;
  const expRaw = (score.subScores.experience * weights.experience) / 100;
  const softRaw = (score.subScores.softSkills * weights.softSkills) / 100;
  const eduRaw = (score.subScores.education * weights.education) / 100;
  const techContribution = formatPts(techRaw);
  const expContribution = formatPts(expRaw);
  const softContribution = formatPts(softRaw);
  const eduContribution = formatPts(eduRaw);
  const projectItems = candidate.workHistory.filter((w) =>
    isProjectWorkItem(w, candidate.yearsExperience)
  );
  const projectCount = projectItems.length;
  const projectVerifiedCount = (score.skillMatchDetails || []).filter(
    (d) => d.matched && /project/i.test(d.evidence)
  ).length;

  const handleClaimSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onVerifyAndClaim || !claimEmail.trim()) return;
    const ok = onVerifyAndClaim(candidate.id, claimEmail.trim());
    if (ok) {
      setShowClaimForm(false);
      setClaimEmail('');
      setClaimError(null);
    } else {
      setClaimError('Email does not match the resume on file.');
    }
  };

  const handleDeleteOwnResume = async () => {
    if (!onDeleteResume || !isOwnResume || isDeleting) return;
    setIsDeleting(true);
    try {
      await onDeleteResume(candidate);
      onClose();
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0F172A]/70 flex items-start sm:items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
      <div className="bg-surface-card border border-line text-ink-primary rounded-lg w-full max-w-3xl max-h-[94vh] sm:max-h-[90vh] overflow-y-auto shadow-xl relative flex flex-col">
        {/* Modal Header */}
        <div className="sticky top-0 bg-surface-nav border-b border-line px-4 sm:px-6 py-3.5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 z-10 text-ink-primary">
          <div className="min-w-0 pr-8 sm:pr-0">
            <span className="text-xs font-medium block text-ink-secondary">
              {isOwnResume ? 'Candidate Evaluation' : 'Peer Resume Benchmark'} · {job.title}
            </span>
            <div className="flex flex-wrap items-center gap-2.5 mt-0.5">
              <h2 className="text-lg font-semibold text-ink-primary">{candidate.fullName}</h2>
              {isOwnResume ? (
                candidate.gdriveLink && (
                  <a
                    href={candidate.gdriveLink}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-medium inline-flex items-center gap-1 text-accent-amber hover:underline"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Resume File</span>
                  </a>
                )
              ) : (
                <span className="text-[11px] font-medium px-2 py-0.5 rounded border border-line bg-surface-secondary text-ink-secondary inline-flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-accent-sage" />
                  <span>Privacy Protected</span>
                </span>
              )}
            </div>
            <p className="text-xs mt-0.5 text-ink-secondary">
              {isOwnResume
                ? [
                    candidate.email || 'No email listed',
                    candidate.phone || 'No phone listed',
                    `${candidate.yearsExperience} years experience`
                  ].join(' · ')
                : 'Personal contact details, links, company history & education are hidden'}
            </p>
          </div>

          <div className="flex items-center flex-wrap gap-2 shrink-0">
            {isOwnResume && (
              <>
                <button
                  type="button"
                  onClick={handleExportJSON}
                  className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md text-xs font-medium border border-line bg-surface-secondary hover:bg-surface-card text-ink-primary transition-colors"
                >
                  <Download className="w-3.5 h-3.5 text-ink-secondary" />
                  <span>Export</span>
                </button>
                {onDeleteResume && (
                  <button
                    type="button"
                    onClick={handleDeleteOwnResume}
                    disabled={isDeleting}
                    className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md text-xs font-medium border border-accent-danger/45 bg-accent-danger/10 hover:bg-accent-danger/20 text-accent-danger transition-colors disabled:opacity-50"
                    title="Delete your resume from the database after viewing your score"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{isDeleting ? 'Deleting...' : 'Delete Resume'}</span>
                  </button>
                )}
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="absolute top-3.5 right-3.5 sm:static p-1.5 rounded-md border border-line bg-surface-secondary hover:bg-surface-card text-ink-secondary hover:text-ink-primary transition-colors"
              aria-label="Close modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 space-y-4 sm:space-y-5 text-sm">
          {!isOwnResume ? (
            <div className="bg-surface-nav/80 border border-line rounded-lg px-4 py-3 space-y-2.5 text-xs text-ink-secondary">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-accent-sage shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-ink-primary">Benchmark Mode Only:</strong> Personal contact details, links, employment details, and education are hidden. Only name, skills, fit metrics, and project headings are shown.
                  </span>
                </div>
                {canClaimByEmail && onVerifyAndClaim && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowClaimForm(!showClaimForm);
                      setClaimError(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-medium border border-line bg-surface-secondary hover:bg-surface-card text-[#C6DEF4] shrink-0 self-start sm:self-center transition-colors"
                  >
                    <KeyRound className="w-3 h-3 text-accent-amber" />
                    <span>{showClaimForm ? 'Cancel' : 'My Resume? Verify Email'}</span>
                  </button>
                )}
              </div>

              {showClaimForm && canClaimByEmail && onVerifyAndClaim && (
                <form onSubmit={handleClaimSubmit} className="pt-2 border-t border-line flex flex-col sm:flex-row sm:items-center gap-2">
                  <input
                    type="email"
                    required
                    placeholder="Enter the email address from your resume to unlock Review & Delete..."
                    value={claimEmail}
                    onChange={(e) => setClaimEmail(e.target.value)}
                    className="flex-1 text-xs px-3 py-1.5 rounded-md border border-line bg-surface-input text-ink-primary focus:border-accent-teal outline-none"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-md text-xs font-medium text-white bg-accent-teal hover:bg-accent-tealHover transition-colors shrink-0"
                  >
                    Verify &amp; Unlock
                  </button>
                  {claimError && <span className="text-[11px] text-accent-danger">{claimError}</span>}
                </form>
              )}
            </div>
          ) : (
            <div className="bg-surface-nav/70 border border-line rounded-lg px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-ink-secondary">
              <span>
                <strong className="text-ink-primary">Your Uploaded Resume:</strong> After reviewing your score, you can click <strong className="text-accent-danger">Delete Resume</strong> above to remove it from the database, or leave it anonymized as peer benchmark data.
              </span>
            </div>
          )}
          {/* Score Summary Banner */}
          <div className="bg-surface-secondary border border-line p-4 rounded-lg grid grid-cols-1 sm:grid-cols-3 gap-5 items-center">
            <div>
              <span className="text-xs font-medium block text-ink-secondary">Overall Fit Score</span>
              <div
                className={`text-3xl font-semibold tracking-tight tabular-nums mt-1 ${
                  score.overallMatchScore >= 80
                    ? 'text-accent-sage'
                    : score.overallMatchScore >= 60
                    ? 'text-accent-amber'
                    : 'text-ink-primary'
                }`}
              >
                {score.overallMatchScore}%
              </div>
              <span className="text-xs text-ink-secondary">Weighted assessment</span>
            </div>

            <div>
              <span className="text-xs font-medium block text-ink-secondary">Semantic Similarity</span>
              <div className="text-2xl font-semibold font-mono tabular-nums mt-1 text-accent-amber">
                {score.cosineSimilarity.toFixed(4)}
              </div>
              <span className="text-xs text-ink-secondary">{vectorLabel}</span>
            </div>

            <div className="space-y-2.5 text-xs">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-ink-secondary">Technical Skills</span>
                  <span className="font-semibold tabular-nums text-ink-primary">
                    {score.subScores.technical}%
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full overflow-hidden bg-surface-nav border border-line">
                  <div
                    className="h-full rounded-full bg-accent-teal"
                    style={{ width: `${score.subScores.technical}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-ink-secondary">Experience</span>
                  <span className="font-semibold tabular-nums text-accent-sage">
                    {score.subScores.experience}%
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full overflow-hidden bg-surface-nav border border-line">
                  <div
                    className="h-full rounded-full bg-accent-sage"
                    style={{ width: `${score.subScores.experience}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Why This Score Is What It Is (Plain-English Breakdown) */}
          <div className="bg-surface-secondary border border-line p-4 rounded-lg space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <h4 className="text-xs font-semibold flex items-center gap-1.5 text-[#C6DEF4]">
                <Info className="w-4 h-4 text-accent-amber shrink-0" />
                <span>Why Your Fit Score Is {score.overallMatchScore}%</span>
              </h4>
              <span className="text-[11px] font-mono text-ink-secondary">
                {techContribution} + {expContribution} + {softContribution} + {eduContribution} ={' '}
                {score.overallMatchScore}%
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div className="bg-surface-nav/70 border border-line rounded-md p-3 space-y-1">
                <div className="flex items-center justify-between font-medium">
                  <span className="text-ink-primary">1. Technical Skills ({weights.technicalSkills}% weight)</span>
                  <span className="text-accent-amber tabular-nums">+{techContribution} pts</span>
                </div>
                <p className="text-[11px] leading-relaxed text-ink-secondary">
                  {score.matchedSkills.length} of {job.requiredSkills.length} required skills matched
                  {projectVerifiedCount > 0 ? ` (${projectVerifiedCount} proven inside projects)` : ''}, combined with a{' '}
                  <span className="text-ink-primary font-mono">{score.cosineSimilarity.toFixed(2)}</span> vector similarity.
                </p>
              </div>

              <div className="bg-surface-nav/70 border border-line rounded-md p-3 space-y-1">
                <div className="flex items-center justify-between font-medium">
                  <span className="text-ink-primary">2. Experience &amp; Projects ({weights.experience}% weight)</span>
                  <span className="text-accent-sage tabular-nums">+{expContribution} pts</span>
                </div>
                <p className="text-[11px] leading-relaxed text-ink-secondary">
                  {isOwnResume
                    ? `${candidate.yearsExperience} yrs listed experience and ${projectCount} extracted project build${projectCount === 1 ? '' : 's'} evaluated against ${job.minExperienceYears}+ yrs role target.`
                    : `${projectCount} project heading${projectCount === 1 ? '' : 's'} factored against role target (personal work timeline hidden).`}
                </p>
              </div>

              <div className="bg-surface-nav/70 border border-line rounded-md p-3 space-y-1">
                <div className="flex items-center justify-between font-medium">
                  <span className="text-ink-primary">3. Semantic &amp; Collaboration ({weights.softSkills}% weight)</span>
                  <span className="text-[#C6DEF4] tabular-nums">+{softContribution} pts</span>
                </div>
                <p className="text-[11px] leading-relaxed text-ink-secondary">
                  Scored {score.subScores.softSkills}% from overall resume-to-JD meaning overlap and teamwork/delivery signals.
                </p>
              </div>

              <div className="bg-surface-nav/70 border border-line rounded-md p-3 space-y-1">
                <div className="flex items-center justify-between font-medium">
                  <span className="text-ink-primary">4. Education ({weights.education}% weight)</span>
                  <span className="text-ink-primary tabular-nums">+{eduContribution} pts</span>
                </div>
                <p className="text-[11px] leading-relaxed text-ink-secondary">
                  {!isOwnResume
                    ? `Education alignment factored at ${score.subScores.education}% (institution details hidden).`
                    : candidate.education.length > 0
                    ? `Credited ${score.subScores.education}% for ${candidate.education[0].degree}.`
                    : `Scored ${score.subScores.education}% (no formal degree line extracted).`}
                </p>
              </div>
            </div>

            <div className="text-[11px] leading-relaxed text-ink-secondary border-t border-line pt-2.5 space-y-1">
              <div>
                <strong className="text-accent-sage">What boosted this score:</strong>{' '}
                {score.matchedSkills.length > 0
                  ? `Evidenced ${score.matchedSkills.slice(0, 4).join(', ')}${score.matchedSkills.length > 4 ? ` (+${score.matchedSkills.length - 4} more)` : ''} across your skills and projects`
                  : 'General resume structure and baseline profile metrics'}
                {score.cosineSimilarity >= 0.45
                  ? ` with solid (${score.cosineSimilarity.toFixed(2)}) semantic alignment to the role description.`
                  : '.'}
              </div>
              <div>
                <strong className="text-accent-amber">Why it isn&apos;t higher:</strong>{' '}
                {score.missingSkills.length > 0
                  ? `Adding real project experience or usage examples for ${score.missingSkills.join(', ')} would raise Technical Skills above ${score.subScores.technical}%.`
                  : candidate.yearsExperience < job.minExperienceYears
                  ? `Experience is ${candidate.yearsExperience} yrs vs ${job.minExperienceYears}+ yrs requested.`
                  : 'All core qualifications are covered; only nuanced JD phrasing differences keep cosine below 1.00.'}
              </div>
            </div>
          </div>

          {isOwnResume ? (
            <div className="bg-surface-secondary border border-line p-4 rounded-lg space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-primary">
                    Assessment Summary
                  </h4>
                  {aiSource === 'openrouter' && (
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full border border-accent-sage/35 bg-accent-sage/15 text-accent-sage">
                      OpenRouter Semantic AI
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleRunDeepAssessment}
                  disabled={isAnalyzing}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-accent-teal hover:bg-accent-tealHover text-white transition-colors disabled:opacity-50"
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
                <p className="text-xs text-accent-amber">Note: {aiWarning}</p>
              )}
              <p className="text-xs leading-relaxed text-ink-primary/90">{score.aiRationale}</p>
            </div>
          ) : (
            <div className="bg-surface-secondary border border-line p-4 rounded-lg space-y-2.5">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-primary">
                Candidate Skills ({candidate.skills.length})
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {candidate.skills.length > 0 ? (
                  candidate.skills.map((skill, idx) => (
                    <span
                      key={idx}
                      className="text-xs font-medium px-2.5 py-0.5 rounded border border-line bg-surface-nav text-ink-primary"
                    >
                      {skill}
                    </span>
                  ))
                ) : (
                  <span className="text-xs italic text-ink-secondary">No public skills listed.</span>
                )}
              </div>
            </div>
          )}

          {/* Matched vs Missing Skills */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-surface-secondary border border-line p-4 rounded-lg space-y-2.5">
              <h4 className="text-xs font-semibold flex items-center gap-1.5 text-accent-sage">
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
                        title={isOwnResume ? detail?.evidence || 'Matched' : 'Matched skill'}
                        className="text-xs font-medium px-2.5 py-0.5 rounded border border-accent-sage/35 bg-accent-sage/15 text-accent-sage"
                      >
                        {skill}
                      </span>
                    );
                  })
                ) : (
                  <span className="text-xs italic text-ink-secondary">No required skills matched.</span>
                )}
              </div>
              {isOwnResume && matchedDetails.some((d) => d.matchType !== 'exact') && (
                <div className="pt-2 border-t border-line text-[11px] space-y-1 text-ink-secondary">
                  {matchedDetails
                    .filter((d) => d.matchType !== 'exact')
                    .slice(0, 4)
                    .map((d, i) => (
                      <div key={i}>
                        <strong className="text-ink-primary">{d.requiredSkill}:</strong> {d.evidence}
                      </div>
                    ))}
                </div>
              )}
            </div>

            <div className="bg-surface-secondary border border-line p-4 rounded-lg space-y-2.5">
              <h4 className="text-xs font-semibold flex items-center gap-1.5 text-accent-amber">
                <AlertCircle className="w-4 h-4" />
                <span>Skill Gaps ({score.missingSkills.length})</span>
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {score.missingSkills.length > 0 ? (
                  score.missingSkills.map((skill, idx) => (
                    <span
                      key={idx}
                      className="text-xs font-medium px-2.5 py-0.5 rounded border border-accent-amber/35 bg-accent-amber/15 text-accent-amber"
                    >
                      {skill}
                    </span>
                  ))
                ) : (
                  <span className="text-xs font-medium text-accent-sage">
                    All required skills covered.
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Interview Questions (only for own uploaded resume) */}
          {isOwnResume && score.suggestedInterviewQuestions.length > 0 && (
            <div className="bg-surface-secondary border border-line p-4 rounded-lg space-y-2">
              <h4 className="text-xs font-semibold flex items-center gap-1.5 text-[#C6DEF4]">
                <HelpCircle className="w-4 h-4 text-accent-amber" />
                <span>Suggested Interview Questions</span>
              </h4>
              <ol className="space-y-1.5 list-decimal list-inside text-xs leading-relaxed text-ink-primary/90">
                {score.suggestedInterviewQuestions.map((q, idx) => (
                  <li key={idx}>{q}</li>
                ))}
              </ol>
            </div>
          )}

          {/* Work Experience & Projects (own resume) OR Project Headings Only (peer benchmark) */}
          {isOwnResume ? (
            <div className="space-y-2.5">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                Work Experience &amp; Projects
              </h4>
              {candidate.workHistory.length > 0 ? (
                <div className="space-y-2.5">
                  {candidate.workHistory.map((work, idx) => {
                    const isProject =
                      work.entryType === 'project' || /project/i.test(work.company || '');
                    return (
                      <div key={idx} className="bg-surface-secondary border border-line p-4 rounded-lg space-y-2">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                          <span className="font-semibold flex flex-wrap items-center gap-1.5 text-ink-primary">
                            <Building2 className="w-3.5 h-3.5 text-accent-teal shrink-0" />
                            <span>{work.role}</span>
                            {isProject ? (
                              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded border border-[#5B8EC2]/45 bg-[#336CA3]/25 text-[#C6DEF4]">
                                Project
                              </span>
                            ) : work.company ? (
                              <span className="font-normal text-ink-secondary">at {work.company}</span>
                            ) : null}
                          </span>
                          <span className="text-xs tabular-nums text-ink-secondary">{work.duration}</span>
                        </div>

                        {Array.isArray(work.technologies) && work.technologies.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {work.technologies.map((tech, tIdx) => (
                              <span
                                key={tIdx}
                                className="text-[11px] font-medium px-2 py-0.5 rounded border border-line bg-surface-nav text-accent-amber"
                              >
                                {tech}
                              </span>
                            ))}
                          </div>
                        )}

                        <ul className="pl-5 list-disc space-y-1 text-xs leading-relaxed text-ink-secondary">
                          {work.highlights.map((h, hIdx) => (
                            <li key={hIdx}>{h}</li>
                          ))}
                        </ul>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-ink-secondary">No work history or project entries extracted.</p>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                Project Headings Only (Details Redacted)
              </h4>
              {projectItems.length > 0 ? (
                <div className="space-y-2">
                  {projectItems.map((proj, idx) => (
                    <div
                      key={idx}
                      className="bg-surface-secondary border border-line px-4 py-3 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 text-xs font-semibold text-ink-primary">
                        <FolderGit2 className="w-4 h-4 text-accent-amber shrink-0" />
                        <span>{proj.role}</span>
                      </div>
                      {Array.isArray(proj.technologies) && proj.technologies.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {proj.technologies.slice(0, 6).map((tech, tIdx) => (
                            <span
                              key={tIdx}
                              className="text-[11px] px-2 py-0.5 rounded border border-line bg-surface-nav text-ink-secondary"
                            >
                              {tech}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-ink-secondary">
                  No standalone project headings listed on this profile.
                </p>
              )}
            </div>
          )}

          {/* Education (only for own uploaded resume) */}
          {isOwnResume && candidate.education.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                Education
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {candidate.education.map((edu, idx) => (
                  <div
                    key={idx}
                    className="bg-surface-secondary border border-line p-3.5 rounded-lg flex items-start gap-2.5 text-xs"
                  >
                    <GraduationCap className="w-4 h-4 mt-0.5 shrink-0 text-accent-sage" />
                    <div>
                      <div className="font-semibold text-ink-primary">{edu.degree}</div>
                      <div className="text-ink-secondary">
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
