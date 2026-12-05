import React, { useState, useRef } from 'react';
import {
  FileText,
  Link2,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Upload
} from 'lucide-react';
import { parseGoogleDriveResume } from '../services/gdriveParser';
import { extractTextFromResumeFile, normalizeResumeText } from '../services/pdfParser';
import {
  generateSemanticEmbedding,
  parseResumeTextWithOpenRouter
} from '../services/openRouterService';
import { generateUuid } from '../services/supabaseApi';
import { ApiSettings, Candidate, ThemeMode } from '../types';

interface ResumeUploaderProps {
  onAddCandidate: (candidate: Candidate) => Promise<void> | void;
  apiSettings: ApiSettings;
  theme?: ThemeMode;
}

export const ResumeUploader: React.FC<ResumeUploaderProps> = ({
  onAddCandidate,
  apiSettings
}) => {
  const [activeTab, setActiveTab] = useState<'file' | 'gdrive' | 'direct'>('file');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [fileCandidateName, setFileCandidateName] = useState('');
  const [driveUrl, setDriveUrl] = useState('');
  const [candidateName, setCandidateName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Direct Text input state
  const [rawText, setRawText] = useState('');
  const [directName, setDirectName] = useState('');

  const inputClass =
    'bg-surface-input text-ink-primary border-line focus:border-accent-teal placeholder:text-ink-secondary/60';

  const buildCandidateFromRawText = async (
    text: string,
    overrideName: string | undefined,
    fileName: string
  ): Promise<Candidate> => {
    const parsed = await parseResumeTextWithOpenRouter(text, overrideName, apiSettings);
    const projectSummary = parsed.workHistory
      .map((w) => `${w.role} (${(w.technologies || []).join(', ')}): ${w.highlights.join(' ')}`)
      .join('\n');
    const embedding = await generateSemanticEmbedding(
      `${parsed.fullName}\nSkills: ${parsed.skills.join(', ')}\nProjects & Experience:\n${projectSummary}\n${text}`,
      apiSettings
    );

    return {
      id: generateUuid(),
      fullName: parsed.fullName,
      email: parsed.email,
      phone: parsed.phone,
      linkedInUrl: parsed.linkedInUrl,
      githubUrl: parsed.githubUrl,
      fileName,
      yearsExperience: parsed.yearsExperience,
      skills: parsed.skills,
      education: parsed.education,
      workHistory: parsed.workHistory,
      rawText: text,
      embedding,
      createdAt: new Date().toISOString()
    };
  };

  const handleFileUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return;

    setIsLoading(true);
    setSuccessMessage(null);
    setErrorMessage(null);

    try {
      const extractedText = await extractTextFromResumeFile(selectedFile);
      const candidate = await buildCandidateFromRawText(
        extractedText,
        fileCandidateName.trim() || undefined,
        selectedFile.name
      );
      await onAddCandidate(candidate);
      setSuccessMessage(`Parsed and indexed ${candidate.fullName} from ${selectedFile.name}.`);
      setSelectedFile(null);
      setFileCandidateName('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to parse uploaded resume file.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) {
      setSelectedFile(dropped);
      setErrorMessage(null);
      setSuccessMessage(null);
    }
  };

  const handleDriveParse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!driveUrl.trim()) return;

    setIsLoading(true);
    setSuccessMessage(null);
    setErrorMessage(null);

    try {
      const parsedCandidate = await parseGoogleDriveResume(
        driveUrl,
        candidateName.trim() || undefined,
        apiSettings
      );
      await onAddCandidate(parsedCandidate);
      setSuccessMessage(`Added ${parsedCandidate.fullName} from Google Drive.`);
      setDriveUrl('');
      setCandidateName('');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to parse Google Drive resume.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDirectParse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawText.trim()) return;

    setIsLoading(true);
    setSuccessMessage(null);
    setErrorMessage(null);

    try {
      const trimmedName = directName.trim() || undefined;
      const candidate = await buildCandidateFromRawText(
        normalizeResumeText(rawText.trim()),
        trimmedName,
        `${(trimmedName || 'Resume').replace(/\s+/g, '_')}.txt`
      );
      await onAddCandidate(candidate);
      setSuccessMessage(`Added and scored profile for ${candidate.fullName}.`);
      setRawText('');
      setDirectName('');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to process resume text.');
    } finally {
      setIsLoading(false);
    }
  };

  const switchTab = (tab: 'file' | 'gdrive' | 'direct') => {
    setActiveTab(tab);
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  return (
    <div className="bg-surface-card border border-line rounded-lg p-4 sm:p-6 shadow-sm h-full flex flex-col justify-between transition-colors">
      <div>
        {/* Card Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-line">
          <div>
            <span className="text-xs font-medium block text-ink-secondary">Candidate Intake</span>
            <h3 className="text-base font-semibold text-ink-primary mt-0.5">Add Resume to Pipeline</h3>
          </div>

          {/* Segmented Mode Switch */}
          <div className="grid grid-cols-3 sm:inline-flex items-center p-1 rounded-md border border-line bg-surface-secondary w-full sm:w-auto">
            <button
              type="button"
              onClick={() => switchTab('file')}
              className={`flex items-center justify-center gap-1.5 px-2 sm:px-2.5 py-1.5 sm:py-1 text-[11px] sm:text-xs font-medium rounded transition-colors ${
                activeTab === 'file'
                  ? 'bg-accent-teal text-white'
                  : 'text-ink-secondary hover:text-ink-primary'
              }`}
            >
              <Upload className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Upload PDF</span>
            </button>

            <button
              type="button"
              onClick={() => switchTab('gdrive')}
              className={`flex items-center justify-center gap-1.5 px-2 sm:px-2.5 py-1.5 sm:py-1 text-[11px] sm:text-xs font-medium rounded transition-colors ${
                activeTab === 'gdrive'
                  ? 'bg-accent-teal text-white'
                  : 'text-ink-secondary hover:text-ink-primary'
              }`}
            >
              <Link2 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Google Drive</span>
            </button>

            <button
              type="button"
              onClick={() => switchTab('direct')}
              className={`flex items-center justify-center gap-1.5 px-2 sm:px-2.5 py-1.5 sm:py-1 text-[11px] sm:text-xs font-medium rounded transition-colors ${
                activeTab === 'direct'
                  ? 'bg-accent-teal text-white'
                  : 'text-ink-secondary hover:text-ink-primary'
              }`}
            >
              <FileText className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Paste Text</span>
            </button>
          </div>
        </div>

        {successMessage && (
          <div className="mt-4 px-3 py-2.5 rounded-md border border-accent-sage/30 bg-accent-sage/10 text-accent-sage text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div className="mt-4 px-3 py-2.5 rounded-md border border-accent-danger/30 bg-accent-danger/10 text-accent-danger text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {activeTab === 'file' && (
          <form onSubmit={handleFileUpload} className="mt-4 space-y-3.5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
              <div className="md:col-span-2">
                <label className="text-xs font-medium mb-1.5 block text-ink-secondary">
                  Resume File (.pdf, .txt, .md)
                </label>
                <label
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-md border border-dashed cursor-pointer text-xs transition-colors ${
                    isDragging
                      ? 'bg-surface-secondary border-accent-teal text-ink-primary'
                      : 'bg-surface-input border-line hover:border-accent-teal hover:bg-surface-secondary/50 text-ink-primary'
                  }`}
                >
                  <span className="truncate text-ink-secondary">
                    {selectedFile ? (
                      <span className="text-ink-primary font-medium">{selectedFile.name}</span>
                    ) : isDragging ? (
                      <span className="text-accent-sage font-medium">Drop resume file here...</span>
                    ) : (
                      'Drag & drop PDF or click to browse...'
                    )}
                  </span>
                  <span className="px-2.5 py-0.5 rounded text-[11px] font-medium shrink-0 bg-surface-secondary border border-line text-ink-primary">
                    Browse
                  </span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.txt,.md,application/pdf,text/plain"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0] || null;
                      setSelectedFile(f);
                      setErrorMessage(null);
                    }}
                  />
                </label>
              </div>

              <div>
                <label className="text-xs font-medium mb-1.5 block text-ink-secondary">
                  Name Override (Optional)
                </label>
                <input
                  type="text"
                  placeholder="Auto-detected from PDF"
                  value={fileCandidateName}
                  onChange={(e) => setFileCandidateName(e.target.value)}
                  className={`w-full text-xs px-3 py-2.5 rounded-md border outline-none transition-colors ${inputClass}`}
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <span className="text-xs text-ink-secondary">
                Extracts actual resume text, computes 1536-dim embeddings, and evaluates semantic skill fit.
              </span>

              <button
                type="submit"
                disabled={isLoading || !selectedFile}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md text-xs font-medium text-white bg-accent-teal hover:bg-accent-tealHover transition-colors disabled:opacity-50 shrink-0"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Parsing PDF...</span>
                  </>
                ) : (
                  <>
                    <span>Parse &amp; Score PDF</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {activeTab === 'gdrive' && (
          <form onSubmit={handleDriveParse} className="mt-4 space-y-3.5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-2">
                <label className="text-xs font-medium mb-1.5 block text-ink-secondary">
                  Public Google Drive / Docs Link
                </label>
                <div className="relative">
                  <input
                    type="url"
                    placeholder="https://drive.google.com/file/d/..."
                    value={driveUrl}
                    onChange={(e) => setDriveUrl(e.target.value)}
                    className={`w-full text-xs pl-8 pr-3 py-2 rounded-md border outline-none transition-colors ${inputClass}`}
                    required
                  />
                  <Link2 className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-ink-secondary" />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium mb-1.5 block text-ink-secondary">
                  Name Override (Optional)
                </label>
                <input
                  type="text"
                  placeholder="Auto-detected from file"
                  value={candidateName}
                  onChange={(e) => setCandidateName(e.target.value)}
                  className={`w-full text-xs px-3 py-2 rounded-md border outline-none transition-colors ${inputClass}`}
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <span className="text-xs text-ink-secondary">
                Requires Drive sharing set to &ldquo;Anyone with the link&rdquo;.
              </span>

              <button
                type="submit"
                disabled={isLoading}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md text-xs font-medium text-white bg-accent-teal hover:bg-accent-tealHover transition-colors disabled:opacity-50 shrink-0"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Reading Drive File...</span>
                  </>
                ) : (
                  <>
                    <span>Import Candidate</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {activeTab === 'direct' && (
          <form onSubmit={handleDirectParse} className="mt-4 space-y-3">
            <div>
              <label className="text-xs font-medium mb-1 block text-ink-secondary">
                Candidate Name (Optional — auto-detected if omitted)
              </label>
              <input
                type="text"
                placeholder="e.g. Jordan Lee"
                value={directName}
                onChange={(e) => setDirectName(e.target.value)}
                className={`w-full text-xs px-3 py-2 rounded-md border outline-none transition-colors ${inputClass}`}
              />
            </div>

            <div>
              <label className="text-xs font-medium mb-1 block text-ink-secondary">Resume Content</label>
              <textarea
                placeholder="Paste plain text from your resume or CV..."
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                className={`w-full h-20 text-xs p-2.5 rounded-md border outline-none resize-none transition-colors ${inputClass}`}
                required
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isLoading}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md text-xs font-medium text-white bg-accent-teal hover:bg-accent-tealHover transition-colors disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Parsing &amp; Scoring...</span>
                  </>
                ) : (
                  <>
                    <span>Parse &amp; Score Resume</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
