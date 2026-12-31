import dotenv from 'dotenv';

dotenv.config();

export const MODEL_NAME = 'gemini-3.1-flash-lite';
export const EMBEDDING_MODEL_NAME = 'gemini-embedding-2';
export const USD_TO_INR_RATE = 92.35;

// Exact pricing assumptions specified for Alumnx AI Labs Agent evaluation
// Input: $0.25 / 1M tokens | Output: $1.50 / 1M tokens | 1 USD = ₹92.35
export const MODEL_PRICING = {
  model: MODEL_NAME,
  embeddingModel: EMBEDDING_MODEL_NAME,
  inputPerMillionUsd: 0.25,
  outputPerMillionUsd: 1.50,
  embeddingPerMillionUsd: 0.02,
  usdToInr: USD_TO_INR_RATE,
  currency: 'USD',
  label: 'gemini-3.1-flash-lite ($0.25 / 1M in, $1.50 / 1M out · ₹92.35 / USD)',
} as const;

export function getGeminiApiKey(): string {
  return (process.env.GEMINI_API_KEY || '').trim();
}

export function getAlumnxMcpUrl(): string {
  return (process.env.ALUMNX_MCP_URL || '').trim();
}

export function isValidMcpEndpoint(rawUrl: string): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    const blockedHosts = ['localhost', '127.0.0.1', '0.0.0.0', '169.254.169.254'];
    if (blockedHosts.includes(host)) return false;
    if (
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      host.startsWith('[::1]') ||
      host.endsWith('.local')
    ) {
      return false;
    }
    return host === 'api.alumnx.com' || host.endsWith('.alumnx.com');
  } catch {
    return false;
  }
}

export function isSafeHttpUrl(rawUrl: string): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function estimateCostUsd(inputTokens: number, outputTokens: number): number {
  const inCost = (Math.max(0, inputTokens) / 1_000_000) * MODEL_PRICING.inputPerMillionUsd;
  const outCost = (Math.max(0, outputTokens) / 1_000_000) * MODEL_PRICING.outputPerMillionUsd;
  return Number((inCost + outCost).toFixed(8));
}

export function estimateEmbeddingCostUsd(inputTokens: number): number {
  const cost = (Math.max(0, inputTokens) / 1_000_000) * MODEL_PRICING.embeddingPerMillionUsd;
  return Number(cost.toFixed(8));
}

export function usdToInr(costUsd: number): number {
  return Number((Math.max(0, costUsd) * USD_TO_INR_RATE).toFixed(4));
}
