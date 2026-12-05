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
import { PipelineGuide } from './components/PipelineGuide';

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
  enrichCandidateFromRawText,
  generateSemanticEmbedding
} from './services/openRouterService';
import {
  evaluateCandidateForJob,
  calculateCosineSimilarity,
  isDenseNeuralEmbedding,
  detectEmbeddingKind
} from './services/vectorEngine';
import { upsertCandidateToPinecone, queryPineconeForJob } from './services/pineconeService';
import * as supabaseApi from './services/supabaseApi';

export const App: React.FC = () => {
  const [jobs, setJobs] = useState<JobDescription[]>(INITIAL_JOBS);
  const [selectedJob, setSelectedJob] = useState<JobDescription>(INITIAL_JOBS[0]);
  const [candidates, setCandidates] = useState<Candidate[]>(INITIAL_CANDIDATES.slice(0, 2));
  const [apiSettings, setApiSettings] = useState<ApiSettings>(DEFAULT_API_SETTINGS);
  const [savedScores, setSavedScores] = useState<Record<string, CandidateScore>>({});
  const [pineconeScores, setPineconeScores] = useState<Record<string, number>>({});
  const [ownedCandidateIds, setOwnedCandidateIds] = useState<string[]>(() =>
    supabaseApi.getOwnedCandidateIds()
  );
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
      const status = supabaseApi.getBackendStatus();
      setBackendStatus(status);

      if (loadedCandidates.length > 0) {
        const enriched = loadedCandidates.map(enrichCandidateFromRawText);
        setCandidates(enriched);
        // In local-fallback mode, all non-demo candidates in this browser belong to this user
        if (status.mode === 'local-fallback') {
          enriched.forEach((c) => {
            if (!c.id.startsWith('22222222-2222-4222-8222-')) {
              supabaseApi.addOwnedCandidateId(c.id);
            }
          });
          setOwnedCandidateIds(supabaseApi.getOwnedCandidateIds());
        }
      }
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

      // Generate 1536-dim embedding for active job if missing, or heal legacy Math.sin/local hash
      // vectors when live OpenRouter embeddings are enabled
      let jobVec = selectedJob.embedding;
      const jobKind = detectEmbeddingKind(jobVec);
      const shouldGenerateDense =
        apiSettings.useLiveApi &&
        Boolean(apiSettings.openRouterApiKey.trim()) &&
        jobKind !== 'openai-dense';

      if (!jobVec || jobVec.length !== 1536 || jobKind === 'legacy-hash' || shouldGenerateDense) {
        jobVec = await generateSemanticEmbedding(
          `${selectedJob.title}\nRequired Skills: ${selectedJob.requiredSkills.join(', ')}\n${selectedJob.description}`,
          apiSettings
        );
        if (!mounted) return;
        setJobs((prev) =>
          prev.map((j) => (j.id === selectedJob.id ? { ...j, embedding: jobVec } : j))
        );
        setSelectedJob((prev) => (prev.id === selectedJob.id ? { ...prev, embedding: jobVec } : prev));
        if (jobVec.length === 1536) {
          void supabaseApi.updateJobEmbedding(selectedJob.id, jobVec);
        }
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
  }, [
    selectedJob.id,
    apiSettings.pineconeApiKey,
    apiSettings.pineconeIndexName,
    apiSettings.openRouterApiKey,
    apiSettings.useLiveApi
  ]);

  // Fixed enterprise dark theme
  const [theme] = useState<ThemeMode>('dark');
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');

  useEffect(() => {
    document.documentElement.classList.add('dark');
    document.body.style.backgroundColor = '#1E293B';
    document.body.style.color = '#F1F5F9';
  }, []);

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

  const topRankedCandidate = useMemo(() => {
    if (candidates.length === 0) return null;
    return [...candidates].sort(
      (a, b) => (candidateScores[b.id]?.overallMatchScore ?? 0) - (candidateScores[a.id]?.overallMatchScore ?? 0)
    )[0];
  }, [candidates, candidateScores]);

  const activeCandidateForModal = useMemo(() => {
    if (!selectedCandidateId) return null;
    const cand = candidates.find((c) => c.id === selectedCandidateId);
    const score = candidateScores[selectedCandidateId];
    if (!cand || !score) return null;
    return { cand, score };
  }, [selectedCandidateId, candidates, candidateScores]);

  // Handlers
  const handleToggleTheme = () => {};

  const handleAddCandidate = async (newCand: Candidate) => {
    const enrichedCand = enrichCandidateFromRawText(newCand);
    const saved = enrichCandidateFromRawText(await supabaseApi.createCandidate(enrichedCand));
    setOwnedCandidateIds(supabaseApi.addOwnedCandidateId(saved.id));
    setCandidates((prev) => [saved, ...prev.filter((c) => c.id !== saved.id)]);

    // Upsert candidate vector to Pinecone and immediately sync cosine when vector spaces match
    let matchedPineconeCosine: number | undefined;
    if (
      saved.embedding &&
      selectedJob.embedding &&
      isDenseNeuralEmbedding(saved.embedding) === isDenseNeuralEmbedding(selectedJob.embedding)
    ) {
      matchedPineconeCosine = calculateCosineSimilarity(saved.embedding, selectedJob.embedding);
    }

    void upsertCandidateToPinecone(saved, apiSettings).then((upserted) => {
      if (upserted && typeof matchedPineconeCosine === 'number') {
        setPineconeScores((prev) => ({
          ...prev,
          [saved.id]: matchedPineconeCosine!
        }));
      }
    });

    // Baseline semantic score immediately using consistent vector space
    const initialScore = evaluateCandidateForJob(saved, selectedJob, undefined, matchedPineconeCosine);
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
          const enriched = evaluateCandidateForJob(
            saved,
            selectedJob,
            {
              ...initialScore,
              aiRationale: aiRes.rationale,
              suggestedInterviewQuestions: aiRes.questions,
              matchedSkills: aiRes.matchedSkills || initialScore.matchedSkills,
              missingSkills: aiRes.missingSkills || initialScore.missingSkills,
              skillMatchDetails: aiRes.skillMatchDetails || initialScore.skillMatchDetails
            },
            matchedPineconeCosine
          );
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

  const handleVerifyAndClaimResume = (candidateId: string, emailInput: string): boolean => {
    const target = candidates.find((c) => c.id === candidateId);
    if (!target || !target.email) return false;
    const isDemo = target.id.startsWith('22222222-2222-4222-8222-');
    if (isDemo) return false;
    if (target.email.trim().toLowerCase() === emailInput.trim().toLowerCase()) {
      setOwnedCandidateIds(supabaseApi.addOwnedCandidateId(candidateId));
      return true;
    }
    return false;
  };

  const handleDeleteCandidate = async (cand: Candidate) => {
    if (!ownedCandidateIds.includes(cand.id)) return;
    await supabaseApi.deleteCandidate(cand.id);
    setOwnedCandidateIds(supabaseApi.getOwnedCandidateIds());
    setCandidates((prev) => prev.filter((c) => c.id !== cand.id));
    setSavedScores((prev) =>
      Object.fromEntries(Object.entries(prev).filter(([, s]) => s.candidateId !== cand.id))
    );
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

  return (
    <div className="min-h-screen flex flex-col font-sans bg-surface-main text-ink-primary">
      {/* Navigation Header */}
      <Header
        apiSettings={apiSettings}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenVectorVisualizer={() => setVectorModalCand(topRankedCandidate)}
      />

      {/* Main Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-7 space-y-4 sm:space-y-6">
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
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-stretch">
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

            <PipelineGuide selectedJob={selectedJob} defaultOpen={true} />

            <CandidateLeaderboard
              candidates={candidates}
              scores={candidateScores}
              selectedJob={selectedJob}
              ownedCandidateIds={ownedCandidateIds}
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

            <div className="p-4 sm:p-6 rounded-lg border border-line bg-surface-card shadow-sm">
              <div className="mb-4">
                <h3 className="text-base font-semibold text-ink-primary">All Open Roles</h3>
                <p className="text-xs mt-0.5 text-ink-secondary">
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
                          ? 'border-accent-teal bg-surface-card'
                          : 'bg-surface-secondary border-line hover:bg-surface-card/70'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-semibold text-sm leading-snug text-ink-primary">
                            {job.title}
                          </h4>
                          {isSelected && (
                            <span className="text-[11px] font-medium px-2 py-0.5 rounded shrink-0 bg-accent-teal text-white">
                              Active
                            </span>
                          )}
                        </div>
                        <p className="text-xs mt-1 text-ink-secondary">
                          {job.department} · {job.location}
                        </p>
                      </div>

                      <div className="mt-4 pt-3 border-t border-line flex items-center justify-between gap-2">
                        <span className="text-xs font-medium tabular-nums text-ink-secondary">
                          {job.minExperienceYears}+ yrs experience
                        </span>
                        <div className="flex items-center gap-1.5">
                          {jobs.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleDeleteJob(job)}
                              className="p-1.5 rounded-md border border-line bg-transparent text-ink-secondary hover:text-accent-danger hover:border-accent-danger/50 hover:bg-accent-danger/10 transition-colors"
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
                                ? 'bg-transparent text-ink-primary border border-line hover:bg-surface-secondary'
                                : 'bg-accent-teal hover:bg-accent-tealHover text-white'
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
            <div className="p-4 sm:p-5 rounded-lg border border-line bg-surface-card shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-semibold text-ink-primary">Semantic Vector Matrix</h3>
                <p className="text-xs mt-0.5 text-ink-secondary">
                  Compare 1536-dimensional L2-normalized candidate embeddings against the active job description.
                </p>
              </div>
              <button
                type="button"
                disabled={!topRankedCandidate}
                onClick={() => setVectorModalCand(topRankedCandidate)}
                className="px-4 py-2 rounded-md text-xs font-medium text-white bg-accent-teal hover:bg-accent-tealHover transition-colors shrink-0 disabled:opacity-50"
              >
                Inspect Top Candidate Matrix
              </button>
            </div>

            <PipelineGuide selectedJob={selectedJob} defaultOpen={true} />

            <CandidateLeaderboard
              candidates={candidates}
              scores={candidateScores}
              selectedJob={selectedJob}
              ownedCandidateIds={ownedCandidateIds}
              theme={theme}
              onSelectCandidate={(cand) => setSelectedCandidateId(cand.id)}
              onOpenVectorVisualizer={(cand) => setVectorModalCand(cand)}
              onDeleteCandidate={handleDeleteCandidate}
            />
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-line bg-surface-nav py-4 px-4 sm:px-6 text-xs text-ink-secondary text-center sm:text-left">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <p>TalentFit · Resume Parsing &amp; Semantic Candidate Scoring</p>
          <p className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                backendStatus.mode === 'supabase' ? 'bg-accent-sage' : 'bg-accent-amber'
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
          isOwnResume={ownedCandidateIds.includes(activeCandidateForModal.cand.id)}
          canClaimByEmail={
            Boolean(activeCandidateForModal.cand.email) &&
            !activeCandidateForModal.cand.id.startsWith('22222222-2222-4222-8222-')
          }
          theme={theme}
          apiSettings={apiSettings}
          onSaveAiEvaluation={(res) =>
            handleSaveAiEvaluation(activeCandidateForModal.cand.id, selectedJob.id, res)
          }
          onVerifyAndClaim={handleVerifyAndClaimResume}
          onDeleteResume={handleDeleteCandidate}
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
