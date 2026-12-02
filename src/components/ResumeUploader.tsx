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
import { extractTextFromResumeFile } from '../services/pdfParser';
import {
  generateSemanticEmbedding,
  parseResumeTextWithOpenRouter
} from '../services/openRouterService';
import { generateUuid } from '../services/supabaseApi';
import { ApiSettings, Candidate, ThemeMode } from '../types';

interface ResumeUploaderProps {
  onAddCandidate: (candidate: Candidate) => Promise<void> | void;
  apiSettings: ApiSettings;
  theme: ThemeMode;
}

export const ResumeUploader: React.FC<ResumeUploaderProps> = ({
  onAddCandidate,
  apiSettings,
  theme
}) => {
  const isDark = theme === 'dark';
  const [activeTab, setActiveTab] = useState<'file' | 'gdrive' | 'direct'>('file');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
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

  const cardClass = isDark
    ? 'bg-[#111113] border-zinc-800/90 text-zinc-100'
    : 'bg-white border-zinc-200/90 text-zinc-950 shadow-[0_1px_2px_rgba(0,0,0,0.04)]';

  const mutedClass = isDark ? 'text-zinc-400' : 'text-zinc-500';
  const inputClass = isDark
    ? 'bg-[#09090B] text-zinc-100 border-zinc-800 focus:border-blue-500 placeholder:text-zinc-500'
    : 'bg-white text-zinc-950 border-zinc-300 focus:border-blue-600 placeholder:text-zinc-400';

  const buildCandidateFromRawText = async (
    text: string,
    overrideName: string | undefined,
    fileName: string
  ): Promise<Candidate> => {
    const parsed = await parseResumeTextWithOpenRouter(text, overrideName, apiSettings);
    const embedding = await generateSemanticEmbedding(
      `${text}\nSkills: ${parsed.skills.join(', ')}`,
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
        rawText.trim(),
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
    <div className={`${cardClass} border rounded-xl p-6 h-full flex flex-col justify-between transition-colors`}>
      <div>
        {/* Card Header */}
        <div
          className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b ${
            isDark ? 'border-zinc-800' : 'border-zinc-200/80'
          }`}
        >
          <div>
            <span className={`text-xs font-medium block ${mutedClass}`}>Candidate Intake</span>
            <h3 className="text-base font-semibold mt-0.5">Add Resume to Pipeline</h3>
          </div>

          {/* Segmented Mode Switch */}
          <div
            className={`inline-flex items-center p-1 rounded-lg border self-start sm:self-auto ${
              isDark ? 'bg-zinc-900 border-zinc-800' : 'bg-zinc-100/80 border-zinc-200/80'
            }`}
          >
            <button
              type="button"
              onClick={() => switchTab('file')}
              className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                activeTab === 'file'
                  ? isDark
                    ? 'bg-zinc-800 text-white shadow-sm'
                    : 'bg-white text-zinc-950 shadow-sm'
                  : mutedClass
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload PDF</span>
            </button>

            <button
              type="button"
              onClick={() => switchTab('gdrive')}
              className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                activeTab === 'gdrive'
                  ? isDark
                    ? 'bg-zinc-800 text-white shadow-sm'
                    : 'bg-white text-zinc-950 shadow-sm'
                  : mutedClass
              }`}
            >
              <Link2 className="w-3.5 h-3.5" />
              <span>Google Drive</span>
            </button>

            <button
              type="button"
              onClick={() => switchTab('direct')}
              className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                activeTab === 'direct'
                  ? isDark
                    ? 'bg-zinc-800 text-white shadow-sm'
                    : 'bg-white text-zinc-950 shadow-sm'
                  : mutedClass
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Paste Text</span>
            </button>
          </div>
        </div>

        {successMessage && (
          <div
            className={`mt-4 px-3 py-2.5 rounded-lg border text-xs flex items-center gap-2 ${
              isDark
                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                : 'bg-emerald-50 border-emerald-200 text-emerald-700'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div
            className={`mt-4 px-3 py-2.5 rounded-lg border text-xs flex items-start gap-2 ${
              isDark
                ? 'bg-rose-500/10 border-rose-500/20 text-rose-400'
                : 'bg-rose-50 border-rose-200 text-rose-700'
            }`}
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {activeTab === 'file' && (
          <form onSubmit={handleFileUpload} className="mt-4 space-y-3.5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
              <div className="md:col-span-2">
                <label className={`text-xs font-medium mb-1.5 block ${mutedClass}`}>
                  Resume File (.pdf, .txt, .md)
                </label>
                <label
                  className={`flex items-center justify-between gap-3 px-3 py-2 rounded-lg border border-dashed cursor-pointer text-xs transition-colors ${
                    isDark
                      ? 'bg-[#09090B] border-zinc-700 hover:border-blue-500 text-zinc-300'
                      : 'bg-zinc-50 border-zinc-300 hover:border-blue-500 text-zinc-700'
                  }`}
                >
                  <span className="truncate">
                    {selectedFile ? selectedFile.name : 'Choose a PDF or text resume...'}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[11px] font-medium shrink-0 ${
                      isDark ? 'bg-zinc-800 text-zinc-200' : 'bg-zinc-200/80 text-zinc-800'
                    }`}
                  >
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
                <label className={`text-xs font-medium mb-1.5 block ${mutedClass}`}>
                  Name Override (Optional)
                </label>
                <input
                  type="text"
                  placeholder="Auto-detected from PDF"
                  value={fileCandidateName}
                  onChange={(e) => setFileCandidateName(e.target.value)}
                  className={`w-full text-xs px-3 py-2 rounded-lg border outline-none transition-colors ${inputClass}`}
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <span className={`text-xs ${mutedClass}`}>
                Extracts actual resume text, computes 1536-dim embeddings, and evaluates semantic skill fit.
              </span>

              <button
                type="submit"
                disabled={isLoading || !selectedFile}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium text-white bg-blue-600 hover:bg-blue-500 transition-colors disabled:opacity-50 shrink-0"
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
                <label className={`text-xs font-medium mb-1.5 block ${mutedClass}`}>
                  Public Google Drive / Docs Link
                </label>
                <div className="relative">
                  <input
                    type="url"
                    placeholder="https://drive.google.com/file/d/..."
                    value={driveUrl}
                    onChange={(e) => setDriveUrl(e.target.value)}
                    className={`w-full text-xs pl-8 pr-3 py-2 rounded-lg border outline-none transition-colors ${inputClass}`}
                    required
                  />
                  <Link2 className={`w-3.5 h-3.5 absolute left-2.5 top-2.5 ${mutedClass}`} />
                </div>
              </div>

              <div>
                <label className={`text-xs font-medium mb-1.5 block ${mutedClass}`}>
                  Name Override (Optional)
                </label>
                <input
                  type="text"
                  placeholder="Auto-detected from file"
                  value={candidateName}
                  onChange={(e) => setCandidateName(e.target.value)}
                  className={`w-full text-xs px-3 py-2 rounded-lg border outline-none transition-colors ${inputClass}`}
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <span className={`text-xs ${mutedClass}`}>
                Requires Drive sharing set to &ldquo;Anyone with the link&rdquo;.
              </span>

              <button
                type="submit"
                disabled={isLoading}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium text-white bg-blue-600 hover:bg-blue-500 transition-colors disabled:opacity-50 shrink-0"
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
              <label className={`text-xs font-medium mb-1 block ${mutedClass}`}>
                Candidate Name (Optional — auto-detected if omitted)
              </label>
              <input
                type="text"
                placeholder="e.g. Deepthi Kona"
                value={directName}
                onChange={(e) => setDirectName(e.target.value)}
                className={`w-full text-xs px-3 py-2 rounded-lg border outline-none transition-colors ${inputClass}`}
              />
            </div>

            <div>
              <label className={`text-xs font-medium mb-1 block ${mutedClass}`}>Resume Content</label>
              <textarea
                placeholder="Paste plain text from your resume or CV..."
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                className={`w-full h-20 text-xs p-2.5 rounded-lg border outline-none resize-none transition-colors ${inputClass}`}
                required
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isLoading}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium text-white bg-blue-600 hover:bg-blue-500 transition-colors disabled:opacity-50"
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
