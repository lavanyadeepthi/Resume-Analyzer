import React from 'react';
import { X, Database } from 'lucide-react';
import { Candidate, JobDescription, ThemeMode } from '../types';
import {
  generateTextEmbedding,
  calculateCosineSimilarity,
  isDenseNeuralEmbedding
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
  const candDense = isDenseNeuralEmbedding(candidate.embedding);
  const jobDense = isDenseNeuralEmbedding(job.embedding);
  const sameStoredSpace =
    Array.isArray(candidate.embedding) &&
    candidate.embedding.length === 1536 &&
    Array.isArray(job.embedding) &&
    job.embedding.length === 1536 &&
    candDense === jobDense;

  const candidateVec = sameStoredSpace
    ? candidate.embedding!
    : generateTextEmbedding(`${candidate.rawText || ''} \n Skills: ${candidate.skills.join(', ')}`);
  const jobVec = sameStoredSpace
    ? job.embedding!
    : generateTextEmbedding(`${job.title}\nRequired Skills: ${job.requiredSkills.join(', ')}\n${job.description}`);
  const cosineScore = calculateCosineSimilarity(candidateVec, jobVec);
  const vectorSpaceLabel = sameStoredSpace && candDense ? 'OpenRouter 1536-dim' : 'Local Semantic 1536-dim';

  const sampleDimensions = 64;
  const candSample = candidateVec.slice(0, sampleDimensions);
  const jobSample = jobVec.slice(0, sampleDimensions);

  return (
    <div className="fixed inset-0 z-50 bg-[#0F172A]/70 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-surface-card border border-line text-ink-primary rounded-lg w-full max-w-3xl overflow-hidden shadow-xl relative">
        {/* Header */}
        <div className="bg-surface-nav border-b border-line px-6 py-4 flex items-center justify-between gap-4 text-ink-primary">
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
        <div className="p-6 space-y-5">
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
