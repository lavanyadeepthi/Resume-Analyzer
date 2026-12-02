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
    ? 'bg-[#161B22] border-[#262C36] text-slate-100'
    : 'bg-white border-slate-200 text-slate-900';
  const insetClass = isDark
    ? 'bg-[#11161D] border-[#262C36]'
    : 'bg-slate-50/80 border-slate-200/80';
  const mutedClass = isDark ? 'text-slate-400' : 'text-slate-500';
  const borderClass = isDark ? 'border-[#262C36]' : 'border-slate-200';

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto">
      <div className={`${modalClass} border rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl relative`}>
        {/* Header */}
        <div
          className={`border-b ${borderClass} px-6 py-4 flex items-center justify-between gap-4 ${
            isDark
              ? 'bg-gradient-to-r from-indigo-950/30 to-transparent'
              : 'bg-gradient-to-r from-indigo-50/80 via-blue-50/40 to-transparent'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`p-2 rounded-lg border ${
                isDark
                  ? 'bg-indigo-950/60 text-indigo-300 border-indigo-800/70'
                  : 'bg-indigo-100 text-indigo-700 border-indigo-200'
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
            className={`p-1.5 rounded-lg border transition-colors ${
              isDark
                ? 'bg-[#1C222B] hover:bg-[#242B36] text-slate-400 hover:text-slate-200 border-[#2D3542]'
                : 'bg-white hover:bg-slate-50 text-slate-500 hover:text-slate-900 border-slate-300'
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
                  isDark ? 'text-indigo-300' : 'text-indigo-700'
                }`}
              >
                cos(A, B) = (A · B) / (||A|| × ||B||)
              </code>
            </div>

            <div
              className={`flex items-center gap-3 px-4 py-2 rounded-lg border ${
                isDark ? 'bg-[#161B22] border-emerald-800/60' : 'bg-emerald-50 border-emerald-200'
              }`}
            >
              <span className={`text-xs font-medium ${isDark ? 'text-emerald-300' : 'text-emerald-800'}`}>
                Similarity
              </span>
              <span
                className={`text-lg font-mono font-bold tabular-nums ${
                  isDark ? 'text-emerald-400' : 'text-emerald-700'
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
                <span className={isDark ? 'text-blue-400' : 'text-blue-700'}>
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
              <div className="text-xs font-semibold mb-2.5 flex items-center justify-between">
                <span className={isDark ? 'text-teal-400' : 'text-teal-700'}>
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
                          : `rgba(13, 148, 136, ${intensity})`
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
