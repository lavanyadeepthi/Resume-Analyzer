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
    ? 'bg-[#171B1E] border-[#293036] text-stone-100'
    : 'bg-white border-[#E6DFD3] text-stone-900 shadow-[0_2px_10px_rgba(28,25,23,0.04)]';

  const mutedClass = isDark ? 'text-stone-400' : 'text-stone-500';
  const insetClass = isDark
    ? 'bg-[#121619] border-[#293036]'
    : 'bg-[#FBF9F5] border-[#EAE3D7]';
  const inputClass = isDark
    ? 'bg-[#111417] text-stone-100 border-[#303840] focus:border-teal-500 placeholder:text-stone-500'
    : 'bg-white text-stone-900 border-[#D8CFC2] focus:border-[#0F766E] placeholder:text-stone-400';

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
    <div className={`${cardClass} border rounded-2xl overflow-hidden h-full flex flex-col justify-between transition-colors`}>
      <div>
        {/* Warm Editorial Header Band */}
        <div
          className={`px-6 py-4 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            isDark
              ? 'border-[#293036] bg-[#1C2124]'
              : 'border-[#EAE3D7] bg-gradient-to-r from-[#FFF6EE] via-[#FFFBF7] to-white'
          }`}
        >
          <div className="min-w-0">
            <span className={`text-xs font-semibold block ${isDark ? 'text-orange-300' : 'text-[#C2410C]'}`}>
              Target Position
            </span>
            <h2 className="text-base font-bold truncate mt-0.5">{selectedJob.title}</h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Dropdown Selector */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className={`flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                  isDark
                    ? 'bg-[#22282D] hover:bg-[#2A3238] text-stone-200 border-[#323B42]'
                    : 'bg-white hover:bg-[#FAF7F2] text-stone-700 border-[#D8CFC2] shadow-xs'
                }`}
              >
                <span className="truncate max-w-[140px]">Switch Role</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isOpen ? 'rotate-180' : ''} ${mutedClass}`} />
              </button>

              {isOpen && (
                <div
                  className={`absolute right-0 mt-1.5 w-72 border rounded-xl shadow-xl z-40 py-1.5 ${
                    isDark
                      ? 'bg-[#171B1E] border-[#293036] text-stone-200'
                      : 'bg-white border-[#E6DFD3] text-stone-800'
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
                              ? 'bg-teal-950/60 text-teal-300 font-semibold'
                              : 'bg-[#ECF8F8] text-[#0F766E] font-semibold'
                            : isDark
                            ? 'hover:bg-[#1E2429] text-stone-300'
                            : 'hover:bg-[#FAF7F2] text-stone-700'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="truncate">{job.title}</div>
                          <div className={`text-[11px] truncate ${mutedClass}`}>
                            {job.department} · {job.location}
                          </div>
                        </div>
                        {active && <Check className="w-3.5 h-3.5 shrink-0 text-[#0F766E]" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setIsCreating(!isCreating)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold text-white bg-[#E05A36] hover:bg-[#C94D2C] shadow-xs transition-colors"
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
                  <Building2 className={`w-3.5 h-3.5 ${isDark ? 'text-orange-300' : 'text-[#E05A36]'}`} />
                  {selectedJob.department}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className={`w-3.5 h-3.5 ${isDark ? 'text-teal-300' : 'text-[#0F766E]'}`} />
                  {selectedJob.location}
                </span>
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Clock className={`w-3.5 h-3.5 ${isDark ? 'text-amber-300' : 'text-amber-600'}`} />
                  {selectedJob.minExperienceYears}+ years minimum
                </span>
              </div>

              {/* Required Skills */}
              <div>
                <span className={`text-xs font-semibold block mb-2 ${mutedClass}`}>
                  Required Qualifications
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {selectedJob.requiredSkills.map((skill, idx) => (
                    <span
                      key={idx}
                      className={`text-xs font-medium px-2.5 py-1 rounded-lg border ${
                        isDark
                          ? 'bg-teal-950/40 text-teal-200 border-teal-800/60'
                          : 'bg-[#F0F9F8] text-[#0F5E59] border-[#CBEBE8]'
                      }`}
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              {/* Scoring Matrix Weights Bar */}
              <div className={`p-3.5 rounded-xl border ${insetClass}`}>
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-semibold">Scoring Weights</span>
                  <span className={`text-[11px] ${mutedClass}`}>100% total</span>
                </div>

                <div className="h-2.5 w-full rounded-full overflow-hidden flex gap-0.5">
                  <div
                    style={{ width: `${selectedJob.weights.technicalSkills}%` }}
                    className="bg-[#0F766E]"
                    title={`Technical Skills: ${selectedJob.weights.technicalSkills}%`}
                  />
                  <div
                    style={{ width: `${selectedJob.weights.experience}%` }}
                    className="bg-[#E05A36]"
                    title={`Experience: ${selectedJob.weights.experience}%`}
                  />
                  <div
                    style={{ width: `${selectedJob.weights.softSkills}%` }}
                    className="bg-[#7C3AED]"
                    title={`Soft Skills: ${selectedJob.weights.softSkills}%`}
                  />
                  <div
                    style={{ width: `${selectedJob.weights.education}%` }}
                    className="bg-[#D97706]"
                    title={`Education: ${selectedJob.weights.education}%`}
                  />
                </div>

                <div className={`mt-2.5 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-medium tabular-nums ${mutedClass}`}>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#0F766E]" />
                    <span>Tech {selectedJob.weights.technicalSkills}%</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#E05A36]" />
                    <span>Exp {selectedJob.weights.experience}%</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#7C3AED]" />
                    <span>Soft {selectedJob.weights.softSkills}%</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#D97706]" />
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
                    className={`w-full text-xs px-3 py-2 rounded-xl border outline-none transition-colors ${inputClass}`}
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
                    className={`w-full text-xs px-3 py-2 rounded-xl border outline-none transition-colors ${inputClass}`}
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
                    className={`w-full text-xs px-3 py-2 rounded-xl border outline-none transition-colors ${inputClass}`}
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
                    className={`w-full text-xs px-3 py-2 rounded-xl border outline-none transition-colors ${inputClass}`}
                  />
                </div>
                <div>
                  <label className={`text-xs font-medium block mb-1 ${mutedClass}`}>Key Skills</label>
                  <input
                    type="text"
                    placeholder="React, TypeScript..."
                    value={skillsStr}
                    onChange={(e) => setSkillsStr(e.target.value)}
                    className={`w-full text-xs px-3 py-2 rounded-xl border outline-none transition-colors ${inputClass}`}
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
                  className={`w-full h-20 text-xs p-2.5 rounded-xl border outline-none resize-none transition-colors ${inputClass}`}
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsCreating(false)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                    isDark
                      ? 'bg-[#22282D] text-stone-300 border-[#323B42] hover:bg-[#2A3238]'
                      : 'bg-white text-stone-700 border-[#D8CFC2] hover:bg-[#FAF7F2]'
                  }`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-xl text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0D625B] shadow-xs transition-colors"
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
