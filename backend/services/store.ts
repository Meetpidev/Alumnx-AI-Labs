import fs from 'fs';
import path from 'path';
import { Pool } from 'pg';
import type { ApplicationStatus, Conversation, DatabaseSchema, SavedJob } from '../types.ts';

const LEGACY_STORE_PATH = path.resolve(process.cwd(), 'backend', 'data', 'store.json');
let pool: Pool | undefined;
let initializationPromise: Promise<void> | undefined;

function getPool(): Pool {
  if (!pool) {
    throw new Error('PostgreSQL has not been initialized.');
  }
  return pool;
}

function readLegacyDatabase(): DatabaseSchema {
  if (!fs.existsSync(LEGACY_STORE_PATH)) {
    return { conversations: [], savedJobs: [], updatedAt: new Date().toISOString() };
  }

  try {
    const parsed = JSON.parse(fs.readFileSync(LEGACY_STORE_PATH, 'utf-8')) as Partial<DatabaseSchema>;
    if (!Array.isArray(parsed.conversations)) {
      throw new Error('The legacy store does not contain a valid conversations array.');
    }
    return {
      conversations: parsed.conversations,
      savedJobs: Array.isArray(parsed.savedJobs) ? parsed.savedJobs : [],
      updatedAt: parsed.updatedAt || new Date().toISOString(),
    };
  } catch (err) {
    throw new Error('Failed to read legacy backend/data/store.json for PostgreSQL migration.', {
      cause: err,
    });
  }
}

async function createTables(database: Pool): Promise<void> {
  await database.query(`
    CREATE TABLE IF NOT EXISTS alumnx_ai_conversations (
      id TEXT PRIMARY KEY,
      data JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL
    )
  `);
  await database.query(`
    CREATE TABLE IF NOT EXISTS alumnx_ai_saved_jobs (
      id TEXT PRIMARY KEY,
      data JSONB NOT NULL,
      saved_at TIMESTAMPTZ NOT NULL
    )
  `);
  await database.query(
    'CREATE INDEX IF NOT EXISTS alumnx_ai_saved_jobs_saved_at_idx ON alumnx_ai_saved_jobs (saved_at DESC)'
  );
}

