import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { EMBEDDING_MODEL_NAME, getGeminiApiKey } from '../config/env.ts';
import { KNOWLEDGE_CHUNKS, type KnowledgeChunk } from '../data/kbChunks.ts';
import type { StageTokenUsage } from '../types.ts';
import { embedTexts } from './geminiClient.ts';

const EMBEDDINGS_PATH = path.resolve(process.cwd(), 'backend', 'data', 'kb_embeddings.json');

interface PersistedEmbeddings {
  model: string;
  entries: Record<string, { hash: string; vector: number[] }>;
}

let cachedEmbeddings: PersistedEmbeddings | null = null;
let indexingPromise: Promise<void> | null = null;

function chunkHash(chunk: KnowledgeChunk): string {
  return crypto
    .createHash('sha256')
    .update(`${chunk.headingPath}\n${chunk.title}\n${chunk.content}`)
    .digest('hex')
    .slice(0, 16);
}

function loadPersistedEmbeddings(): PersistedEmbeddings {
  if (cachedEmbeddings) return cachedEmbeddings;
  try {
    if (fs.existsSync(EMBEDDINGS_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(EMBEDDINGS_PATH, 'utf-8')) as PersistedEmbeddings;
      if (parsed.model === EMBEDDING_MODEL_NAME && parsed.entries) {
        cachedEmbeddings = parsed;
        return cachedEmbeddings;
      }
    }
  } catch {
    // Re-index if cache file unreadable
  }
  cachedEmbeddings = { model: EMBEDDING_MODEL_NAME, entries: {} };
  return cachedEmbeddings;
}

function savePersistedEmbeddings(store: PersistedEmbeddings): void {
  const dir = path.dirname(EMBEDDINGS_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tmp = `${EMBEDDINGS_PATH}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(store), 'utf-8');
  fs.renameSync(tmp, EMBEDDINGS_PATH);
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (!a.length || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom > 0 ? dot / denom : 0;
}

async function ensureChunkEmbeddings(): Promise<PersistedEmbeddings | null> {
  if (!getGeminiApiKey()) return null;
  const store = loadPersistedEmbeddings();

  const missing = KNOWLEDGE_CHUNKS.filter((chunk) => {
    const existing = store.entries[chunk.id];
    return !existing || existing.hash !== chunkHash(chunk) || existing.vector.length === 0;
  });

  if (missing.length === 0) return store;

  if (!indexingPromise) {
    indexingPromise = (async () => {
      try {
        // Embed in clean batches of 12
        const batchSize = 12;
        for (let i = 0; i < missing.length; i += batchSize) {
          const batch = missing.slice(i, i + batchSize);
          const texts = batch.map(
            (c) => `[${c.headingPath}]\n${c.title}\n${c.content}`
          );
          const { vectors } = await embedTexts(texts);
          batch.forEach((chunk, idx) => {
            if (vectors[idx] && vectors[idx].length > 0) {
              store.entries[chunk.id] = {
                hash: chunkHash(chunk),
                vector: vectors[idx],
              };
            }
          });
        }
        savePersistedEmbeddings(store);
      } catch (err) {
        console.error('[vectorStore] Failed to embed KB chunks, falling back to keyword search:', err);
      } finally {
        indexingPromise = null;
      }
    })();
  }

  await indexingPromise;
  return loadPersistedEmbeddings();
}

function lexicalScore(chunk: KnowledgeChunk, query: string): number {
  const normalized = query.toLowerCase();
  const terms = normalized.split(/[^a-z0-9₹]+/).filter((t) => t.length >= 2);
  const haystack = `${chunk.headingPath} ${chunk.title} ${chunk.keywords.join(' ')} ${chunk.content}`.toLowerCase();

  let score = 0;
  for (const kw of chunk.keywords) {
    if (normalized.includes(kw.toLowerCase())) {
      score += 0.35;
    }
  }
  for (const term of terms) {
    if (chunk.title.toLowerCase().includes(term)) score += 0.22;
    else if (chunk.keywords.some((k) => k.toLowerCase().includes(term))) score += 0.16;
    else if (haystack.includes(term)) score += 0.08;
  }
  return Math.min(1, score);
}

function isBroadProgramQuestion(query: string): boolean {
  const q = query.toLowerCase();
  return (
    (q.includes('what program') ||
      q.includes('which program') ||
      q.includes('courses') ||
      q.includes('offer') ||
      q.includes('overview') ||
      q.includes('all program')) &&
    q.length < 110
  );
}

export interface HybridSearchResult {
  chunks: Array<
    KnowledgeChunk & {
      score: number;
      vectorScore: number;
      keywordScore: number;
    }
  >;
  embeddingUsage?: StageTokenUsage;
  mode: 'hybrid_vector_keyword' | 'keyword_only';
}

// Hybrid exact cosine vector search (gemini-embedding-2) + keyword scoring.
// Returns top 4 chunks (keeping 1 overview chunk for broad program questions).
export async function searchKnowledgeBaseHybrid(
  query: string,
  topK = 4
): Promise<HybridSearchResult> {
  const cleaned = query.trim();
  if (!cleaned) {
    return {
      chunks: KNOWLEDGE_CHUNKS.slice(0, topK).map((c) => ({
        ...c,
        score: 1,
        vectorScore: 0,
        keywordScore: 1,
      })),
      mode: 'keyword_only',
    };
  }

  let queryVector: number[] | null = null;
  let embeddingUsage: StageTokenUsage | undefined;
  let store: PersistedEmbeddings | null = null;

  try {
    const [embStore, queryEmb] = await Promise.all([
      ensureChunkEmbeddings(),
      embedTexts([cleaned]),
    ]);
    store = embStore;
    queryVector = queryEmb.vectors[0] ?? null;
    embeddingUsage = queryEmb.usage;
  } catch (err) {
    console.warn('[vectorStore] Query embedding unavailable, using keyword search:', err);
  }

  const useVector = Boolean(queryVector && store && Object.keys(store.entries).length > 0);

  const scored = KNOWLEDGE_CHUNKS.map((chunk) => {
    const kwScore = lexicalScore(chunk, cleaned);
    const vecEntry = useVector && store ? store.entries[chunk.id] : undefined;
    const vecScore =
      useVector && queryVector && vecEntry
        ? Math.max(0, cosineSimilarity(queryVector, vecEntry.vector))
        : 0;
    const combined = useVector ? 0.65 * vecScore + 0.35 * kwScore : kwScore;
    return {
      ...chunk,
      score: Number(combined.toFixed(4)),
      vectorScore: Number(vecScore.toFixed(4)),
      keywordScore: Number(kwScore.toFixed(4)),
    };
  }).sort((a, b) => b.score - a.score);

  const selected: Array<
    KnowledgeChunk & {
      score: number;
      vectorScore: number;
      keywordScore: number;
    }
  > = [];

  // Keep one overview chunk for broad questions like "What programs do you offer?"
  if (isBroadProgramQuestion(cleaned)) {
    const overview =
      scored.find((c) => c.id === 'programs-fees') ||
      scored.find((c) => c.isOverview);
    if (overview) {
      selected.push(overview);
    }
  }

  for (const item of scored) {
    if (selected.length >= topK) break;
    if (!selected.some((s) => s.id === item.id)) {
      selected.push(item);
    }
  }

  return {
    chunks: selected,
    embeddingUsage,
    mode: useVector ? 'hybrid_vector_keyword' : 'keyword_only',
  };
}
