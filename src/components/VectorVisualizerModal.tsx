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
    ? 'bg-[#171B1E] border-[#293036] text-stone-100'
    : 'bg-white border-[#E6DFD3] text-stone-900';
  const insetClass = isDark
    ? 'bg-[#111417] border-[#293036]'
    : 'bg-[#FAF7F2] border-[#EAE3D7]';
  const mutedClass = isDark ? 'text-stone-400' : 'text-stone-500';
  const borderClass = isDark ? 'border-[#293036]' : 'border-[#EAE3D7]';

  return (
    <div className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto">
      <div className={`${modalClass} border rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl relative`}>
        {/* Header */}
        <div
          className={`border-b ${borderClass} px-6 py-4 flex items-center justify-between gap-4 ${
            isDark
              ? 'bg-[#1C2124]'
              : 'bg-gradient-to-r from-[#F5F1FE] via-[#FAF7F2] to-white'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`p-2 rounded-xl border ${
                isDark
                  ? 'bg-violet-950/60 text-violet-300 border-violet-800/70'
                  : 'bg-[#E8DFFD] text-[#6D28D9] border-[#D2C2FA]'
              }`}
            >
              <Database className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold">Embedding Similarity Matrix</h3>
              <p className={`text-xs ${mutedClass}`}>
                1536-dimensional L2-normalized vector comparison
              </p>
            </div>
          </div>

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
                  isDark ? 'text-violet-300' : 'text-[#6D28D9]'
                }`}
              >
                cos(A, B) = (A · B) / (||A|| × ||B||)
              </code>
            </div>

            <div
              className={`flex items-center gap-3 px-4 py-2 rounded-xl border ${
                isDark ? 'bg-[#14211B] border-[#223E30]' : 'bg-[#ECFDF3] border-[#B7F0CE]'
              }`}
            >
              <span className={`text-xs font-semibold ${isDark ? 'text-emerald-300' : 'text-[#065F46]'}`}>
                Similarity
              </span>
              <span
                className={`text-lg font-mono font-bold tabular-nums ${
                  isDark ? 'text-emerald-400' : 'text-[#047857]'
                }`}
              >
                {cosineScore.toFixed(4)}
              </span>
            </div>
          </div>

          {/* Matrix Heatmap */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold">First 64 Dimensions Sample</span>
              <span className={`font-mono ${mutedClass}`}>L2 Norm = 1.0000</span>
            </div>

            {/* Candidate Sub-Vector */}
            <div className={`${insetClass} p-4 rounded-xl border`}>
              <div className="text-xs font-semibold mb-2.5 flex items-center justify-between">
                <span className={isDark ? 'text-orange-300' : 'text-[#C2410C]'}>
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
                      className="h-4 rounded-[3px] transition-transform hover:scale-125 cursor-pointer"
                      style={{
                        backgroundColor: isDark
                          ? `rgba(251, 146, 60, ${intensity})`
                          : `rgba(224, 90, 54, ${intensity})`
                      }}
                      title={`Dim ${idx}: ${val.toFixed(4)}`}
                    />
                  );
                })}
              </div>
            </div>

            {/* Job Sub-Vector */}
            <div className={`${insetClass} p-4 rounded-xl border`}>
              <div className="text-xs font-semibold mb-2.5 flex items-center justify-between">
                <span className={isDark ? 'text-teal-300' : 'text-[#0F766E]'}>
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
                      className="h-4 rounded-[3px] transition-transform hover:scale-125 cursor-pointer"
                      style={{
                        backgroundColor: isDark
                          ? `rgba(45, 212, 191, ${intensity})`
                          : `rgba(15, 118, 110, ${intensity})`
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
