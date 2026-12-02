import React from 'react';
import { X, Database } from 'lucide-react';
import { Candidate, JobDescription, ThemeMode } from '../types';
import { generateTextEmbedding, calculateCosineSimilarity } from '../services/vectorEngine';

interface VectorVisualizerModalProps {
  candidate: Candidate;
  job: JobDescription;
  theme: ThemeMode;
  onClose: () => void;
}

export const VectorVisualizerModal: React.FC<VectorVisualizerModalProps> = ({
  candidate,
  job,
  theme,
  onClose
}) => {
  const isDark = theme === 'dark';
  const candidateVec =
    candidate.embedding || generateTextEmbedding(candidate.rawText || candidate.skills.join(' '));
  const jobVec =
    job.embedding ||
    generateTextEmbedding(`${job.title} ${job.description} ${job.requiredSkills.join(' ')}`);
  const cosineScore = calculateCosineSimilarity(candidateVec, jobVec);

  const sampleDimensions = 64;
  const candSample = candidateVec.slice(0, sampleDimensions);
  const jobSample = jobVec.slice(0, sampleDimensions);

  const modalClass = isDark
    ? 'bg-[#111113] border-zinc-800 text-zinc-100'
    : 'bg-white border-zinc-200 text-zinc-950';
  const insetClass = isDark
    ? 'bg-[#16161A] border-zinc-800/80'
    : 'bg-zinc-50 border-zinc-200/80';
  const mutedClass = isDark ? 'text-zinc-400' : 'text-zinc-500';
  const borderClass = isDark ? 'border-zinc-800' : 'border-zinc-200';

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className={`${modalClass} border rounded-xl w-full max-w-3xl overflow-hidden shadow-2xl relative`}>
        {/* Header */}
        <div className={`border-b ${borderClass} px-6 py-4 flex items-center justify-between gap-4`}>
          <div className="flex items-center gap-3">
            <div
              className={`p-2 rounded-lg border ${
                isDark
                  ? 'bg-zinc-900 text-blue-400 border-zinc-800'
                  : 'bg-blue-50 text-blue-600 border-blue-200/80'
              }`}
            >
              <Database className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-semibold">Embedding Similarity Matrix</h3>
              <p className={`text-xs ${mutedClass}`}>
                1536-dimensional L2-normalized vector comparison
              </p>
            </div>
          </div>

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

        {/* Content */}
        <div className="p-6 space-y-5">
          {/* Cosine Formula & Result */}
          <div
            className={`${insetClass} p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4`}
          >
            <div>
              <span className={`text-xs font-medium block ${mutedClass}`}>Cosine Similarity</span>
              <code
                className={`text-xs font-mono mt-0.5 block ${
                  isDark ? 'text-zinc-300' : 'text-zinc-700'
                }`}
              >
                cos(A, B) = (A · B) / (||A|| × ||B||)
              </code>
            </div>

            <div
              className={`flex items-center gap-3 px-4 py-2 rounded-lg border ${
                isDark ? 'bg-[#111113] border-zinc-800' : 'bg-white border-zinc-200'
              }`}
            >
              <span className={`text-xs ${mutedClass}`}>Score</span>
              <span
                className={`text-lg font-mono font-semibold tabular-nums ${
                  isDark ? 'text-emerald-400' : 'text-emerald-600'
                }`}
              >
                {cosineScore.toFixed(4)}
              </span>
            </div>
          </div>

          {/* Matrix Heatmap */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium">First 64 Dimensions Sample</span>
              <span className={`font-mono ${mutedClass}`}>L2 Norm = 1.0000</span>
            </div>

            {/* Candidate Sub-Vector */}
            <div className={`${insetClass} p-4 rounded-xl border`}>
              <div className="text-xs font-medium mb-2.5 flex items-center justify-between">
                <span className={isDark ? 'text-blue-400' : 'text-blue-600'}>
                  Candidate: {candidate.fullName}
                </span>
                <span className={`font-mono text-[11px] ${mutedClass}`}>Vector A</span>
              </div>
              <div className="grid grid-cols-16 sm:grid-cols-32 gap-1">
                {candSample.map((val, idx) => {
                  const intensity = Math.min(1, Math.max(0.14, (Math.abs(val) + 0.05) * 6));
                  return (
                    <div
                      key={idx}
                      className="h-4 rounded-[2px] transition-transform hover:scale-125 cursor-pointer"
                      style={{
                        backgroundColor: isDark
                          ? `rgba(96, 165, 250, ${intensity})`
                          : `rgba(37, 99, 235, ${intensity})`
                      }}
                      title={`Dim ${idx}: ${val.toFixed(4)}`}
                    />
                  );
                })}
              </div>
            </div>

            {/* Job Sub-Vector */}
            <div className={`${insetClass} p-4 rounded-xl border`}>
              <div className="text-xs font-medium mb-2.5 flex items-center justify-between">
                <span className={isDark ? 'text-emerald-400' : 'text-emerald-600'}>
                  Role: {job.title}
                </span>
                <span className={`font-mono text-[11px] ${mutedClass}`}>Vector B</span>
              </div>
              <div className="grid grid-cols-16 sm:grid-cols-32 gap-1">
                {jobSample.map((val, idx) => {
                  const intensity = Math.min(1, Math.max(0.14, (Math.abs(val) + 0.05) * 6));
                  return (
                    <div
                      key={idx}
                      className="h-4 rounded-[2px] transition-transform hover:scale-125 cursor-pointer"
                      style={{
                        backgroundColor: isDark
                          ? `rgba(52, 211, 153, ${intensity})`
                          : `rgba(16, 185, 129, ${intensity})`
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
