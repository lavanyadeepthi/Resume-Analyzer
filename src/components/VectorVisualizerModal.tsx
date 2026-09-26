import React from 'react';
import { X, Database } from 'lucide-react';
import { Candidate, JobDescription } from '../types';
import { generateTextEmbedding, calculateCosineSimilarity } from '../services/vectorEngine';

interface VectorVisualizerModalProps {
  candidate: Candidate;
  job: JobDescription;
  onClose: () => void;
}

export const VectorVisualizerModal: React.FC<VectorVisualizerModalProps> = ({
  candidate,
  job,
  onClose
}) => {
  const candidateVec = candidate.embedding || generateTextEmbedding(candidate.rawText || candidate.skills.join(' '));
  const jobVec = job.embedding || generateTextEmbedding(`${job.title} ${job.description} ${job.requiredSkills.join(' ')}`);
  const cosineScore = calculateCosineSimilarity(candidateVec, jobVec);

  const sampleDimensions = 64;
  const candSample = candidateVec.slice(0, sampleDimensions);
  const jobSample = jobVec.slice(0, sampleDimensions);

  return (
    <div className="fixed inset-0 z-50 bg-[#09090b]/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[#121215] border border-[#27272a] rounded-none w-full max-w-3xl overflow-hidden shadow-2xl relative">
        {/* Header */}
        <div className="bg-[#121215] border-b border-[#27272a] p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-950/60 text-blue-400 border border-blue-800/80 rounded-none">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
                Pinecone Vector Embeddings Matrix
              </h3>
              <p className="text-xs text-zinc-400 font-mono">Index: resume-embeddings-1536 (1536-Dimensional Space)</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-none bg-[#18181b] text-zinc-400 hover:text-zinc-200 border border-[#27272a] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Formula Banner */}
          <div className="bg-[#09090b] p-4 rounded-none border border-[#27272a] flex flex-col md:flex-row items-center justify-between gap-4">
            <div>
              <span className="text-[10px] uppercase font-mono text-zinc-400 block">Cosine Distance Formula</span>
              <code className="text-xs font-mono text-blue-400">
                cos(A, B) = (A · B) / (||A|| * ||B||)
              </code>
            </div>

            <div className="flex items-center gap-3 bg-[#18181b] px-4 py-2 rounded-none border border-[#27272a]">
              <span className="text-xs text-zinc-400">Calculated Similarity:</span>
              <span className="text-base font-mono font-bold text-emerald-400">
                {cosineScore.toFixed(4)}
              </span>
            </div>
          </div>

          {/* Matrix Heatmap */}
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs font-semibold text-zinc-300">
              <span>Vector Sub-Space Heatmap (64 / 1536 Dimensions)</span>
              <span className="text-zinc-500 font-mono">L2 Normalized</span>
            </div>

            {/* Candidate Sub-Vector */}
            <div className="bg-[#09090b] p-3.5 rounded-none border border-[#27272a]">
              <div className="text-xs font-mono text-blue-400 mb-2 flex items-center justify-between">
                <span>Candidate: {candidate.fullName} (Vector A)</span>
                <span>L2 Norm: 1.0000</span>
              </div>
              <div className="grid grid-cols-16 sm:grid-cols-32 gap-1">
                {candSample.map((val, idx) => {
                  const intensity = Math.min(1, Math.max(0.1, (val + 0.15) * 3));
                  return (
                    <div
                      key={idx}
                      className="h-4 rounded-none transition-transform hover:scale-125 cursor-pointer"
                      style={{ backgroundColor: `rgba(59, 130, 246, ${intensity})` }}
                      title={`Dim ${idx}: ${val.toFixed(4)}`}
                    />
                  );
                })}
              </div>
            </div>

            {/* Job Sub-Vector */}
            <div className="bg-[#09090b] p-3.5 rounded-none border border-[#27272a]">
              <div className="text-xs font-mono text-emerald-400 mb-2 flex items-center justify-between">
                <span>Job: {job.title} (Vector B)</span>
                <span>L2 Norm: 1.0000</span>
              </div>
              <div className="grid grid-cols-16 sm:grid-cols-32 gap-1">
                {jobSample.map((val, idx) => {
                  const intensity = Math.min(1, Math.max(0.1, (val + 0.15) * 3));
                  return (
                    <div
                      key={idx}
                      className="h-4 rounded-none transition-transform hover:scale-125 cursor-pointer"
                      style={{ backgroundColor: `rgba(16, 185, 129, ${intensity})` }}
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
