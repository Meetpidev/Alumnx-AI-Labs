import { GoogleGenAI } from '@google/genai';
import {
  EMBEDDING_MODEL_NAME,
  estimateCostUsd,
  estimateEmbeddingCostUsd,
  getGeminiApiKey,
  MODEL_NAME,
} from '../config/env.ts';
import type { StageTokenUsage, TokenStage } from '../types.ts';

let cachedClient: GoogleGenAI | null = null;
let cachedAudioClient: GoogleGenAI | null = null;
let cachedKey = '';

function getAudioClient(): GoogleGenAI {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new GeminiConfigError(
      'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.'
    );
  }
  if (!cachedAudioClient || cachedKey !== apiKey) {
    cachedAudioClient = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedAudioClient;
}

export function getGeminiClient(): GoogleGenAI {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new GeminiConfigError(
      'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.'
    );
  }
  if (!cachedClient || cachedKey !== apiKey) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    cachedKey = apiKey;
  }
  return cachedClient;
}

export class GeminiConfigError extends Error {
  statusCode = 503;
  constructor(message: string) {
    super(message);
    this.name = 'GeminiConfigError';
  }
}

export function approxTokens(text: string): number {
  if (!text) return 0;
  return Math.max(1, Math.ceil(text.length / 4));
}

function readNumber(obj: unknown, keys: string[]): number | undefined {
  if (!obj || typeof obj !== 'object') return undefined;
  const record = obj as Record<string, unknown>;
  for (const key of keys) {
    const val = record[key];
    if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
      return Math.round(val);
    }
  }
  return undefined;
}

export interface InteractionCallResult {
  text: string;
  steps: Array<Record<string, unknown>>;
  usage: StageTokenUsage;
}

export async function runGeminiInteraction(params: {
  stage: TokenStage;
  input: string | Array<Record<string, unknown>>;
  systemInstruction?: string;
  tools?: Array<Record<string, unknown>>;
  responseFormat?: {
    type: 'text';
    mime_type: 'application/json';
    schema?: Record<string, unknown>;
  };
  estimatedInputChars?: number;
}): Promise<InteractionCallResult> {
  const ai = getGeminiClient();
  const startedAt = Date.now();

  const requestBody: Record<string, unknown> = {
    model: MODEL_NAME,
    input: params.input,
    store: false,
  };

  if (params.systemInstruction) {
    requestBody.system_instruction = params.systemInstruction;
  }
  if (params.tools && params.tools.length > 0) {
    requestBody.tools = params.tools;
  }
  if (params.responseFormat) {
    requestBody.response_format = params.responseFormat;
  }

  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  let interaction: Record<string, unknown>;
  try {
    const timeoutPromise = new Promise<never>((_, reject) => {
      timeoutId = setTimeout(
        () => reject(new Error('Gemini API request timed out after 30 seconds. Please try again.')),
        30000
      );
    });
    interaction = (await Promise.race([
      ai.interactions.create(
        requestBody as unknown as Parameters<typeof ai.interactions.create>[0]
      ),
      timeoutPromise,
    ])) as unknown as Record<string, unknown>;
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED') || message.includes('403')) {
      throw new Error(
        'Gemini API key appears invalid or lacks permission. Please verify GEMINI_API_KEY in Settings > Secrets.'
      );
    }
    if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
      throw new Error(
        'Gemini API quota temporarily reached. Please wait a moment and try again.'
      );
    }
    throw new Error(`Gemini API request failed: ${message}`);
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }

  const latencyMs = Date.now() - startedAt;
  const outputText = typeof interaction.output_text === 'string' ? interaction.output_text : '';
  const steps = Array.isArray(interaction.steps)
    ? (interaction.steps as Array<Record<string, unknown>>)
    : [];

  const usageObj = interaction.usage as Record<string, unknown> | undefined;
  const rawInputTokens = readNumber(usageObj, [
    'total_input_tokens',
    'input_tokens',
    'prompt_token_count',
    'promptTokens',
  ]);
  const rawOutputTokens = readNumber(usageObj, [
    'total_output_tokens',
    'output_tokens',
    'candidates_token_count',
    'outputTokens',
  ]);
  const rawThoughtTokens =
    readNumber(usageObj, ['total_thought_tokens', 'thought_tokens', 'thinking_tokens']) ?? 0;

  let inputTokens: number;
  let outputTokens: number;
  let isEstimated = false;

  if (rawInputTokens !== undefined && rawOutputTokens !== undefined) {
    inputTokens = rawInputTokens;
    outputTokens = rawOutputTokens + rawThoughtTokens;
  } else {
    isEstimated = true;
    const inputString =
      typeof params.input === 'string'
        ? params.input
        : JSON.stringify(params.input).slice(0, params.estimatedInputChars ?? 12000);
    inputTokens =
      approxTokens(params.systemInstruction || '') +
      approxTokens(inputString) +
      (params.estimatedInputChars && typeof params.input !== 'string'
        ? Math.ceil(params.estimatedInputChars / 16)
        : 0);
    outputTokens = approxTokens(outputText);
  }

  const totalTokens = inputTokens + outputTokens;
  const costUsd = estimateCostUsd(inputTokens, outputTokens);

  return {
    text: outputText,
    steps,
    usage: {
      stage: params.stage,
      model: MODEL_NAME,
      inputTokens,
      outputTokens,
      totalTokens,
      costUsd,
      latencyMs,
      isEstimated,
    },
  };
}

