// MongoDB / Mongoose Data Models for Resume Parsing Engine
const mongoose = require('mongoose');
const { Schema } = mongoose;

const JobSchema = new Schema({
  title: { type: String, required: true },
  department: { type: String, required: true },
  location: { type: String, default: 'Remote' },
  minExperienceYears: { type: Number, default: 0 },
  requiredSkills: [{ type: String }],
  description: { type: String, required: true },
  embedding: [{ type: Number }], // 1536 float array for vector search
  createdAt: { type: Date, default: Date.now }
});

const CandidateSchema = new Schema({
  fullName: { type: String, required: true },
  email: { type: String },
  phone: { type: String },
  linkedInUrl: { type: String },
  githubUrl: { type: String },
  gdriveLink: { type: String },
  fileName: { type: String },
  rawText: { type: String },
  yearsExperience: { type: Number, default: 0 },
  skills: [{ type: String }],
  education: [{
    institution: String,
    degree: String,
    year: String
  }],
  workHistory: [{
    company: String,
    role: String,
    duration: String,
    highlights: [String]
  }],
  embedding: [{ type: Number }], // Pinecone 1536-dim vector
  createdAt: { type: Date, default: Date.now }
});

const CandidateScoreSchema = new Schema({
  candidate: { type: Schema.Types.ObjectId, ref: 'Candidate', required: true },
  job: { type: Schema.Types.ObjectId, ref: 'Job', required: true },
  cosineSimilarity: { type: Number, required: true }, // e.g. 0.8942
  overallMatchScore: { type: Number, required: true }, // 0 to 100
  subScores: {
    technical: { type: Number, required: true },
    experience: { type: Number, required: true },
    softSkills: { type: Number, required: true },
    education: { type: Number, required: true }
  },
  matchedSkills: [{ type: String }],
  missingSkills: [{ type: String }],
  aiRationale: { type: String },
  suggestedInterviewQuestions: [{ type: String }],
  scoredAt: { type: Date, default: Date.now }
});

module.exports = {
  Job: mongoose.model('Job', JobSchema),
  Candidate: mongoose.model('Candidate', CandidateSchema),
  CandidateScore: mongoose.model('CandidateScore', CandidateScoreSchema)
};
