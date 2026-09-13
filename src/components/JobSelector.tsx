import React, { useState } from 'react';
import { Briefcase, Plus, Check, ChevronDown, Sparkles } from 'lucide-react';
import { JobDescription, ThemeMode } from '../types';

interface JobSelectorProps {
  jobs: JobDescription[];
  selectedJob: JobDescription;
  theme: ThemeMode;
  onSelectJob: (job: JobDescription) => void;
  onCreateJob: (newJob: JobDescription) => void;
}

export const JobSelector: React.FC<JobSelectorProps> = ({
  jobs,
  selectedJob,
  theme,
  onSelectJob,
  onCreateJob
}) => {
  const isDark = theme === 'dark';
  const [isOpen, setIsOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  // New Job Form State
  const [title, setTitle] = useState('');
  const [department, setDepartment] = useState('Engineering');
  const [location, setLocation] = useState('Remote');
  const [minExp, setMinExp] = useState('3');
  const [skillsStr, setSkillsStr] = useState('React, TypeScript, Node.js, Pinecone, PostgreSQL');
  const [description, setDescription] = useState('');

  const cardStyle = isDark
    ? 'bg-[#121215] border-[#27272a] text-[#fafafa]'
    : 'bg-white border-slate-200 text-slate-900 shadow-sm';

  const subTextStyle = isDark ? 'text-zinc-400' : 'text-slate-500';
  const inputStyle = isDark
    ? 'bg-[#09090b] text-zinc-200 border-[#27272a] focus:border-blue-500'
    : 'bg-slate-50 text-slate-900 border-slate-300 focus:border-blue-500';

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;

    const newJob: JobDescription = {
      id: `job-${Date.now()}`,
      title: title.trim(),
      department: department.trim(),
      location: location.trim(),
      minExperienceYears: parseInt(minExp, 10) || 0,
      requiredSkills: skillsStr.split(',').map((s) => s.trim()).filter(Boolean),
      preferredSkills: ['OpenRouter', 'Docker', 'Git'],
      description: description.trim(),
      weights: {
        technicalSkills: 40,
        experience: 30,
        softSkills: 15,
        education: 15
      }
    };

    onCreateJob(newJob);
    onSelectJob(newJob);
    setIsCreating(false);
    setTitle('');
    setDescription('');
  };

  return (
    <div className={`${cardStyle} border rounded-none p-5 shadow-none transition-colors`}>
      <div className={`flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b ${isDark ? 'border-[#27272a]' : 'border-slate-200'}`}>
        <div>
          <span className={`text-[11px] font-semibold uppercase tracking-wider block ${subTextStyle}`}>Job Profile Setup</span>
          <h2 className="text-base font-bold flex items-center gap-2 mt-0.5">
            {selectedJob.title}
          </h2>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          {/* Dropdown Selector */}
          <div className="relative flex-1 sm:flex-initial">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className={`w-full sm:w-auto flex items-center justify-between gap-2.5 px-3.5 py-1.5 rounded-none text-xs font-medium border transition-colors ${
                isDark ? 'bg-[#18181b] hover:bg-[#27272a] text-zinc-200 border-[#27272a]' : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300'
              }`}
            >
              <span className="truncate max-w-[180px]">{selectedJob.title}</span>
              <ChevronDown className={`w-3.5 h-3.5 ${subTextStyle}`} />
            </button>

            {isOpen && (
              <div className={`absolute right-0 mt-2 w-64 border rounded-none shadow-xl z-40 py-1 ${
                isDark ? 'bg-[#121215] border-[#27272a] text-zinc-200' : 'bg-white border-slate-200 text-slate-800'
              }`}>
                <div className={`px-3 py-1 text-[10px] font-semibold uppercase tracking-wider ${subTextStyle}`}>Select Opening</div>
                {jobs.map((job) => (
                  <button
                    key={job.id}
                    onClick={() => {
                      onSelectJob(job);
                      setIsOpen(false);
                    }}
                    className={`w-full text-left px-3.5 py-2 text-xs flex items-center justify-between transition-colors ${
                      job.id === selectedJob.id
                        ? isDark ? 'text-blue-400 font-semibold bg-blue-950/40' : 'text-blue-600 font-semibold bg-blue-50'
                        : isDark ? 'hover:bg-[#18181b] text-zinc-300' : 'hover:bg-slate-100 text-slate-700'
                    }`}
                  >
                    <span className="truncate">{job.title}</span>
                    {job.id === selectedJob.id && <Check className="w-3.5 h-3.5 text-blue-500 shrink-0" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={() => setIsCreating(!isCreating)}
            className="flex items-center gap-1 px-3 py-1.5 rounded-none bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white transition-colors shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Opening</span>
          </button>
        </div>
      </div>

      {!isCreating ? (
        <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className={`p-3 rounded-none border ${isDark ? 'bg-[#09090b] border-[#27272a]' : 'bg-slate-50 border-slate-200'}`}>
            <span className={`font-semibold block mb-1.5 uppercase text-[10px] ${subTextStyle}`}>Required Tech Stack</span>
            <div className="flex flex-wrap gap-1">
              {selectedJob.requiredSkills.map((skill, idx) => (
                <span key={idx} className={`font-mono text-[11px] px-2 py-0.5 rounded-none border ${
                  isDark ? 'bg-[#18181b] text-zinc-300 border-[#27272a]' : 'bg-white text-slate-700 border-slate-300'
                }`}>
                  {skill}
                </span>
              ))}
            </div>
          </div>

          <div className={`p-3 rounded-none border ${isDark ? 'bg-[#09090b] border-[#27272a]' : 'bg-slate-50 border-slate-200'}`}>
            <span className={`font-semibold block mb-1.5 uppercase text-[10px] ${subTextStyle}`}>Experience & Location</span>
            <div className="font-bold">
              {selectedJob.minExperienceYears}+ Yrs • {selectedJob.location}
            </div>
            <div className={`mt-1 ${subTextStyle}`}>Dept: {selectedJob.department}</div>
          </div>

          <div className={`p-3 rounded-none border ${isDark ? 'bg-[#09090b] border-[#27272a]' : 'bg-slate-50 border-slate-200'}`}>
            <span className={`font-semibold block mb-1.5 uppercase text-[10px] ${subTextStyle}`}>Assessment Matrix Weights</span>
            <div className="grid grid-cols-2 gap-x-2 gap-y-1 font-mono">
              <span>Tech: <strong className="text-blue-400">{selectedJob.weights.technicalSkills}%</strong></span>
              <span>Exp: <strong className="text-emerald-400">{selectedJob.weights.experience}%</strong></span>
              <span>Soft: <strong className="text-indigo-400">{selectedJob.weights.softSkills}%</strong></span>
              <span>Edu: <strong className="text-amber-400">{selectedJob.weights.education}%</strong></span>
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={handleCreateSubmit} className={`mt-4 p-4 rounded-none border space-y-3 ${isDark ? 'bg-[#09090b] border-[#27272a]' : 'bg-slate-50 border-slate-200'}`}>
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-xs font-semibold flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-blue-500" /> Define Custom Job Opening
            </h3>
            <button type="button" onClick={() => setIsCreating(false)} className={`text-xs ${subTextStyle}`}>
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              placeholder="Job Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={`text-xs px-3 py-2 rounded-none border outline-none ${inputStyle}`}
              required
            />
            <input
              type="text"
              placeholder="Required Skills (comma separated)"
              value={skillsStr}
              onChange={(e) => setSkillsStr(e.target.value)}
              className={`text-xs px-3 py-2 rounded-none border outline-none ${inputStyle}`}
              required
            />
          </div>

          <textarea
            placeholder="Paste complete job description text..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={`w-full h-20 text-xs p-2.5 rounded-none border outline-none resize-none ${inputStyle}`}
            required
          />

          <button
            type="submit"
            className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white rounded-none transition-colors"
          >
            Save Job & Index Vector Embedding
          </button>
        </form>
      )}
    </div>
  );
};