export async function embedTexts(
  texts: string[]
): Promise<{ vectors: number[][]; usage: StageTokenUsage }> {
  const ai = getGeminiClient();
  const startedAt = Date.now();
  const totalChars = texts.reduce((s, t) => s + t.length, 0);

  const vectors = await Promise.all(
    texts.map(async (text) => {
      const result = await ai.models.embedContent({
        model: EMBEDDING_MODEL_NAME,
        contents: text,
      });
      return result.embeddings?.[0]?.values ?? [];
    })
  );

  const latencyMs = Date.now() - startedAt;
  const inputTokens = Math.max(1, Math.ceil(totalChars / 4));
  const costUsd = estimateEmbeddingCostUsd(inputTokens);

  return {
    vectors,
    usage: {
      stage: 'Vector Embedding',
      model: EMBEDDING_MODEL_NAME,
      inputTokens,
      outputTokens: 0,
      totalTokens: inputTokens,
      costUsd,
      latencyMs,
      isEstimated: true,
    },
  };
}

export async function transcribeAudioBuffer(
  buffer: Buffer,
  rawMimeType: string
): Promise<{ text: string; model: string; latencyMs: number }> {
  const startedAt = Date.now();
  const baseMime = (rawMimeType || 'audio/webm').split(';')[0].trim().toLowerCase();
  const supportedMime =
    baseMime === 'audio/m4a' || baseMime === 'audio/x-m4a'
      ? 'audio/mp4'
      : baseMime === 'audio/mpeg'
        ? 'audio/mp3'
        : baseMime || 'audio/webm';

  const base64Audio = buffer.toString('base64');
  const promptInput = [
    {
      type: 'audio',
      data: base64Audio,
      mime_type: supportedMime,
    },
    {
      type: 'text',
      text: 'Transcribe the spoken words accurately in the original language. Return only the transcript text with no quotes or commentary.',
    },
  ];

  // Prefer dedicated gemini-3.5-transcribe on v1beta; fall back to configured gemini-3.1-flash-lite if needed.
  try {
    const audioAi = getAudioClient();
    const interaction = (await audioAi.interactions.create(
      {
        model: 'gemini-3.5-transcribe',
        input: promptInput,
        store: false,
      } as unknown as Parameters<typeof audioAi.interactions.create>[0]
    )) as unknown as Record<string, unknown>;
    const text = typeof interaction.output_text === 'string' ? interaction.output_text.trim() : '';
    return { text, model: 'gemini-3.5-transcribe', latencyMs: Date.now() - startedAt };
  } catch {
    const fallback = await runGeminiInteraction({
      stage: 'KB Response',
      input: promptInput,
      estimatedInputChars: buffer.length,
    });
    return {
      text: fallback.text.trim(),
      model: MODEL_NAME,
      latencyMs: Date.now() - startedAt,
    };
  }
}
