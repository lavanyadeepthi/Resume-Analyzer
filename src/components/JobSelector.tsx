import React, { useState } from 'react';
import { Plus, Check, ChevronDown, MapPin, Clock, Building2 } from 'lucide-react';
import { ApiSettings, JobDescription, ThemeMode } from '../types';
import { generateUuid } from '../services/supabaseApi';
import { generateSemanticEmbedding } from '../services/openRouterService';

interface JobSelectorProps {
  jobs: JobDescription[];
  selectedJob: JobDescription;
  apiSettings: ApiSettings;
  theme?: ThemeMode;
  onSelectJob: (job: JobDescription) => void;
  onCreateJob: (newJob: JobDescription) => Promise<void> | void;
}

export const JobSelector: React.FC<JobSelectorProps> = ({
  jobs,
  selectedJob,
  apiSettings,
  onSelectJob,
  onCreateJob
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  // New Job Form State
  const [title, setTitle] = useState('');
  const [department, setDepartment] = useState('Engineering');
  const [location, setLocation] = useState('Remote');
  const [minExp, setMinExp] = useState('3');
  const [skillsStr, setSkillsStr] = useState('React, TypeScript, Node.js, PostgreSQL');
  const [description, setDescription] = useState('');

  const inputClass =
    'bg-surface-input text-ink-primary border-line focus:border-accent-teal placeholder:text-ink-secondary/60';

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
    <div className="bg-surface-card border border-line rounded-lg p-4 sm:p-6 shadow-sm h-full flex flex-col justify-between transition-colors">
      <div>
        {/* Card Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-line">
          <div className="min-w-0">
            <span className="text-xs font-medium block text-ink-secondary">Target Position</span>
            <h2 className="text-base font-semibold text-ink-primary truncate mt-0.5">
              {selectedJob.title}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Dropdown Selector */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-md text-xs font-medium border border-line bg-transparent hover:bg-surface-secondary text-ink-primary transition-colors"
              >
                <span className="truncate max-w-[140px]">Switch Role</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform text-ink-secondary ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {isOpen && (
                <div className="absolute left-0 sm:left-auto sm:right-0 mt-1.5 w-[min(18rem,calc(100vw-2.5rem))] bg-surface-card border border-line rounded-lg shadow-lg z-40 py-1.5">
                  <div className="px-3 py-1 text-[11px] font-medium text-ink-secondary">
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
                            ? 'bg-[#336CA3]/30 text-[#C6DEF4] font-medium'
                            : 'hover:bg-surface-secondary text-ink-primary'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="truncate">{job.title}</div>
                          <div className="text-[11px] truncate text-ink-secondary">
                            {job.department} · {job.location}
                          </div>
                        </div>
                        {active && <Check className="w-3.5 h-3.5 shrink-0 text-accent-teal" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setIsCreating(!isCreating)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-white bg-accent-teal hover:bg-accent-tealHover transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isCreating ? 'Close' : 'New Role'}</span>
            </button>
          </div>
        </div>

        {!isCreating ? (
          <div className="mt-4 space-y-4">
            {/* Role Metadata */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-ink-secondary">
              <span className="inline-flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-accent-teal" />
                {selectedJob.department}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-accent-sage" />
                {selectedJob.location}
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Clock className="w-3.5 h-3.5 text-ink-secondary" />
                {selectedJob.minExperienceYears}+ years minimum
              </span>
            </div>

            {/* Required Skills */}
            <div>
              <span className="text-xs font-medium block mb-2 text-ink-secondary">
                Required Qualifications
              </span>
              <div className="flex flex-wrap gap-1.5">
                {selectedJob.requiredSkills.map((skill, idx) => (
                  <span
                    key={idx}
                    className="text-xs font-medium px-2.5 py-1 rounded-md border border-line bg-surface-secondary text-ink-primary"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            {/* Scoring Matrix Weights Bar (Muted Teal, Sage Green, Slate Grey, Muted Amber) */}
            <div className="p-3.5 rounded-lg border border-line bg-surface-secondary">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-medium text-ink-primary">Scoring Weights</span>
                <span className="text-[11px] text-ink-secondary">100% total</span>
              </div>

              <div className="h-2 w-full rounded-full overflow-hidden flex gap-0.5 bg-surface-nav">
                <div
                  style={{ width: `${selectedJob.weights.technicalSkills}%` }}
                  className="bg-accent-teal"
                  title={`Technical Skills: ${selectedJob.weights.technicalSkills}%`}
                />
                <div
                  style={{ width: `${selectedJob.weights.experience}%` }}
                  className="bg-accent-sage"
                  title={`Experience: ${selectedJob.weights.experience}%`}
                />
                <div
                  style={{ width: `${selectedJob.weights.softSkills}%` }}
                  className="bg-[#687E9C]"
                  title={`Soft Skills: ${selectedJob.weights.softSkills}%`}
                />
                <div
                  style={{ width: `${selectedJob.weights.education}%` }}
                  className="bg-accent-amber"
                  title={`Education: ${selectedJob.weights.education}%`}
                />
              </div>

              <div className="mt-2.5 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] tabular-nums text-ink-secondary">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-accent-teal" />
                  <span>Tech {selectedJob.weights.technicalSkills}%</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-accent-sage" />
                  <span>Exp {selectedJob.weights.experience}%</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#687E9C]" />
                  <span>Soft {selectedJob.weights.softSkills}%</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-accent-amber" />
                  <span>Edu {selectedJob.weights.education}%</span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleCreateSubmit} className="mt-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium block mb-1 text-ink-secondary">Job Title</label>
                <input
                  type="text"
                  placeholder="e.g. Frontend Developer – React.js"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className={`w-full text-xs px-3 py-2 rounded-md border outline-none transition-colors ${inputClass}`}
                  required
                />
              </div>
              <div>
                <label className="text-xs font-medium block mb-1 text-ink-secondary">Department</label>
                <input
                  type="text"
                  placeholder="Engineering"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className={`w-full text-xs px-3 py-2 rounded-md border outline-none transition-colors ${inputClass}`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-medium block mb-1 text-ink-secondary">Location</label>
                <input
                  type="text"
                  placeholder="Remote"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className={`w-full text-xs px-3 py-2 rounded-md border outline-none transition-colors ${inputClass}`}
                />
              </div>
              <div>
                <label className="text-xs font-medium block mb-1 text-ink-secondary">Min Years</label>
                <input
                  type="number"
                  min="0"
                  max="20"
                  value={minExp}
                  onChange={(e) => setMinExp(e.target.value)}
                  className={`w-full text-xs px-3 py-2 rounded-md border outline-none transition-colors ${inputClass}`}
                />
              </div>
              <div>
                <label className="text-xs font-medium block mb-1 text-ink-secondary">Key Skills</label>
                <input
                  type="text"
                  placeholder="React, TypeScript..."
                  value={skillsStr}
                  onChange={(e) => setSkillsStr(e.target.value)}
                  className={`w-full text-xs px-3 py-2 rounded-md border outline-none transition-colors ${inputClass}`}
                  required
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium block mb-1 text-ink-secondary">Role Description</label>
              <textarea
                placeholder="Summarize responsibilities and core requirements..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className={`w-full h-20 text-xs p-2.5 rounded-md border outline-none resize-none transition-colors ${inputClass}`}
                required
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                className="px-3 py-1.5 rounded-md text-xs font-medium border border-line bg-transparent text-ink-secondary hover:text-ink-primary hover:bg-surface-secondary transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-md text-xs font-medium text-white bg-accent-teal hover:bg-accent-tealHover transition-colors"
              >
                Create &amp; Score Pool
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
