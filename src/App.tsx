import React, { useState, useMemo } from 'react';
import { Header } from './components/Header';
import { StatsOverview } from './components/StatsOverview';
import { JobSelector } from './components/JobSelector';
import { ResumeUploader } from './components/ResumeUploader';
import { CandidateLeaderboard } from './components/CandidateLeaderboard';
import { CandidateDetailModal } from './components/CandidateDetailModal';
import { VectorVisualizerModal } from './components/VectorVisualizerModal';
import { ApiSettingsModal } from './components/ApiSettingsModal';

import { INITIAL_JOBS } from './data/mockJobs';
import { INITIAL_CANDIDATES } from './data/mockCandidates';
import { Candidate, JobDescription, CandidateScore, ApiSettings, ThemeMode, ActiveTab } from './types';
import { DEFAULT_API_SETTINGS } from './services/openRouterService';
import { scoreCandidateForJob } from './services/vectorEngine';

export const App: React.FC = () => {
  const [jobs, setJobs] = useState<JobDescription[]>(INITIAL_JOBS);
  const [selectedJob, setSelectedJob] = useState<JobDescription>(INITIAL_JOBS[0]);
  const [candidates, setCandidates] = useState<Candidate[]>(INITIAL_CANDIDATES);
  const [apiSettings, setApiSettings] = useState<ApiSettings>(DEFAULT_API_SETTINGS);

  // Theme & Navigation Tabs State - Default to half-white light theme
  const [theme, setTheme] = useState<ThemeMode>('light');
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');

  // Active Modals
  const [selectedCandidate, setSelectedCandidate] = useState<{ cand: Candidate; score: CandidateScore } | null>(null);
  const [vectorModalCand, setVectorModalCand] = useState<Candidate | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Dynamic candidate scores calculation
  const candidateScores = useMemo(() => {
    const scoreMap: Record<string, CandidateScore> = {};
    candidates.forEach((cand) => {
      scoreMap[cand.id] = scoreCandidateForJob(cand, selectedJob);
    });
    return scoreMap;
  }, [candidates, selectedJob]);

  // Handlers
  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const handleAddCandidate = (newCand: Candidate) => {
    setCandidates((prev) => [newCand, ...prev]);
  };

  const handleCreateJob = (newJob: JobDescription) => {
    setJobs((prev) => [newJob, ...prev]);
  };

  const isDark = theme === 'dark';

  return (
    <div className={`min-h-screen flex flex-col font-sans transition-colors ${
      isDark ? 'bg-[#09090b] text-[#fafafa]' : 'bg-[#f8fafc] text-[#0f172a]'
    }`}>
      {/* Navigation Header */}
      <Header
        apiSettings={apiSettings}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenVectorVisualizer={() => setVectorModalCand(candidates[0] || null)}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-6 space-y-6">
        {/* Top Metric Summary */}
        <StatsOverview
          selectedJob={selectedJob}
          candidateCount={candidates.length}
          scores={candidateScores}
          theme={theme}
        />

        {/* Tab 1: Dashboard View */}
        {activeTab === 'dashboard' && (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-6">
                <JobSelector
                  jobs={jobs}
                  selectedJob={selectedJob}
                  theme={theme}
                  onSelectJob={setSelectedJob}
                  onCreateJob={handleCreateJob}
                />
              </div>

              <div className="lg:col-span-6">
                <ResumeUploader onAddCandidate={handleAddCandidate} theme={theme} />
              </div>
            </div>

            <CandidateLeaderboard
              candidates={candidates}
              scores={candidateScores}
              selectedJob={selectedJob}
              theme={theme}
              onSelectCandidate={(cand, score) => setSelectedCandidate({ cand, score })}
              onOpenVectorVisualizer={(cand) => setVectorModalCand(cand)}
            />
          </>
        )}

        {/* Tab 2: Job Openings Manager */}
        {activeTab === 'jobs' && (
          <div className="space-y-6">
            <JobSelector
              jobs={jobs}
              selectedJob={selectedJob}
              theme={theme}
              onSelectJob={setSelectedJob}
              onCreateJob={handleCreateJob}
            />
            
            <div className={`p-6 rounded-none border ${isDark ? 'bg-[#121215] border-[#27272a]' : 'bg-white border-slate-200 shadow-sm'}`}>
              <h3 className="text-base font-bold mb-3">Job Openings Overview</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {jobs.map((job) => (
                  <div key={job.id} className={`p-4 rounded-none border ${
                    job.id === selectedJob.id
                      ? 'border-blue-600 bg-blue-50/60'
                      : isDark ? 'bg-[#09090b] border-[#27272a]' : 'bg-slate-50 border-slate-200'
                  }`}>
                    <h4 className="font-bold text-sm">{job.title}</h4>
                    <p className="text-xs text-slate-500 mt-1">{job.department} • {job.location}</p>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-xs font-mono font-semibold text-blue-600">{job.minExperienceYears}+ Yrs Exp</span>
                      <button
                        onClick={() => {
                          setSelectedJob(job);
                          setActiveTab('dashboard');
                        }}
                        className="px-3 py-1 bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white rounded-none"
                      >
                        Set Active
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Vector Space Inspection */}
        {activeTab === 'vectors' && (
          <div className={`p-6 rounded-none border space-y-4 ${isDark ? 'bg-[#121215] border-[#27272a]' : 'bg-white border-slate-200 shadow-sm'}`}>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold">Pinecone Vector Space Matrix</h3>
                <p className="text-xs text-slate-500">Inspect 1536-dimensional L2 normalized embeddings and cosine similarity values</p>
              </div>
              <button
                onClick={() => setVectorModalCand(candidates[0] || null)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white rounded-none"
              >
                Inspect Selected Vector
              </button>
            </div>

            <CandidateLeaderboard
              candidates={candidates}
              scores={candidateScores}
              selectedJob={selectedJob}
              theme={theme}
              onSelectCandidate={(cand, score) => setSelectedCandidate({ cand, score })}
              onOpenVectorVisualizer={(cand) => setVectorModalCand(cand)}
            />
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className={`border-t py-4 px-6 text-center text-xs ${
        isDark ? 'bg-[#09090b] border-[#27272a] text-zinc-500' : 'bg-white border-slate-200 text-slate-500'
      }`}>
        <p>TalentFit AI • Enterprise Candidate Ranking Platform powered by Pinecone Vector DB & OpenRouter API</p>
      </footer>

      {/* Assessment Modal */}
      {selectedCandidate && (
        <CandidateDetailModal
          candidate={selectedCandidate.cand}
          score={selectedCandidate.score}
          job={selectedJob}
          onClose={() => setSelectedCandidate(null)}
        />
      )}

      {/* Vector Visualizer Modal */}
      {vectorModalCand && (
        <VectorVisualizerModal
          candidate={vectorModalCand}
          job={selectedJob}
          onClose={() => setVectorModalCand(null)}
        />
      )}

      {/* Settings Modal */}
      {isSettingsOpen && (
        <ApiSettingsModal
          settings={apiSettings}
          onSave={setApiSettings}
          onClose={() => setIsSettingsOpen(false)}
        />
      )}
    </div>
  );
};