async function migrateLegacyData(database: Pool): Promise<void> {
  const legacy = readLegacyDatabase();
  const client = await database.connect();
  try {
    await client.query('BEGIN');
    const counts = await client.query<{
      conversation_count: string;
      saved_job_count: string;
    }>(`
      SELECT
        (SELECT COUNT(*) FROM alumnx_ai_conversations) AS conversation_count,
        (SELECT COUNT(*) FROM alumnx_ai_saved_jobs) AS saved_job_count
    `);
    const row = counts.rows[0];

    if (Number(row?.conversation_count) === 0) {
      for (const conversation of legacy.conversations) {
        await client.query(
          `INSERT INTO alumnx_ai_conversations (id, data, updated_at)
           VALUES ($1, $2::jsonb, $3)
           ON CONFLICT (id) DO NOTHING`,
          [conversation.id, JSON.stringify(conversation), conversation.updatedAt]
        );
      }
    }

    if (Number(row?.saved_job_count) === 0) {
      for (const job of legacy.savedJobs || []) {
        await client.query(
          `INSERT INTO alumnx_ai_saved_jobs (id, data, saved_at)
           VALUES ($1, $2::jsonb, $3)
           ON CONFLICT (id) DO NOTHING`,
          [job.id, JSON.stringify(job), job.savedAt]
        );
      }
    }
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function connectDatabase(): Promise<void> {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new Error('DATABASE_URL must be configured to use PostgreSQL persistence.');
  }

  const database = new Pool({ connectionString });
  try {
    await createTables(database);
    await migrateLegacyData(database);
    pool = database;
  } catch (err) {
    await database.end();
    throw err;
  }
}

export function initializeDatabase(): Promise<void> {
  if (pool) return Promise.resolve();
  if (!initializationPromise) {
    initializationPromise = connectDatabase().finally(() => {
      initializationPromise = undefined;
    });
  }
  return initializationPromise;
}

export async function listConversations(): Promise<Conversation[]> {
  const result = await getPool().query<{ data: Conversation }>(
    `SELECT data FROM alumnx_ai_conversations
     ORDER BY COALESCE((data->>'pinned')::boolean, false) DESC, updated_at DESC`
  );
  return result.rows.map((row) => row.data);
}

export async function getConversationById(id: string): Promise<Conversation | undefined> {
  const result = await getPool().query<{ data: Conversation }>(
    'SELECT data FROM alumnx_ai_conversations WHERE id = $1',
    [id]
  );
  return result.rows[0]?.data;
}

export async function saveConversation(conversation: Conversation): Promise<Conversation> {
  await getPool().query(
    `INSERT INTO alumnx_ai_conversations (id, data, updated_at)
     VALUES ($1, $2::jsonb, $3)
     ON CONFLICT (id)
     DO UPDATE SET data = EXCLUDED.data, updated_at = EXCLUDED.updated_at`,
    [conversation.id, JSON.stringify(conversation), conversation.updatedAt]
  );
  return conversation;
}

export async function deleteConversationById(id: string): Promise<boolean> {
  const result = await getPool().query('DELETE FROM alumnx_ai_conversations WHERE id = $1', [id]);
  return Boolean(result.rowCount);
}

export async function listSavedJobs(): Promise<SavedJob[]> {
  const result = await getPool().query<{ data: SavedJob }>(
    'SELECT data FROM alumnx_ai_saved_jobs ORDER BY saved_at DESC'
  );
  return result.rows.map((row) => row.data);
}

export async function saveJobBookmark(job: SavedJob): Promise<SavedJob> {
  const database = getPool();
  const existing = await database.query<{ id: string; data: SavedJob }>(
    `SELECT id, data FROM alumnx_ai_saved_jobs
     WHERE id = $1 OR data->>'url' = $2
     ORDER BY CASE WHEN id = $1 THEN 0 ELSE 1 END
     LIMIT 1`,
    [job.id, job.url]
  );

  const current = existing.rows[0];
  const saved = current ? { ...current.data, ...job } : job;
  if (current) {
    await database.query(
      `UPDATE alumnx_ai_saved_jobs
       SET id = $1, data = $2::jsonb, saved_at = $3
       WHERE id = $4`,
      [saved.id, JSON.stringify(saved), saved.savedAt, current.id]
    );
  } else {
    await database.query(
      `INSERT INTO alumnx_ai_saved_jobs (id, data, saved_at)
       VALUES ($1, $2::jsonb, $3)`,
      [saved.id, JSON.stringify(saved), saved.savedAt]
    );
  }
  return saved;
}

export async function updateSavedJob(
  id: string,
  updates: { status?: ApplicationStatus; note?: string }
): Promise<SavedJob | null> {
  const database = getPool();
  const result = await database.query<{ data: SavedJob }>(
    'SELECT data FROM alumnx_ai_saved_jobs WHERE id = $1',
    [id]
  );
  const current = result.rows[0]?.data;
  if (!current) return null;

  const updated: SavedJob = {
    ...current,
    ...(updates.status !== undefined ? { status: updates.status } : {}),
    ...(updates.note !== undefined ? { note: updates.note } : {}),
  };
  await database.query(
    'UPDATE alumnx_ai_saved_jobs SET data = $2::jsonb WHERE id = $1',
    [id, JSON.stringify(updated)]
  );
  return updated;
}

export async function removeSavedJob(id: string): Promise<boolean> {
  const result = await getPool().query('DELETE FROM alumnx_ai_saved_jobs WHERE id = $1', [id]);
  return Boolean(result.rowCount);
}

export function recalculateConversationTotals(conv: Conversation): void {
  let totalIn = 0;
  let totalOut = 0;
  let totalCost = 0;
  let queryCount = 0;

  for (const msg of conv.messages) {
    if (msg.role === 'user') {
      queryCount += 1;
    }
    if (msg.usage) {
      totalIn += msg.usage.inputTokens;
      totalOut += msg.usage.outputTokens;
      totalCost += msg.usage.costUsd;
    }
  }

  conv.messageCount = conv.messages.length;
  conv.queryCount = queryCount;
  conv.totalInputTokens = totalIn;
  conv.totalOutputTokens = totalOut;
  conv.totalTokens = totalIn + totalOut;
  conv.totalCostUsd = Number(totalCost.toFixed(8));

  const lastMsg = conv.messages[conv.messages.length - 1];
  if (lastMsg) {
    if (lastMsg.attachment) {
      conv.lastMessagePreview = `Resume: ${lastMsg.attachment.fileName}`;
    } else {
      conv.lastMessagePreview = lastMsg.content.replace(/\s+/g, ' ').trim().slice(0, 120);
    }
    conv.updatedAt = lastMsg.createdAt;
  }

  const latestFeedbackMsg = [...conv.messages]
    .reverse()
    .find((m) => m.role === 'assistant' && m.feedback);
  conv.latestHumanFeedback = latestFeedbackMsg?.feedback
    ? {
        sentiment: latestFeedbackMsg.feedback.sentiment,
        submittedAt: latestFeedbackMsg.feedback.submittedAt,
      }
    : undefined;

  const latestAiEvalMsg = [...conv.messages]
    .reverse()
    .find((m) => m.role === 'assistant' && m.aiSentiment);
  conv.latestAiSentiment = latestAiEvalMsg?.aiSentiment;
}
