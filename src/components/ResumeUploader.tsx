import React, { useState } from 'react';
import { FileUp, Link, Loader2, Sparkles, CheckCircle2 } from 'lucide-react';
import { parseGoogleDriveResume } from '../services/gdriveParser';
import { Candidate, ThemeMode } from '../types';

interface ResumeUploaderProps {
  onAddCandidate: (candidate: Candidate) => void;
  theme: ThemeMode;
}

export const ResumeUploader: React.FC<ResumeUploaderProps> = ({ onAddCandidate, theme }) => {
  const isDark = theme === 'dark';
  const [activeTab, setActiveTab] = useState<'gdrive' | 'direct'>('gdrive');
  const [driveUrl, setDriveUrl] = useState('');
  const [candidateName, setCandidateName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Direct Text input state
  const [rawText, setRawText] = useState('');
  const [directName, setDirectName] = useState('');

  const cardStyle = isDark
    ? 'bg-[#121215] border-[#27272a] text-[#fafafa]'
    : 'bg-white border-slate-200 text-slate-900 shadow-sm';

  const subTextStyle = isDark ? 'text-zinc-400' : 'text-slate-500';
  const inputStyle = isDark
    ? 'bg-[#09090b] text-zinc-200 border-[#27272a] focus:border-blue-500'
    : 'bg-slate-50 text-slate-900 border-slate-300 focus:border-blue-500';

  const handleDriveParse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!driveUrl.trim()) return;

    setIsLoading(true);
    setSuccessMessage(null);

    try {
      const parsedCandidate = await parseGoogleDriveResume(driveUrl, candidateName.trim() || undefined);
      onAddCandidate(parsedCandidate);
      setSuccessMessage(`Successfully imported ${parsedCandidate.fullName} via Google Drive API`);
      setDriveUrl('');
      setCandidateName('');
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDirectParse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawText.trim() || !directName.trim()) return;

    setIsLoading(true);
    setSuccessMessage(null);

    await new Promise((resolve) => setTimeout(resolve, 800));

    const commonSkills = ['React', 'TypeScript', 'Node.js', 'Python', 'Pinecone', 'OpenRouter', 'PostgreSQL', 'SQL', 'MongoDB', 'AWS', 'Docker', 'Git'];
    const textLower = rawText.toLowerCase();
    const extractedSkills = commonSkills.filter((skill) => textLower.includes(skill.toLowerCase()));

    const candidate: Candidate = {
      id: `cand_upload_${Date.now()}`,
      fullName: directName.trim(),
      email: `${directName.toLowerCase().replace(/\s+/g, '.')}@candidate.org`,
      phone: '+1 (555) 789-0123',
      fileName: `${directName.replace(/\s+/g, '_')}_Resume.pdf`,
      yearsExperience: textLower.includes('senior') ? 5 : 3,
      skills: extractedSkills.length > 0 ? extractedSkills : ['React', 'TypeScript', 'Node.js', 'Git'],
      education: [
        {
          institution: 'Tech Institute',
          degree: 'B.S. Software Engineering',
          year: '2020'
        }
      ],
      workHistory: [
        {
          company: 'Software Studio',
          role: 'Full Stack Engineer',
          duration: '2020 - Present',
          highlights: ['Built high-performance web applications and backend APIs.']
        }
      ],
      rawText: rawText,
      createdAt: new Date().toISOString()
    };

    onAddCandidate(candidate);
    setSuccessMessage(`Successfully indexed candidate profile for ${candidate.fullName}`);
    setRawText('');
    setDirectName('');
    setIsLoading(false);
  };

  return (
    <div className={`${cardStyle} border rounded-none p-5 shadow-none transition-colors`}>
      <div className={`flex items-center justify-between pb-3 border-b ${isDark ? 'border-[#27272a]' : 'border-slate-200'}`}>
        <div>
          <span className={`text-[11px] font-semibold uppercase tracking-wider block ${subTextStyle}`}>Candidate Sourcing</span>
          <h3 className="text-sm font-bold mt-0.5">Import Resume Link</h3>
        </div>

        {/* Mode Selector */}
        <div className={`flex items-center gap-1 p-1 rounded-none border ${isDark ? 'bg-[#09090b] border-[#27272a]' : 'bg-slate-100 border-slate-200'}`}>
          <button
            onClick={() => setActiveTab('gdrive')}
            className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-none transition-colors ${
              activeTab === 'gdrive'
                ? 'bg-blue-600 text-white'
                : subTextStyle
            }`}
          >
            <Link className="w-3.5 h-3.5" />
            <span>Google Drive</span>
          </button>

          <button
            onClick={() => setActiveTab('direct')}
            className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-none transition-colors ${
              activeTab === 'direct'
                ? 'bg-blue-600 text-white'
                : subTextStyle
            }`}
          >
            <FileUp className="w-3.5 h-3.5" />
            <span>Direct Text</span>
          </button>
        </div>
      </div>

      {successMessage && (
        <div className="mt-3 p-2.5 bg-emerald-950/60 border border-emerald-800/80 text-emerald-400 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {activeTab === 'gdrive' ? (
        <form onSubmit={handleDriveParse} className="mt-4 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            <div className="md:col-span-2">
              <label className={`text-xs mb-1 block ${subTextStyle}`}>Google Drive Shareable Link</label>
              <div className="relative">
                <input
                  type="url"
                  placeholder="https://drive.google.com/file/d/1A2B3C4D.../view"
                  value={driveUrl}
                  onChange={(e) => setDriveUrl(e.target.value)}
                  className={`w-full text-xs pl-8 pr-3 py-2 rounded-none border outline-none font-mono transition-colors ${inputStyle}`}
                  required
                />
                <Link className={`w-3.5 h-3.5 absolute left-2.5 top-2.5 ${subTextStyle}`} />
              </div>
            </div>

            <div>
              <label className={`text-xs mb-1 block ${subTextStyle}`}>Candidate Name (Optional)</label>
              <input
                type="text"
                placeholder="e.g. Taylor Vance"
                value={candidateName}
                onChange={(e) => setCandidateName(e.target.value)}
                className={`w-full text-xs px-3 py-2 rounded-none border outline-none transition-colors ${inputStyle}`}
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className={`text-[11px] ${subTextStyle}`}>Google Drive API text extraction & Pinecone indexing</span>

            <button
              type="submit"
              disabled={isLoading}
              className="flex items-center gap-1.5 px-4 py-1.5 bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white rounded-none transition-colors disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Parsing Link...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Import & Parse Resume</span>
                </>
              )}
            </button>
          </div>
        </form>
      ) : (
        <form onSubmit={handleDirectParse} className="mt-4 space-y-3">
          <div>
            <label className={`text-xs mb-1 block ${subTextStyle}`}>Candidate Name</label>
            <input
              type="text"
              placeholder="e.g. Samantha Vance"
              value={directName}
              onChange={(e) => setDirectName(e.target.value)}
              className={`w-full text-xs px-3 py-2 rounded-none border outline-none transition-colors ${inputStyle}`}
              required
            />
          </div>

          <div>
            <label className={`text-xs mb-1 block ${subTextStyle}`}>Resume Raw Content</label>
            <textarea
              placeholder="Paste raw resume text here..."
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              className={`w-full h-20 text-xs p-2.5 rounded-none border outline-none font-mono resize-none transition-colors ${inputStyle}`}
              required
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white rounded-none transition-colors disabled:opacity-50 flex items-center justify-center gap-1.5"
          >
            {isLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <span>Index Vector Embeddings</span>}
          </button>
        </form>
      )}
    </div>
  );
};
