import React, { useState } from 'react';
import { Plus, Check, ChevronDown, MapPin, Clock, Building2 } from 'lucide-react';
import { ApiSettings, JobDescription, ThemeMode } from '../types';
import { generateUuid } from '../services/supabaseApi';
import { generateSemanticEmbedding } from '../services/openRouterService';

interface JobSelectorProps {
  jobs: JobDescription[];
  selectedJob: JobDescription;
  apiSettings: ApiSettings;
  theme: ThemeMode;
  onSelectJob: (job: JobDescription) => void;
  onCreateJob: (newJob: JobDescription) => Promise<void> | void;
}

export const JobSelector: React.FC<JobSelectorProps> = ({
  jobs,
  selectedJob,
  apiSettings,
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
  const [skillsStr, setSkillsStr] = useState('React, TypeScript, Node.js, PostgreSQL');
  const [description, setDescription] = useState('');

  const cardClass = isDark
    ? 'bg-[#161B22] border-[#262C36] text-slate-100'
    : 'bg-white border-slate-200/90 text-slate-900 shadow-[0_1px_3px_rgba(15,23,42,0.05)]';

  const mutedClass = isDark ? 'text-slate-400' : 'text-slate-500';
  const insetClass = isDark
    ? 'bg-[#11161D] border-[#262C36]'
    : 'bg-slate-50/80 border-slate-200/80';
  const inputClass = isDark
    ? 'bg-[#0D1117] text-slate-100 border-[#2D3542] focus:border-blue-500 placeholder:text-slate-500'
    : 'bg-white text-slate-900 border-slate-300 focus:border-blue-600 placeholder:text-slate-400';

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;

    const requiredSkills = skillsStr
      .split(',')
      .map((s) => s.trim().replace(/[.,;:]+$/g, ''))
      .filter(Boolean);

    const embedding = await generateSemanticEmbedding(
      `${title.trim()}\nRequired Skills: ${requiredSkills.join(', ')}\n${description.trim()}`,
      apiSettings
    );

    const newJob: JobDescription = {
      id: generateUuid(),
      title: title.trim(),
      department: department.trim() || 'Engineering',
      location: location.trim() || 'Remote',
      minExperienceYears: parseInt(minExp, 10) || 0,
      requiredSkills,
      preferredSkills: ['Docker', 'Git'],
      description: description.trim(),
      weights: {
        technicalSkills: 40,
        experience: 30,
        softSkills: 15,
        education: 15
      },
      embedding
    };

    await onCreateJob(newJob);
    setIsCreating(false);
    setTitle('');
    setDescription('');
  };

  return (
    <div className={`${cardClass} border rounded-xl overflow-hidden h-full flex flex-col justify-between transition-colors`}>
      <div>
        {/* Accent Header Band */}
        <div
          className={`px-6 py-4 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            isDark
              ? 'border-[#262C36] bg-gradient-to-r from-blue-950/40 via-indigo-950/20 to-transparent'
              : 'border-slate-200/80 bg-gradient-to-r from-blue-50/90 via-indigo-50/45 to-transparent'
          }`}
        >
          <div className="min-w-0">
            <span className={`text-xs font-semibold block ${isDark ? 'text-blue-400' : 'text-blue-700'}`}>
              Target Position
            </span>
            <h2 className="text-base font-semibold truncate mt-0.5">{selectedJob.title}</h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Dropdown Selector */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className={`flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  isDark
                    ? 'bg-[#1C222B] hover:bg-[#242B36] text-slate-200 border-[#2D3542]'
                    : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-300 shadow-sm'
                }`}
              >
                <span className="truncate max-w-[140px]">Switch Role</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isOpen ? 'rotate-180' : ''} ${mutedClass}`} />
              </button>

              {isOpen && (
                <div
                  className={`absolute right-0 mt-1.5 w-72 border rounded-xl shadow-xl z-40 py-1.5 ${
                    isDark
                      ? 'bg-[#161B22] border-[#262C36] text-slate-200'
                      : 'bg-white border-slate-200 text-slate-800'
                  }`}
                >
                  <div className={`px-3 py-1 text-[11px] font-semibold ${mutedClass}`}>
                    Open Positions
                  </div>
                  {jobs.map((job) => {
                    const active = job.id === selectedJob.id;
                    return (
                      <button
                        key={job.id}
                        type="button"
                        onClick={() => {
                          onSelectJob(job);
                          setIsOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between gap-2 transition-colors ${
                          active
                            ? isDark
                              ? 'bg-blue-950/60 text-blue-300 font-medium'
                              : 'bg-blue-50 text-blue-700 font-medium'
                            : isDark
                            ? 'hover:bg-[#1E242E] text-slate-300'
                            : 'hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="truncate">{job.title}</div>
                          <div className={`text-[11px] truncate ${mutedClass}`}>
                            {job.department} · {job.location}
                          </div>
                        </div>
                        {active && <Check className="w-3.5 h-3.5 shrink-0 text-blue-600" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setIsCreating(!isCreating)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 shadow-sm transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isCreating ? 'Close' : 'New Role'}</span>
            </button>
          </div>
        </div>

        <div className="p-6 pt-4">
          {!isCreating ? (
            <div className="space-y-4">
              {/* Role Metadata */}
              <div className={`flex flex-wrap items-center gap-x-5 gap-y-2 text-xs ${mutedClass}`}>
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className={`w-3.5 h-3.5 ${isDark ? 'text-blue-400' : 'text-blue-600'}`} />
                  {selectedJob.department}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className={`w-3.5 h-3.5 ${isDark ? 'text-indigo-400' : 'text-indigo-600'}`} />
                  {selectedJob.location}
                </span>
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Clock className={`w-3.5 h-3.5 ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`} />
                  {selectedJob.minExperienceYears}+ years minimum
                </span>
              </div>

              {/* Required Skills */}
              <div>
                <span className={`text-xs font-medium block mb-2 ${mutedClass}`}>
                  Required Qualifications
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {selectedJob.requiredSkills.map((skill, idx) => (
                    <span
                      key={idx}
                      className={`text-xs font-medium px-2.5 py-1 rounded-md border ${
                        isDark
                          ? 'bg-sky-950/40 text-sky-300 border-sky-800/60'
                          : 'bg-sky-50 text-sky-800 border-sky-200/80'
                      }`}
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              {/* Scoring Matrix Weights Bar */}
              <div className={`p-3.5 rounded-lg border ${insetClass}`}>
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-semibold">Scoring Weights</span>
                  <span className={`text-[11px] ${mutedClass}`}>100% total</span>
                </div>

                <div className="h-2.5 w-full rounded-full overflow-hidden flex gap-0.5">
                  <div
                    style={{ width: `${selectedJob.weights.technicalSkills}%` }}
                    className="bg-blue-600"
                    title={`Technical Skills: ${selectedJob.weights.technicalSkills}%`}
                  />
                  <div
                    style={{ width: `${selectedJob.weights.experience}%` }}
                    className="bg-emerald-500"
                    title={`Experience: ${selectedJob.weights.experience}%`}
                  />
                  <div
                    style={{ width: `${selectedJob.weights.softSkills}%` }}
                    className="bg-violet-500"
                    title={`Soft Skills: ${selectedJob.weights.softSkills}%`}
                  />
                  <div
                    style={{ width: `${selectedJob.weights.education}%` }}
                    className="bg-amber-500"
                    title={`Education: ${selectedJob.weights.education}%`}
                  />
                </div>

                <div className={`mt-2.5 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-medium tabular-nums ${mutedClass}`}>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
                    <span>Tech {selectedJob.weights.technicalSkills}%</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    <span>Exp {selectedJob.weights.experience}%</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-violet-500" />
                    <span>Soft {selectedJob.weights.softSkills}%</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                    <span>Edu {selectedJob.weights.education}%</span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleCreateSubmit} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={`text-xs font-medium block mb-1 ${mutedClass}`}>Job Title</label>
                  <input
                    type="text"
                    placeholder="e.g. Frontend Developer – React.js"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className={`w-full text-xs px-3 py-2 rounded-lg border outline-none transition-colors ${inputClass}`}
                    required
                  />
                </div>
                <div>
                  <label className={`text-xs font-medium block mb-1 ${mutedClass}`}>Department</label>
                  <input
                    type="text"
                    placeholder="Engineering"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className={`w-full text-xs px-3 py-2 rounded-lg border outline-none transition-colors ${inputClass}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className={`text-xs font-medium block mb-1 ${mutedClass}`}>Location</label>
                  <input
                    type="text"
                    placeholder="Remote"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className={`w-full text-xs px-3 py-2 rounded-lg border outline-none transition-colors ${inputClass}`}
                  />
                </div>
                <div>
                  <label className={`text-xs font-medium block mb-1 ${mutedClass}`}>Min Years</label>
                  <input
                    type="number"
                    min="0"
                    max="20"
                    value={minExp}
                    onChange={(e) => setMinExp(e.target.value)}
                    className={`w-full text-xs px-3 py-2 rounded-lg border outline-none transition-colors ${inputClass}`}
                  />
                </div>
                <div>
                  <label className={`text-xs font-medium block mb-1 ${mutedClass}`}>Key Skills</label>
                  <input
                    type="text"
                    placeholder="React, TypeScript..."
                    value={skillsStr}
                    onChange={(e) => setSkillsStr(e.target.value)}
                    className={`w-full text-xs px-3 py-2 rounded-lg border outline-none transition-colors ${inputClass}`}
                    required
                  />
                </div>
              </div>

              <div>
                <label className={`text-xs font-medium block mb-1 ${mutedClass}`}>Role Description</label>
                <textarea
                  placeholder="Summarize responsibilities and core requirements..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className={`w-full h-20 text-xs p-2.5 rounded-lg border outline-none resize-none transition-colors ${inputClass}`}
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsCreating(false)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    isDark
                      ? 'bg-[#1C222B] text-slate-300 border-[#2D3542] hover:bg-[#242B36]'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 shadow-sm transition-colors"
                >
                  Create &amp; Score Pool
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
