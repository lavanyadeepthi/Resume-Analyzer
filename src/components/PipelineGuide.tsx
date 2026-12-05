import React, { useState } from 'react';
import { ChevronDown, FileSearch, Cpu, GitBranch, Sliders, Info } from 'lucide-react';
import { JobDescription } from '../types';

interface PipelineGuideProps {
  selectedJob: JobDescription;
  defaultOpen?: boolean;
}

export const PipelineGuide: React.FC<PipelineGuideProps> = ({
  selectedJob,
  defaultOpen = false
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  const steps = [
    {
      step: '01',
      title: 'Resume & Project Extraction',
      icon: <FileSearch className="w-4 h-4 text-accent-amber" />,
      desc: 'Reads PDF, Google Drive, or pasted resumes and extracts contact info, listed skills, formal experience, and hands-on projects with technologies used.'
    },
    {
      step: '02',
      title: '1536-Dim Semantic Embeddings',
      icon: <Cpu className="w-4 h-4 text-accent-sage" />,
      desc: 'Encodes the Job Description and candidate profile (skills + projects + experience) into normalized 1536-dim vectors for cosine similarity via OpenRouter & Pinecone/pgvector.'
    },
    {
      step: '03',
      title: 'Meaning & Project Skill Matching',
      icon: <GitBranch className="w-4 h-4 text-[#C6DEF4]" />,
      desc: 'Evaluates required JD skills against both Skills and Project Tech Stacks using semantic meaning (e.g., TypeScript implies JavaScript; Tailwind implies CSS3) instead of naive substring guesses.'
    },
    {
      step: '04',
      title: 'Weighted Overall Fit Score',
      icon: <Sliders className="w-4 h-4 text-accent-sage" />,
      desc: `Combines Technical (${selectedJob.weights.technicalSkills}%), Experience & Projects (${selectedJob.weights.experience}%), Soft Skills (${selectedJob.weights.softSkills}%), and Education (${selectedJob.weights.education}%). Each candidate is scored independently.`
    }
  ];

  return (
    <section className="bg-surface-card border border-line rounded-lg shadow-sm overflow-hidden transition-colors">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-4 sm:px-6 py-3 sm:py-3.5 flex items-center justify-between gap-3 sm:gap-4 text-left hover:bg-surface-secondary/50 transition-colors"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <Info className="w-4 h-4 text-accent-amber shrink-0" />
          <div className="min-w-0">
            <span className="text-xs font-semibold text-ink-primary">
              How This Pipeline Scores Candidates
            </span>
            <span className="hidden sm:inline text-xs text-ink-secondary ml-2">
              — 4-stage extraction, project-tech verification, 1536-dim cosine similarity &amp; weighted fit
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-medium text-ink-secondary shrink-0">
          <span>{isOpen ? 'Hide Guide' : 'Explain Pipeline'}</span>
          <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </div>
      </button>

      {isOpen && (
        <div className="px-4 sm:px-6 pb-4 sm:pb-5 pt-2 border-t border-line space-y-3 sm:space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
            {steps.map((item) => (
              <div
                key={item.step}
                className="bg-surface-secondary border border-line rounded-lg p-3 sm:p-4 space-y-1.5 sm:space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded bg-surface-nav border border-line text-accent-amber">
                    Step {item.step}
                  </span>
                  {item.icon}
                </div>
                <h4 className="text-xs font-semibold text-ink-primary">{item.title}</h4>
                <p className="text-[11px] leading-relaxed text-ink-secondary">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="text-[11px] text-ink-secondary bg-surface-nav/70 border border-line rounded-md px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span>
              <strong className="text-ink-primary">Note on Scores:</strong> Each candidate&apos;s{' '}
              <span className="text-ink-primary font-medium">Overall Fit %</span> is fixed for their resume against the selected JD;{' '}
              <span className="text-ink-primary font-medium">Pool Average Fit</span> updates automatically as new applicants upload resumes.
            </span>
          </div>
        </div>
      )}
    </section>
  );
};
