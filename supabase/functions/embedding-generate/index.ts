import "@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};

const CONCEPT_CLUSTERS: string[][] = [
  ['react', 'react.js', 'reactjs', 'jsx', 'tsx', 'next.js', 'nextjs', 'redux', 'zustand'],
  ['typescript', 'ts', 'tsx', 'type safety'],
  ['javascript', 'js', 'es6', 'es6+', 'ecmascript'],
  ['html', 'html5', 'semantic html'],
  ['css', 'css3', 'scss', 'sass', 'tailwind', 'bootstrap'],
  ['responsive design', 'responsive web design', 'mobile-first'],
  ['git', 'github', 'gitlab', 'version control'],
  ['rest api', 'restful', 'api integration', 'axios', 'fetch'],
  ['node.js', 'nodejs', 'express', 'nestjs'],
  ['python', 'fastapi', 'django', 'flask'],
  ['postgresql', 'postgres', 'sql', 'mysql', 'supabase'],
  ['mongodb', 'nosql', 'redis', 'firebase'],
  ['pinecone', 'pgvector', 'vector search', 'embeddings', 'rag'],
  ['openrouter', 'openai', 'llm', 'langchain', 'ai'],
  ['docker', 'kubernetes', 'aws', 'vercel', 'ci/cd']
];

function stableHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function generateTextEmbedding(text: string, dimensions = 1536): number[] {
  const normalizedText = text.toLowerCase();
  const vector: number[] = new Array(dimensions).fill(0);

  const tokens = normalizedText
    .replace(/[^a-z0-9+#.\s-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2);

  for (const token of tokens) {
    const h = stableHash(token);
    vector[h % dimensions] += 0.25;
    vector[(h * 31) % dimensions] += 0.15;
  }

  CONCEPT_CLUSTERS.forEach((terms, cIdx) => {
    const hits = terms.filter((t) => normalizedText.includes(t)).length;
    if (hits > 0) {
      const weight = Math.min(2.4, 1.1 + hits * 0.35);
      const baseDim = (cIdx * 73) % dimensions;
      for (let offset = 0; offset < 8; offset++) {
        vector[(baseDim + offset) % dimensions] += weight * (1 - offset * 0.08);
      }
    }
  });

  const norm = Math.sqrt(vector.reduce((sum, val) => sum + val * val, 0));
  if (norm > 0) {
    for (let i = 0; i < dimensions; i++) {
      vector[i] = vector[i] / norm;
    }
  } else {
    vector[0] = 1;
  }

  return vector;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    if (req.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'Method not allowed' }), {
        status: 405,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const { text, dimensions = 1536 } = await req.json();

    if (!text || typeof text !== 'string' || !text.trim()) {
      return new Response(JSON.stringify({ error: 'Non-empty text is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const safeDimensions = Math.min(4096, Math.max(64, Number(dimensions) || 1536));
    const embedding = generateTextEmbedding(text, safeDimensions);

    return new Response(JSON.stringify({ embedding, dimensions: safeDimensions }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  } catch (error) {
    console.error('Error generating embedding:', error);
    return new Response(JSON.stringify({ error: 'Failed to generate embedding' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});
