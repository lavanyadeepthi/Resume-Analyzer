declare const process: { env: Record<string, string | undefined> };

interface ApiRequest {
  body?: Record<string, unknown> | string;
  method?: string;
}

interface ApiResponse {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => ApiResponse;
  json: (data: unknown) => void;
}

const cachedHosts = new Map<string, string>();

async function resolveIndexHost(apiKey: string, indexName: string, providedHost?: string): Promise<string> {
  if (providedHost && providedHost.trim()) {
    return providedHost.trim().replace(/^https?:\/\//, '');
  }

  const cacheKey = `${indexName}:${apiKey.slice(-6)}`;
  const cached = cachedHosts.get(cacheKey);
  if (cached) return cached;

  const res = await fetch(`https://api.pinecone.io/indexes/${encodeURIComponent(indexName)}`, {
    headers: { 'Api-Key': apiKey }
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Pinecone index lookup failed (${res.status}): ${errText.slice(0, 180)}`);
  }

  const data = (await res.json()) as { host?: string };
  if (!data.host) {
    throw new Error(`Pinecone index "${indexName}" has no host URL.`);
  }

  cachedHosts.set(cacheKey, data.host);
  return data.host;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).json({ ok: true });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const action = typeof body.action === 'string' ? body.action : 'status';
    const apiKey = (
      (typeof body.apiKey === 'string' ? body.apiKey : '') ||
      process.env.PINECONE_API_KEY ||
      ''
    ).trim();
    const indexName = (
      (typeof body.indexName === 'string' ? body.indexName : '') ||
      process.env.PINECONE_INDEX_NAME ||
      'resume-embeddings-1536'
    ).trim();
    const indexHost =
      (typeof body.indexHost === 'string' ? body.indexHost : '') || process.env.PINECONE_INDEX_HOST;

    if (!apiKey) {
      return res.status(200).json({
        configured: false,
        indexName,
        message: 'Pinecone API key not configured; using local 1536-dim semantic vectors.'
      });
    }

    const host = await resolveIndexHost(apiKey, indexName, indexHost);

    if (action === 'status') {
      const statsRes = await fetch(`https://${host}/describe_index_stats`, {
        method: 'POST',
        headers: { 'Api-Key': apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });
      const stats = statsRes.ok ? await statsRes.json() : {};
      return res.status(200).json({
        configured: true,
        indexName,
        host,
        stats
      });
    }

    if (action === 'upsert') {
      const id = typeof body.id === 'string' ? body.id : '';
      const values = Array.isArray(body.values) ? body.values : [];
      const metadata = (body.metadata && typeof body.metadata === 'object' ? body.metadata : {}) as Record<
        string,
        unknown
      >;
      if (!id || values.length === 0) {
        return res.status(400).json({ error: 'Vector id and values are required for upsert.' });
      }

      const upsertRes = await fetch(`https://${host}/vectors/upsert`, {
        method: 'POST',
        headers: { 'Api-Key': apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vectors: [{ id, values, metadata }]
        })
      });

      if (!upsertRes.ok) {
        const text = await upsertRes.text();
        throw new Error(`Pinecone upsert failed (${upsertRes.status}): ${text.slice(0, 180)}`);
      }

      return res.status(200).json({ ok: true, upsertedId: id, host });
    }

    if (action === 'query') {
      const vector = Array.isArray(body.vector) ? body.vector : [];
      const topK = typeof body.topK === 'number' ? body.topK : 20;
      if (vector.length === 0) {
        return res.status(400).json({ error: 'Query vector is required.' });
      }

      const queryRes = await fetch(`https://${host}/query`, {
        method: 'POST',
        headers: { 'Api-Key': apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vector,
          topK,
          includeMetadata: true
        })
      });

      if (!queryRes.ok) {
        const text = await queryRes.text();
        throw new Error(`Pinecone query failed (${queryRes.status}): ${text.slice(0, 180)}`);
      }

      const data = await queryRes.json();
      return res.status(200).json({ ok: true, matches: data.matches || [] });
    }

    return res.status(400).json({ error: `Unsupported Pinecone action: ${action}` });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Pinecone request failed';
    return res.status(500).json({ error: message });
  }
}
