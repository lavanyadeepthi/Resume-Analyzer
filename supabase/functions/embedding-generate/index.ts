import "@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};

function generateTextEmbedding(text: string, dimensions = 1536): number[] {
  const normalizedText = text.toLowerCase();
  const vector: number[] = new Array(dimensions).fill(0);

  const keywords = [
    'react', 'typescript', 'node.js', 'pinecone', 'openrouter', 'postgresql', 'mongodb',
    'python', 'fastapi', 'docker', 'graphql', 'aws', 'tailwind', 'next.js', 'git', 'rag', 'llm',
    'langchain', 'vector', 'rest', 'sql', 'pytorch', 'jest', 'figma', 'web vitals'
  ];

  for (let i = 0; i < dimensions; i++) {
    let charCode = 0;
    const step = Math.max(1, Math.floor(normalizedText.length / 50));
    for (let c = 0; c < normalizedText.length; c += step) {
      charCode += normalizedText.charCodeAt(c);
    }
    const seed = (i + 1) * (charCode || 1);
    vector[i] = Math.sin(seed) * 0.1;
  }

  keywords.forEach((keyword, idx) => {
    if (normalizedText.includes(keyword)) {
      const dimIndex = (idx * 61) % dimensions;
      vector[dimIndex] += 0.85;
      vector[(dimIndex + 1) % dimensions] += 0.65;
    }
  });

  const norm = Math.sqrt(vector.reduce((sum, val) => sum + val * val, 0));
  if (norm > 0) {
    for (let i = 0; i < dimensions; i++) {
      vector[i] = vector[i] / norm;
    }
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
