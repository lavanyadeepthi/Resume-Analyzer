import React from 'react';
import { X, CheckCircle2, AlertCircle, HelpCircle, ExternalLink, Download, Sparkles, Building2, GraduationCap } from 'lucide-react';
import { Candidate, CandidateScore, JobDescription } from '../types';

interface CandidateDetailModalProps {
  candidate: Candidate;
  score: CandidateScore;
  job: JobDescription;
  onClose: () => void;
}

export const CandidateDetailModal: React.FC<CandidateDetailModalProps> = ({
  candidate,
  score,
  job,
  onClose
}) => {
  const handleExportJSON = () => {
    const reportData = {
      evaluatedAt: new Date().toISOString(),
      jobTitle: job.title,
      candidate: candidate,
      scoringEvaluation: score
    };

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(reportData, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `${candidate.fullName.replace(/\s+/g, '_')}_Evaluation_Report.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#09090b]/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[#121215] border border-[#27272a] rounded-none w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-2xl relative flex flex-col">
        {/* Modal Header */}
        <div className="sticky top-0 bg-[#121215] border-b border-[#27272a] px-6 py-4 flex items-center justify-between z-10">
          <div>
            <span className="text-[10px] font-mono font-semibold text-blue-400 uppercase tracking-wider">Evaluation Report</span>
            <h2 className="text-lg font-bold text-zinc-100 flex items-center gap-2 mt-0.5">
              {candidate.fullName}
              {candidate.gdriveLink && (
                <a
                  href={candidate.gdriveLink}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-zinc-400 hover:text-blue-400 flex items-center gap-1 font-normal"
                >
                  <ExternalLink className="w-3 h-3" /> GDrive Document
                </a>
              )}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleExportJSON}
              className="flex items-center gap-1 px-3 py-1.5 bg-[#18181b] hover:bg-[#27272a] text-xs font-medium text-zinc-200 rounded-none border border-[#27272a] transition-colors"
            >
              <Download className="w-3.5 h-3.5" /> Export JSON
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-none bg-[#18181b] text-zinc-400 hover:text-zinc-200 border border-[#27272a] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5 text-xs">
          {/* Key Metrics Banner */}
          <div className="bg-[#09090b] p-4 rounded-none border border-[#27272a] grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
            <div>
              <span className="text-[10px] text-zinc-500 uppercase font-mono block">Overall Fit Score</span>
              <div className="text-2xl font-bold text-emerald-400 font-mono mt-0.5">
                {score.overallMatchScore}%
              </div>
              <span className="text-[10px] text-zinc-400">Weighted Matrix Score</span>
            </div>

            <div>
              <span className="text-[10px] text-zinc-500 uppercase font-mono block">Pinecone Vector Match</span>
              <div className="text-xl font-bold text-blue-400 font-mono mt-0.5">
                {score.cosineSimilarity.toFixed(4)}
              </div>
              <span className="text-[10px] text-zinc-400">Cosine Distance</span>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-zinc-400">
                <span>Technical Match</span>
                <span className="text-zinc-200 font-semibold">{score.subScores.technical}%</span>
              </div>
              <div className="w-full h-1.5 bg-[#18181b] rounded-none overflow-hidden">
                <div className="h-full bg-blue-500 rounded-none" style={{ width: `${score.subScores.technical}%` }} />
              </div>

              <div className="flex justify-between text-zinc-400">
                <span>Experience Match</span>
                <span className="text-zinc-200 font-semibold">{score.subScores.experience}%</span>
              </div>
              <div className="w-full h-1.5 bg-[#18181b] rounded-none overflow-hidden">
                <div className="h-full bg-emerald-500 rounded-none" style={{ width: `${score.subScores.experience}%` }} />
              </div>
            </div>
          </div>

          {/* AI Executive Rationale */}
          <div className="bg-[#09090b] p-3.5 rounded-none border border-[#27272a] space-y-1">
            <h4 className="font-semibold text-zinc-200 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-blue-400" /> AI Executive Rationale (OpenRouter Multi-LLM)
            </h4>
            <p className="text-zinc-300 leading-relaxed">
              {score.aiRationale}
            </p>
          </div>

          {/* Matched vs Missing Skills */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-[#09090b] p-3.5 rounded-none border border-[#27272a] space-y-2">
              <h4 className="font-semibold text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" /> Matched Core Skills ({score.matchedSkills.length})
              </h4>
              <div className="flex flex-wrap gap-1">
                {score.matchedSkills.length > 0 ? (
                  score.matchedSkills.map((skill, idx) => (
                    <span key={idx} className="font-mono text-[10px] px-2 py-0.5 rounded-none bg-emerald-950/60 text-emerald-300 border border-emerald-800/80">
                      ✓ {skill}
                    </span>
                  ))
                ) : (
                  <span className="text-zinc-500 italic">No direct required skill matches.</span>
                )}
              </div>
            </div>

            <div className="bg-[#09090b] p-3.5 rounded-none border border-[#27272a] space-y-2">
              <h4 className="font-semibold text-rose-400 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5" /> Missing / Gap Skills ({score.missingSkills.length})
              </h4>
              <div className="flex flex-wrap gap-1">
                {score.missingSkills.length > 0 ? (
                  score.missingSkills.map((skill, idx) => (
                    <span key={idx} className="font-mono text-[10px] px-2 py-0.5 rounded-none bg-rose-950/60 text-rose-300 border border-rose-800/80">
                      ✗ {skill}
                    </span>
                  ))
                ) : (
                  <span className="text-emerald-400 italic">Zero skill gaps detected!</span>
                )}
              </div>
            </div>
          </div>

          {/* Suggested Interview Probe Questions */}
          {score.suggestedInterviewQuestions.length > 0 && (
            <div className="bg-[#09090b] p-3.5 rounded-none border border-[#27272a] space-y-1.5">
              <h4 className="font-semibold text-blue-400 flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5 text-blue-400" /> Recommended Interview Probe Questions
              </h4>
              <ol className="space-y-1 list-decimal list-inside text-zinc-300">
                {score.suggestedInterviewQuestions.map((q, idx) => (
                  <li key={idx}>{q}</li>
                ))}
              </ol>
            </div>
          )}

          {/* Work Experience */}
          <div className="space-y-2">
            <h4 className="font-semibold text-zinc-400 uppercase tracking-wider text-[10px]">Work History & Experience</h4>
            {candidate.workHistory.map((work, idx) => (
              <div key={idx} className="bg-[#09090b] p-3 rounded-none border border-[#27272a] space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-zinc-200 flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-blue-400" />
                    {work.role} — <strong className="text-zinc-300">{work.company}</strong>
                  </span>
                  <span className="text-zinc-400 font-mono text-[10px]">{work.duration}</span>
                </div>
                <ul className="pl-4 list-disc text-zinc-400 space-y-0.5 text-[11px]">
                  {work.highlights.map((h, hIdx) => (
                    <li key={hIdx}>{h}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
