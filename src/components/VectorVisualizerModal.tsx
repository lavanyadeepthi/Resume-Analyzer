import React from 'react';
import { X, Database, Info } from 'lucide-react';
import { Candidate, JobDescription, ThemeMode } from '../types';
import {
  generateTextEmbedding,
  calculateCosineSimilarity,
  detectEmbeddingKind,
  buildCandidateEmbeddingText
} from '../services/vectorEngine';

interface VectorVisualizerModalProps {
  candidate: Candidate;
  job: JobDescription;
  theme?: ThemeMode;
  onClose: () => void;
}

export const VectorVisualizerModal: React.FC<VectorVisualizerModalProps> = ({
  candidate,
  job,
  onClose
}) => {
  const candKind = detectEmbeddingKind(candidate.embedding);
  const jobKind = detectEmbeddingKind(job.embedding);
  const sameStoredSpace =
    (candKind === 'openai-dense' && jobKind === 'openai-dense') ||
    (candKind === 'local-concept' && jobKind === 'local-concept');

  const candidateVec = sameStoredSpace
    ? candidate.embedding!
    : generateTextEmbedding(buildCandidateEmbeddingText(candidate));
  const jobVec = sameStoredSpace
    ? job.embedding!
    : generateTextEmbedding(`${job.title}\nRequired Skills: ${job.requiredSkills.join(', ')}\n${job.description}`);
  const cosineScore = Math.max(0, calculateCosineSimilarity(candidateVec, jobVec));
  const vectorSpaceLabel =
    sameStoredSpace && candKind === 'openai-dense' ? 'OpenRouter 1536-dim' : 'Local Semantic 1536-dim';

  const sampleDimensions = 64;
  const candSample = candidateVec.slice(0, sampleDimensions);
  const jobSample = jobVec.slice(0, sampleDimensions);

  return (
    <div className="fixed inset-0 z-50 bg-[#0F172A]/70 flex items-start sm:items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
      <div className="bg-surface-card border border-line text-ink-primary rounded-lg w-full max-w-3xl max-h-[94vh] sm:max-h-[90vh] overflow-y-auto shadow-xl relative flex flex-col">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-surface-nav border-b border-line px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-3 text-ink-primary">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-md border border-line bg-surface-secondary text-accent-amber">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-ink-primary">Embedding Similarity Matrix</h3>
              <p className="text-xs text-ink-secondary">
                1536-dimensional L2-normalized vector comparison
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md border border-line bg-surface-secondary hover:bg-surface-card text-ink-secondary hover:text-ink-primary transition-colors"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6 space-y-4 sm:space-y-5">
          {/* Cosine Formula & Result */}
          <div className="bg-surface-secondary border border-line p-4 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-xs font-medium block text-ink-secondary">Cosine Similarity</span>
              <code className="text-xs font-mono mt-0.5 block text-ink-primary">
                cos(A, B) = (A · B) / (||A|| × ||B||)
              </code>
            </div>

            <div className="flex items-center gap-3 px-4 py-2 rounded-md border border-line bg-surface-card">
              <span className="text-xs text-ink-secondary">Score</span>
              <span className="text-lg font-mono font-semibold tabular-nums text-accent-sage">
                {cosineScore.toFixed(4)}
              </span>
            </div>
          </div>

          {/* Plain-English Cosine & Pipeline Explanation */}
          <div className="bg-surface-secondary border border-line p-4 rounded-lg space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold flex items-center gap-1.5 text-[#C6DEF4]">
                <Info className="w-4 h-4 text-accent-amber shrink-0" />
                <span>Why This Similarity Is {cosineScore.toFixed(4)} &amp; How the Pipeline Works</span>
              </span>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded border border-line bg-surface-nav text-accent-sage shrink-0">
                {cosineScore >= 0.55
                  ? 'Strong Semantic Match'
                  : cosineScore >= 0.38
                  ? 'Good Role Alignment'
                  : 'Partial Overlap'}
              </span>
            </div>

            <p className="text-[11px] leading-relaxed text-ink-secondary">
              {cosineScore >= 0.45
                ? `A cosine score of ${cosineScore.toFixed(4)} is a strong match on 1536-dimensional embeddings. Unlike percentage grades, dense AI embeddings rarely reach 0.85+ because resumes list personal projects and tools while job descriptions describe responsibilities — strong candidates usually land between 0.45 and 0.72.`
                : `A cosine score of ${cosineScore.toFixed(4)} shows partial thematic overlap between your resume text (skills, projects, and experience) and this Job Description. Adding specific project descriptions using the target role's technologies raises this vector alignment.`}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1 text-[11px] text-ink-secondary">
              <div className="bg-surface-nav/70 border border-line rounded-md p-2.5">
                <strong className="text-ink-primary block mb-0.5">1. Extract Profile &amp; Projects</strong>
                Reads your skills, work history, and project technologies into a structured profile.
              </div>
              <div className="bg-surface-nav/70 border border-line rounded-md p-2.5">
                <strong className="text-ink-primary block mb-0.5">2. Compare 1536-Dim Vectors</strong>
                Measures conceptual closeness between Vector A (resume) and Vector B (role).
              </div>
              <div className="bg-surface-nav/70 border border-line rounded-md p-2.5">
                <strong className="text-ink-primary block mb-0.5">3. Weighted Final Score</strong>
                Blends vector similarity (20% of Tech + Soft Skills) with exact/project skill checks, experience, and education.
              </div>
            </div>
          </div>

          {/* Matrix Heatmap */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-ink-primary">First 64 Dimensions Sample</span>
              <span className="font-mono text-ink-secondary">{vectorSpaceLabel} · L2 = 1.0000</span>
            </div>

            {/* Candidate Sub-Vector */}
            <div className="bg-surface-secondary border border-line p-4 rounded-lg">
              <div className="text-xs font-medium mb-2.5 flex items-center justify-between">
                <span className="text-[#C6DEF4] font-semibold">
                  Candidate: {candidate.fullName}
                </span>
                <span className="font-mono text-[11px] text-ink-secondary">Vector A</span>
              </div>
              <div className="grid grid-cols-16 sm:grid-cols-32 gap-1">
                {candSample.map((val, idx) => {
                  const intensity = Math.min(1, Math.max(0.18, (Math.abs(val) + 0.05) * 6));
                  return (
                    <div
                      key={idx}
                      className="h-4 rounded-[2px] transition-transform hover:scale-125 cursor-pointer"
                      style={{
                        backgroundColor: `rgba(51, 108, 163, ${intensity})`
                      }}
                      title={`Dim ${idx}: ${val.toFixed(4)}`}
                    />
                  );
                })}
              </div>
            </div>

            {/* Job Sub-Vector */}
            <div className="bg-surface-secondary border border-line p-4 rounded-lg">
              <div className="text-xs font-medium mb-2.5 flex items-center justify-between">
                <span className="text-accent-sage font-semibold">Role: {job.title}</span>
                <span className="font-mono text-[11px] text-ink-secondary">Vector B</span>
              </div>
              <div className="grid grid-cols-16 sm:grid-cols-32 gap-1">
                {jobSample.map((val, idx) => {
                  const intensity = Math.min(1, Math.max(0.18, (Math.abs(val) + 0.05) * 6));
                  return (
                    <div
                      key={idx}
                      className="h-4 rounded-[2px] transition-transform hover:scale-125 cursor-pointer"
                      style={{
                        backgroundColor: `rgba(75, 181, 138, ${intensity})`
                      }}
                      title={`Dim ${idx}: ${val.toFixed(4)}`}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
