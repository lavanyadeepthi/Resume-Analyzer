import React, { useState, useMemo, useEffect } from 'react';
import { Trash2 } from 'lucide-react';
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
import {
  Candidate,
  JobDescription,
  CandidateScore,
  ApiSettings,
  ThemeMode,
  ActiveTab,
  SkillMatchDetail
} from './types';
import {
  analyzeResumeWithOpenRouter,
  DEFAULT_API_SETTINGS,
  generateSemanticEmbedding
} from './services/openRouterService';
import { evaluateCandidateForJob } from './services/vectorEngine';
import { upsertCandidateToPinecone, queryPineconeForJob } from './services/pineconeService';
import * as supabaseApi from './services/supabaseApi';

export const App: React.FC = () => {
  const [jobs, setJobs] = useState<JobDescription[]>(INITIAL_JOBS);
  const [selectedJob, setSelectedJob] = useState<JobDescription>(INITIAL_JOBS[0]);
  const [candidates, setCandidates] = useState<Candidate[]>(INITIAL_CANDIDATES);
  const [apiSettings, setApiSettings] = useState<ApiSettings>(DEFAULT_API_SETTINGS);
  const [savedScores, setSavedScores] = useState<Record<string, CandidateScore>>({});
  const [pineconeScores, setPineconeScores] = useState<Record<string, number>>({});
  const [backendStatus, setBackendStatus] = useState<{ mode: supabaseApi.BackendMode; error: string | null }>({
    mode: 'supabase',
    error: null
  });

  // Load jobs & candidates from Supabase (with automatic localStorage fallback)
  useEffect(() => {
    let mounted = true;
    async function loadData() {
      const [loadedJobs, loadedCandidates] = await Promise.all([
        supabaseApi.fetchJobs(),
        supabaseApi.fetchCandidates()
      ]);

      if (!mounted) return;
      if (loadedJobs.length > 0) {
        setJobs(loadedJobs);
        setSelectedJob(loadedJobs[0]);
      }
      if (loadedCandidates.length > 0) {
        setCandidates(loadedCandidates);
      }
      setBackendStatus(supabaseApi.getBackendStatus());
    }
    loadData();
    return () => {
      mounted = false;
    };
  }, []);

  // Load cached/persisted scores & query Pinecone whenever selectedJob changes
  useEffect(() => {
    let mounted = true;
    async function syncJobEvaluation() {
      const jobScores = await supabaseApi.fetchScoresForJob(selectedJob.id);
      if (!mounted) return;

      setSavedScores((prev) => {
        const next = { ...prev };
        jobScores.forEach((s) => {
          next[`${s.candidateId}_${s.jobId}`] = s;
        });
        return next;
      });
      setBackendStatus(supabaseApi.getBackendStatus());

      // Generate real 1536-dim embedding for active job if missing
      let jobVec = selectedJob.embedding;
      if (!jobVec || jobVec.length !== 1536) {
        jobVec = await generateSemanticEmbedding(
          `${selectedJob.title}\nRequired Skills: ${selectedJob.requiredSkills.join(', ')}\n${selectedJob.description}`,
          apiSettings
        );
        if (!mounted) return;
        setJobs((prev) =>
          prev.map((j) => (j.id === selectedJob.id ? { ...j, embedding: jobVec } : j))
        );
        setSelectedJob((prev) => (prev.id === selectedJob.id ? { ...prev, embedding: jobVec } : prev));
      }

      // Query Pinecone if configured
      if (jobVec && jobVec.length === 1536) {
        const matches = await queryPineconeForJob(jobVec, apiSettings);
        if (mounted && matches) {
          setPineconeScores(matches);
        }
      }
    }
    syncJobEvaluation();
    return () => {
      mounted = false;
    };
  }, [selectedJob.id, apiSettings.pineconeApiKey, apiSettings.pineconeIndexName]);

  // Theme & Navigation Tabs State
  const [theme, setTheme] = useState<ThemeMode>('light');
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');

  useEffect(() => {
    document.body.style.backgroundColor = theme === 'dark' ? '#111315' : '#F7F7F5';
    document.body.style.color = theme === 'dark' ? '#F5F5F4' : '#1C1917';
  }, [theme]);

  // Active Modals
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(null);
  const [vectorModalCand, setVectorModalCand] = useState<Candidate | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Dynamic candidate scores calculation
  const candidateScores = useMemo(() => {
    const scoreMap: Record<string, CandidateScore> = {};
    candidates.forEach((cand) => {
      const cached = savedScores[`${cand.id}_${selectedJob.id}`];
      const pineconeCosine = pineconeScores[cand.id];
      scoreMap[cand.id] = evaluateCandidateForJob(cand, selectedJob, cached, pineconeCosine);
    });
    return scoreMap;
  }, [candidates, selectedJob, savedScores, pineconeScores]);

  const activeCandidateForModal = useMemo(() => {
    if (!selectedCandidateId) return null;
    const cand = candidates.find((c) => c.id === selectedCandidateId);
    const score = candidateScores[selectedCandidateId];
    if (!cand || !score) return null;
    return { cand, score };
  }, [selectedCandidateId, candidates, candidateScores]);

  // Handlers
  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const handleAddCandidate = async (newCand: Candidate) => {
    const saved = await supabaseApi.createCandidate(newCand);
    setCandidates((prev) => [saved, ...prev.filter((c) => c.id !== saved.id)]);

    // Upsert candidate vector to Pinecone if configured
    void upsertCandidateToPinecone(saved, apiSettings);

    // Baseline semantic score immediately
    const initialScore = evaluateCandidateForJob(saved, selectedJob);
    await supabaseApi.upsertScore(initialScore);
    setSavedScores((prev) => ({
      ...prev,
      [`${saved.id}_${selectedJob.id}`]: initialScore
    }));
    setBackendStatus(supabaseApi.getBackendStatus());

    // Run OpenRouter semantic skill evaluation automatically in background when live API is enabled
    if (apiSettings.useLiveApi && apiSettings.openRouterApiKey.trim()) {
      analyzeResumeWithOpenRouter(saved, selectedJob, apiSettings)
        .then(async (aiRes) => {
          const enriched = evaluateCandidateForJob(saved, selectedJob, {
            ...initialScore,
            aiRationale: aiRes.rationale,
            suggestedInterviewQuestions: aiRes.questions,
            matchedSkills: aiRes.matchedSkills || initialScore.matchedSkills,
            missingSkills: aiRes.missingSkills || initialScore.missingSkills,
            skillMatchDetails: aiRes.skillMatchDetails || initialScore.skillMatchDetails
          });
          await supabaseApi.upsertScore(enriched);
          setSavedScores((prev) => ({
            ...prev,
            [`${saved.id}_${selectedJob.id}`]: enriched
          }));
        })
        .catch(() => {
          // Keep baseline semantic score
        });
    }
  };

  const handleDeleteCandidate = async (cand: Candidate) => {
    await supabaseApi.deleteCandidate(cand.id);
    setCandidates((prev) => prev.filter((c) => c.id !== cand.id));
    if (selectedCandidateId === cand.id) {
      setSelectedCandidateId(null);
    }
    if (vectorModalCand?.id === cand.id) {
      setVectorModalCand(null);
    }
    setBackendStatus(supabaseApi.getBackendStatus());
  };

  const handleCreateJob = async (newJob: JobDescription) => {
    const saved = await supabaseApi.createJob(newJob);
    setJobs((prev) => [saved, ...prev.filter((j) => j.id !== saved.id)]);
    setSelectedJob(saved);
    setBackendStatus(supabaseApi.getBackendStatus());
  };

  const handleDeleteJob = async (job: JobDescription) => {
    if (jobs.length <= 1) return;
    await supabaseApi.deleteJob(job.id);
    const remaining = jobs.filter((j) => j.id !== job.id);
    setJobs(remaining);
    if (selectedJob.id === job.id && remaining.length > 0) {
      setSelectedJob(remaining[0]);
    }
    setBackendStatus(supabaseApi.getBackendStatus());
  };

  const handleSaveAiEvaluation = async (
    candidateId: string,
    jobId: string,
    result: {
      rationale: string;
      questions: string[];
      matchedSkills?: string[];
      missingSkills?: string[];
      skillMatchDetails?: SkillMatchDetail[];
    }
  ) => {
    const cand = candidates.find((c) => c.id === candidateId);
    const base = candidateScores[candidateId];
    if (!base || !cand) return;

    const updatedScore = evaluateCandidateForJob(
      cand,
      selectedJob,
      {
        ...base,
        aiRationale: result.rationale,
        suggestedInterviewQuestions: result.questions,
        matchedSkills: result.matchedSkills || base.matchedSkills,
        missingSkills: result.missingSkills || base.missingSkills,
        skillMatchDetails: result.skillMatchDetails || base.skillMatchDetails,
        scoredAt: new Date().toISOString()
      },
      pineconeScores[candidateId]
    );

    const persisted = await supabaseApi.upsertScore(updatedScore);
    setSavedScores((prev) => ({
      ...prev,
      [`${candidateId}_${jobId}`]: {
        ...updatedScore,
        id: persisted.id
      }
    }));
    setBackendStatus(supabaseApi.getBackendStatus());
  };

  const isDark = theme === 'dark';

  return (
    <div
      className={`min-h-screen flex flex-col font-sans transition-colors ${
        isDark ? 'bg-[#111315] text-stone-100' : 'bg-[#F7F7F5] text-stone-900'
      }`}
    >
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

      {/* Main Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-7 space-y-6">
        {/* Top Metric Summary */}
        <StatsOverview
          selectedJob={selectedJob}
          candidateCount={candidates.length}
          scores={candidateScores}
          theme={theme}
        />

        {/* Tab 1: Pipeline View */}
        {activeTab === 'dashboard' && (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-6 flex">
                <div className="w-full">
                  <JobSelector
                    jobs={jobs}
                    selectedJob={selectedJob}
                    apiSettings={apiSettings}
                    theme={theme}
                    onSelectJob={setSelectedJob}
                    onCreateJob={handleCreateJob}
                  />
                </div>
              </div>

              <div className="lg:col-span-6 flex">
                <div className="w-full">
                  <ResumeUploader
                    onAddCandidate={handleAddCandidate}
                    apiSettings={apiSettings}
                    theme={theme}
                  />
                </div>
              </div>
            </div>

            <CandidateLeaderboard
              candidates={candidates}
              scores={candidateScores}
              selectedJob={selectedJob}
              theme={theme}
              onSelectCandidate={(cand) => setSelectedCandidateId(cand.id)}
              onOpenVectorVisualizer={(cand) => setVectorModalCand(cand)}
              onDeleteCandidate={handleDeleteCandidate}
            />
          </>
        )}

        {/* Tab 2: Open Roles Manager */}
        {activeTab === 'jobs' && (
          <div className="space-y-6">
            <JobSelector
              jobs={jobs}
              selectedJob={selectedJob}
              apiSettings={apiSettings}
              theme={theme}
              onSelectJob={setSelectedJob}
              onCreateJob={handleCreateJob}
            />

            <div
              className={`p-6 rounded-lg border transition-colors ${
                isDark
                  ? 'bg-[#181B20] border-[#2A2E37]'
                  : 'bg-white border-stone-200/90 shadow-[0_1px_2px_rgba(28,25,23,0.04)]'
              }`}
            >
              <div className="mb-4">
                <h3 className="text-base font-semibold">All Open Roles</h3>
                <p className={`text-xs mt-0.5 ${isDark ? 'text-stone-400' : 'text-stone-500'}`}>
                  Select a position to re-score the candidate pipeline against its requirements.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {jobs.map((job) => {
                  const isSelected = job.id === selectedJob.id;
                  return (
                    <div
                      key={job.id}
                      className={`p-4 rounded-lg border flex flex-col justify-between transition-colors ${
                        isSelected
                          ? isDark
                            ? 'border-[#5B8EC9] bg-[#1E2A38]'
                            : 'border-[#1E3A5F] bg-[#F2F5F9]'
                          : isDark
                          ? 'bg-[#13161A] border-[#252932]'
                          : 'bg-[#FAFAF8] border-stone-200'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-semibold text-sm leading-snug">{job.title}</h4>
                          {isSelected && (
                            <span
                              className={`text-[11px] font-medium px-2 py-0.5 rounded-full shrink-0 ${
                                isDark ? 'bg-[#2C5282] text-stone-100' : 'bg-[#1E3A5F] text-white'
                              }`}
                            >
                              Active
                            </span>
                          )}
                        </div>
                        <p className={`text-xs mt-1 ${isDark ? 'text-stone-400' : 'text-stone-500'}`}>
                          {job.department} · {job.location}
                        </p>
                      </div>

                      <div
                        className={`mt-4 pt-3 border-t flex items-center justify-between gap-2 ${
                          isDark ? 'border-[#2A2E37]' : 'border-stone-200/60'
                        }`}
                      >
                        <span
                          className={`text-xs font-medium tabular-nums ${
                            isDark ? 'text-stone-300' : 'text-stone-600'
                          }`}
                        >
                          {job.minExperienceYears}+ yrs experience
                        </span>
                        <div className="flex items-center gap-1.5">
                          {jobs.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleDeleteJob(job)}
                              className={`p-1.5 rounded-md border transition-colors ${
                                isDark
                                  ? 'bg-[#1E2229] hover:bg-rose-950/50 text-stone-400 hover:text-rose-300 border-[#303641]'
                                  : 'bg-white hover:bg-rose-50 text-stone-400 hover:text-rose-700 border-stone-200'
                              }`}
                              title="Delete Role"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedJob(job);
                              setActiveTab('dashboard');
                            }}
                            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                              isSelected
                                ? isDark
                                  ? 'bg-[#262B33] text-stone-200 hover:bg-[#303641]'
                                  : 'bg-white text-stone-700 border border-stone-300 hover:bg-stone-50'
                                : isDark
                                ? 'bg-[#2C5282] hover:bg-[#23436B] text-white'
                                : 'bg-[#1E3A5F] hover:bg-[#162D4A] text-white'
                            }`}
                          >
                            {isSelected ? 'View Pipeline' : 'Set Active'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Similarity Matrix Inspection */}
        {activeTab === 'vectors' && (
          <div className="space-y-4">
            <div
              className={`p-5 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                isDark
                  ? 'bg-[#181B20] border-[#2A2E37]'
                  : 'bg-white border-stone-200/90 shadow-[0_1px_2px_rgba(28,25,23,0.04)]'
              }`}
            >
              <div>
                <h3 className="text-base font-semibold">Semantic Vector Matrix</h3>
                <p className={`text-xs mt-0.5 ${isDark ? 'text-stone-400' : 'text-stone-500'}`}>
                  Compare 1536-dimensional L2-normalized candidate embeddings against the active job description.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setVectorModalCand(candidates[0] || null)}
                className={`px-4 py-2 rounded-md text-xs font-medium text-white transition-colors shrink-0 ${
                  isDark ? 'bg-[#2C5282] hover:bg-[#23436B]' : 'bg-[#1E3A5F] hover:bg-[#162D4A]'
                }`}
              >
                Inspect Top Candidate Matrix
              </button>
            </div>

            <CandidateLeaderboard
              candidates={candidates}
              scores={candidateScores}
              selectedJob={selectedJob}
              theme={theme}
              onSelectCandidate={(cand) => setSelectedCandidateId(cand.id)}
              onOpenVectorVisualizer={(cand) => setVectorModalCand(cand)}
              onDeleteCandidate={handleDeleteCandidate}
            />
          </div>
        )}
      </main>

      {/* Footer */}
      <footer
        className={`border-t py-4 px-6 text-xs ${
          isDark ? 'bg-[#15181C] border-[#2A2E37] text-stone-400' : 'bg-white border-stone-200 text-stone-500'
        }`}
      >
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <p>TalentFit · Resume Parsing &amp; Semantic Candidate Scoring</p>
          <p className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                backendStatus.mode === 'supabase' ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
            />
            <span>
              {backendStatus.mode === 'supabase'
                ? 'Database: Supabase Connected'
                : 'Storage: Local Persistence (Run schema.sql in Supabase SQL Editor to sync DB)'}
            </span>
          </p>
        </div>
      </footer>

      {/* Candidate Evaluation Modal */}
      {activeCandidateForModal && (
        <CandidateDetailModal
          candidate={activeCandidateForModal.cand}
          score={activeCandidateForModal.score}
          job={selectedJob}
          theme={theme}
          apiSettings={apiSettings}
          onSaveAiEvaluation={(res) =>
            handleSaveAiEvaluation(activeCandidateForModal.cand.id, selectedJob.id, res)
          }
          onClose={() => setSelectedCandidateId(null)}
        />
      )}

      {/* Vector Visualizer Modal */}
      {vectorModalCand && (
        <VectorVisualizerModal
          candidate={vectorModalCand}
          job={selectedJob}
          theme={theme}
          onClose={() => setVectorModalCand(null)}
        />
      )}

      {/* Settings Modal */}
      {isSettingsOpen && (
        <ApiSettingsModal
          settings={apiSettings}
          theme={theme}
          onSave={setApiSettings}
          onClose={() => setIsSettingsOpen(false)}
        />
      )}
    </div>
  );
};
