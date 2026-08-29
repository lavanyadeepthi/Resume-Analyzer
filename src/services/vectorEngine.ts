import { Candidate, JobDescription, CandidateScore } from '../types';

/**
 * Calculates Cosine Similarity between two N-dimensional numerical vectors:
 * dot_product(A, B) / (norm(A) * norm(B))
 */
export function calculateCosineSimilarity(vectorA: number[], vectorB: number[]): number {
  if (vectorA.length !== vectorB.length || vectorA.length === 0) return 0;

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vectorA.length; i++) {
    dotProduct += vectorA[i] * vectorB[i];
    normA += vectorA[i] * vectorA[i];
    normB += vectorB[i] * vectorB[i];
  }

  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Generates a normalized 1536-dimensional embedding vector from raw text
 * (Simulates Pinecone / OpenAI text-embedding-3-small vector generation)
 */
export function generateTextEmbedding(text: string, dimensions = 1536): number[] {
  const normalizedText = text.toLowerCase();
  const vector: number[] = new Array(dimensions).fill(0);

  // Key technology keywords hash indices
  const keywords = [
    'react', 'typescript', 'node.js', 'pinecone', 'openrouter', 'postgresql', 'mongodb',
    'python', 'fastapi', 'docker', 'graphql', 'aws', 'tailwinds', 'next.js', 'git', 'rag', 'llm'
  ];

  // Base deterministic distribution
  for (let i = 0; i < dimensions; i++) {
    let charCode = 0;
    for (let c = 0; c < normalizedText.length; c += Math.max(1, Math.floor(normalizedText.length / 50))) {
      charCode += normalizedText.charCodeAt(c);
    }
    const seed = (i + 1) * charCode;
    vector[i] = Math.sin(seed) * 0.1;
  }

  // Boost dimensions based on found keywords
  keywords.forEach((keyword, idx) => {
    if (normalizedText.includes(keyword)) {
      const dimIndex = (idx * 89) % dimensions;
      vector[dimIndex] += 0.85;
      vector[(dimIndex + 1) % dimensions] += 0.65;
    }
  });

  // Normalize vector to unit length (L2 norm = 1.0)
  const norm = Math.sqrt(vector.reduce((sum, val) => sum + val * val, 0));
  if (norm > 0) {
    for (let i = 0; i < dimensions; i++) {
      vector[i] = vector[i] / norm;
    }
  }

  return vector;
}

/**
 * Scores a Candidate against a Job Description using Vector Cosine Similarity
 * combined with skill matrix matching and weighted sub-scores.
 */
export function scoreCandidateForJob(candidate: Candidate, job: JobDescription): CandidateScore {
  const candidateVector = candidate.embedding || generateTextEmbedding(candidate.rawText || candidate.skills.join(' '));
  const jobVector = job.embedding || generateTextEmbedding(`${job.title} ${job.description} ${job.requiredSkills.join(' ')}`);

  const rawCosine = calculateCosineSimilarity(candidateVector, jobVector);
  
  // Normalize cosine from range [-1, 1] / [0.3, 0.95] to a baseline match %
  const cosineMatchPercent = Math.min(100, Math.max(40, Math.round(rawCosine * 100 + 15)));

  // Matched vs Missing Skills
  const candidateSkillsLower = candidate.skills.map((s) => s.toLowerCase());
  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];

  job.requiredSkills.forEach((reqSkill) => {
    if (candidateSkillsLower.some((cs) => cs.includes(reqSkill.toLowerCase()) || reqSkill.toLowerCase().includes(cs))) {
      matchedSkills.push(reqSkill);
    } else {
      missingSkills.push(reqSkill);
    }
  });

  const technicalSkillScore = Math.round((matchedSkills.length / Math.max(1, job.requiredSkills.length)) * 100);
  
  // Experience Score
  const expRatio = candidate.yearsExperience / Math.max(1, job.minExperienceYears);
  const experienceScore = Math.min(100, Math.round(expRatio * 90));

  // Education & Soft Skills
  const educationScore = candidate.education && candidate.education.length > 0 ? 92 : 75;
  const softSkillScore = Math.min(100, Math.round((cosineMatchPercent * 0.4) + 55));

  // Weighted overall match calculation
  const overallMatchScore = Math.min(
    99,
    Math.round(
      (technicalSkillScore * (job.weights.technicalSkills / 100)) +
      (experienceScore * (job.weights.experience / 100)) +
      (softSkillScore * (job.weights.softSkills / 100)) +
      (educationScore * (job.weights.education / 100))
    )
  );

  // Generate AI Rationale
  let rationale = `Candidate shows strong alignment (${overallMatchScore}% fit score). `;
  if (matchedSkills.length > 0) {
    rationale += `Key matching capabilities include: ${matchedSkills.slice(0, 4).join(', ')}. `;
  }
  if (missingSkills.length > 0) {
    rationale += `Areas for further evaluation include: ${missingSkills.slice(0, 3).join(', ')}.`;
  } else {
    rationale += `Meets or exceeds all core technical prerequisites.`;
  }

  // Generate Suggested Interview Questions
  const suggestedQuestions: string[] = [
    `Can you detail your experience architecting applications with ${matchedSkills[0] || 'React'} in high-concurrency environments?`,
    `How have you structured vector index queries or API integrations with Pinecone / OpenRouter in past projects?`
  ];
  if (missingSkills.length > 0) {
    suggestedQuestions.push(`How quickly can you ramp up on ${missingSkills[0]} and incorporate it into our current workflow?`);
  }

  return {
    id: `score_${candidate.id}_${job.id}`,
    candidateId: candidate.id,
    jobId: job.id,
    cosineSimilarity: parseFloat(rawCosine.toFixed(4)),
    overallMatchScore,
    subScores: {
      technical: technicalSkillScore,
      experience: experienceScore,
      softSkills: softSkillScore,
      education: educationScore
    },
    matchedSkills,
    missingSkills,
    aiRationale: rationale,
    suggestedInterviewQuestions: suggestedQuestions,
    scoredAt: new Date().toISOString()
  };
}
