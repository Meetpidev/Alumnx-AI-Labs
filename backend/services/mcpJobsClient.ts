import { getAlumnxMcpUrl, isSafeHttpUrl, isValidMcpEndpoint } from '../config/env.ts';
import type { JobRecommendation } from '../types.ts';

// Strictly read-only allowlist. post_job is intentionally forbidden.
const ALLOWED_MCP_TOOLS = new Set(['search_jobs_by_keyword', 'search_jobs_by_resume']);

export interface McpSearchResult {
  status: 'connected' | 'not_configured' | 'error';
  message?: string;
  jobs: JobRecommendation[];
  rawText?: string;
  usedQuery?: string;
}

interface CachedSchemaMap {
  endpoint: string;
  fetchedAt: number;
  tools: Map<string, { required: string[]; properties: string[] }>;
}

let cachedSchemas: CachedSchemaMap | null = null;
const SCHEMA_TTL_MS = 5 * 60 * 1000;

function parseJsonOrSse(text: string): Record<string, unknown> | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
    } catch {
      return null;
    }
  }
  const lines = trimmed.split(/\r?\n/);
  for (let i = lines.length - 1; i >= 0; i -= 1) {
    const line = lines[i].trim();
    if (line.startsWith('data:')) {
      const jsonPart = line.slice(5).trim();
      if (jsonPart && jsonPart !== '[DONE]') {
        try {
          const parsed = JSON.parse(jsonPart) as unknown;
          if (parsed && typeof parsed === 'object') {
            return parsed as Record<string, unknown>;
          }
        } catch {
          // keep scanning
        }
      }
    }
  }
  return null;
}

async function discoverToolSchemas(
  endpoint: string,
  headers: Record<string, string>
): Promise<Map<string, { required: string[]; properties: string[] }>> {
  if (
    cachedSchemas &&
    cachedSchemas.endpoint === endpoint &&
    Date.now() - cachedSchemas.fetchedAt < SCHEMA_TTL_MS
  ) {
    return cachedSchemas.tools;
  }

  const toolsMap = new Map<string, { required: string[]; properties: string[] }>();
  try {
    const listRes = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 10,
        method: 'tools/list',
        params: {},
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!listRes.ok) return toolsMap;
    const raw = await listRes.text();
    const payload = parseJsonOrSse(raw);
    const result = payload?.result as Record<string, unknown> | undefined;
    const tools = Array.isArray(result?.tools) ? result.tools : [];
    for (const tool of tools) {
      if (!tool || typeof tool !== 'object') continue;
      const t = tool as Record<string, unknown>;
      const name = String(t.name || '');
      if (!ALLOWED_MCP_TOOLS.has(name)) continue;
      const schema = t.inputSchema as Record<string, unknown> | undefined;
      const propsObj =
        schema?.properties && typeof schema.properties === 'object'
          ? Object.keys(schema.properties as Record<string, unknown>)
          : [];
      const reqArr = Array.isArray(schema?.required)
        ? schema.required.map((r) => String(r))
        : [];
      toolsMap.set(name, { required: reqArr, properties: propsObj });
    }
    if (toolsMap.size > 0) {
      cachedSchemas = { endpoint, fetchedAt: Date.now(), tools: toolsMap };
    }
  } catch {
    // Fallback to known Alumnx MCP parameter names below
  }
  return toolsMap;
}

function buildToolArguments(
  toolName: 'search_jobs_by_keyword' | 'search_jobs_by_resume',
  value: string,
  schema?: { required: string[]; properties: string[] }
): Record<string, unknown> {
  if (toolName === 'search_jobs_by_resume') {
    const preferredOrder = ['resumeText', 'resume_text', 'resume', 'text', 'content'];
    if (schema) {
      const targetKey =
        preferredOrder.find((k) => schema.required.includes(k)) ||
        preferredOrder.find((k) => schema.properties.includes(k)) ||
        schema.required[0] ||
        schema.properties[0];
      if (targetKey) {
        return { [targetKey]: value };
      }
    }
    return { resumeText: value };
  }

  const preferredKeywordKeys = ['keyword', 'keywords', 'query', 'searchTerm', 'search'];
  if (schema) {
    const targetKey =
      preferredKeywordKeys.find((k) => schema.required.includes(k)) ||
      preferredKeywordKeys.find((k) => schema.properties.includes(k)) ||
      schema.required[0] ||
      schema.properties[0];
    if (targetKey) {
      return { [targetKey]: value };
    }
  }
  return { keyword: value };
}

async function openMcpSession(endpoint: string): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json, text/event-stream',
  };

  try {
    const initRes = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: {
          protocolVersion: '2024-11-05',
          capabilities: {},
          clientInfo: { name: 'alumnx-ai-labs-agent', version: '1.0.0' },
        },
      }),
      signal: AbortSignal.timeout(10000),
    });
    const sessionId = initRes.headers.get('mcp-session-id');
    if (sessionId) {
      headers['Mcp-Session-Id'] = sessionId;
    }
    await initRes.text().catch(() => '');

    // Complete MCP handshake notification (best-effort)
    await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        jsonrpc: '2.0',
        method: 'notifications/initialized',
      }),
      signal: AbortSignal.timeout(4000),
    })
      .then((r) => r.text().catch(() => ''))
      .catch(() => '');
  } catch {
    // Continue directly for stateless MCP servers
  }
  return headers;
}

function normalizeJobObject(item: unknown, idx: number): JobRecommendation | null {
  if (!item || typeof item !== 'object') return null;
  const r = item as Record<string, unknown>;
  const title = String(
    r.title || r.job_title || r.jobTitle || r.role || r.position || r.name || ''
  ).trim();
  if (!title || title.length < 2) return null;

  // Reject objects that clearly aren't jobs
  const hasJobSignal = Boolean(
    r.company ||
      r.company_name ||
      r.companyName ||
      r.organization ||
      r.location ||
      r.url ||
      r.job_url ||
      r.jobUrl ||
      r.link ||
      r.apply_url ||
      r.applyUrl ||
      r.job_title ||
      r.jobTitle
  );
  if (!hasJobSignal) return null;

  const company = String(
    r.company || r.company_name || r.companyName || r.organization || r.employer || 'Alumnx Jobs'
  ).trim();
  const location = String(
    r.location || r.city || r.job_location || r.jobLocation || r.region || 'View posting for location'
  ).trim();
  const workMode =
    r.work_mode || r.workMode || r.remote_type || r.jobType || r.job_type
      ? String(r.work_mode || r.workMode || r.remote_type || r.jobType || r.job_type)
      : undefined;

  const rawUrl = String(
    r.url || r.job_url || r.jobUrl || r.link || r.apply_url || r.applyUrl || r.portal_url || ''
  ).trim();
  const resolvedUrl =
    rawUrl.startsWith('/') && !rawUrl.startsWith('//') ? `https://alumnx.com${rawUrl}` : rawUrl;
  const safeUrl = isSafeHttpUrl(resolvedUrl) ? resolvedUrl : 'https://alumnx.com/jobs';

  const skillsRaw =
    r.matched_skills || r.matchedSkills || r.skills || r.required_skills || r.tags || [];
  const matchedSkills = Array.isArray(skillsRaw)
    ? skillsRaw.map((s) => String(s).trim()).filter(Boolean).slice(0, 6)
    : typeof skillsRaw === 'string'
      ? skillsRaw
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 6)
      : [];

  const desc = String(
    r.match_reason || r.matchReason || r.description || r.summary || r.snippet || ''
  )
    .replace(/\s+/g, ' ')
    .slice(0, 260)
    .trim();

  return {
    id: String(r.id || r.job_id || r.jobId || r.slug || `mcp-job-${idx + 1}`),
    title,
    company,
    location,
    workMode,
    url: safeUrl,
    matchReason: desc,
    matchedSkills,
    matchScore:
      typeof r.score === 'number'
        ? r.score
        : typeof r.matchScore === 'number'
          ? r.matchScore
          : typeof r.match_score === 'number'
            ? r.match_score
            : undefined,
    source: 'alumnx_mcp',
  };
}

function findJobArraysDeep(node: unknown, depth = 0): unknown[][] {
  if (depth > 4 || !node) return [];
  const found: unknown[][] = [];

  if (Array.isArray(node)) {
    const looksLikeJobs = node.some(
      (el) => el && typeof el === 'object' && normalizeJobObject(el, 0) !== null
    );
    if (looksLikeJobs) {
      found.push(node);
    }
    return found;
  }

  if (typeof node === 'object') {
    const obj = node as Record<string, unknown>;
    const priorityKeys = [
      'jobs',
      'results',
      'matches',
      'listings',
      'postings',
      'items',
      'data',
      'startupJobs',
      'startup_jobs',
      'corporateJobs',
      'corporate_jobs',
      'recommendations',
      'openings',
    ];
    for (const k of priorityKeys) {
      if (k in obj) {
        found.push(...findJobArraysDeep(obj[k], depth + 1));
      }
    }
    for (const [k, v] of Object.entries(obj)) {
      if (!priorityKeys.includes(k) && v && typeof v === 'object') {
        found.push(...findJobArraysDeep(v, depth + 1));
      }
    }
  }
  return found;
}

function extractJobsFromPlainText(combinedText: string): JobRecommendation[] {
  const jobs: JobRecommendation[] = [];
  const seenUrls = new Set<string>();

  // 1. Markdown links: [Job Title](https://...)
  const mdLinkPattern = /\[([^\]]{3,120})\]\((https?:\/\/[^\s)]+)\)/g;
  let match: RegExpExecArray | null;
  while ((match = mdLinkPattern.exec(combinedText)) !== null && jobs.length < 15) {
    const title = match[1].replace(/\*\*/g, '').trim();
    const url = match[2].trim();
    if (isSafeHttpUrl(url) && !seenUrls.has(url) && !/^view\b|^apply\b|^open\b/i.test(title)) {
      seenUrls.add(url);
      jobs.push({
        id: `mcp-md-${jobs.length + 1}`,
        title,
        company: 'Alumnx Jobs',
        location: 'See job posting',
        url,
        matchReason: 'Returned by Alumnx Jobs MCP search.',
        matchedSkills: [],
        source: 'alumnx_mcp',
      });
    }
  }
  if (jobs.length > 0) return jobs;

  // 2. Numbered/bulleted text blocks containing bare https:// URLs
  const blocks = combinedText.split(/\n{2,}|\n(?=\d+[.)]\s+)/);
  for (const block of blocks) {
    const urlMatch = /(https?:\/\/[^\s)>]+)/.exec(block);
    if (!urlMatch) continue;
    const url = urlMatch[1].replace(/[.,;]+$/, '');
    if (!isSafeHttpUrl(url) || seenUrls.has(url)) continue;

    const lines = block
      .split(/\r?\n/)
      .map((l) => l.replace(/^\d+[.)]\s*|^[-*•]\s*/, '').replace(/\*\*/g, '').trim())
      .filter(Boolean);
    const titleLine = lines.find((l) => !l.startsWith('http') && !/^(url|link|apply)\s*:/i.test(l));
    if (!titleLine) continue;

    let title = titleLine;
    let company = 'Alumnx Jobs';
    const dashParts = titleLine.split(/\s+[—–-]\s+|\s+at\s+/i);
    if (dashParts.length >= 2) {
      title = dashParts[0].trim();
      company = dashParts.slice(1).join(' - ').trim();
    }

    const locLine = lines.find((l) => /^(location|city)\s*:/i.test(l));
    const location = locLine ? locLine.replace(/^(location|city)\s*:\s*/i, '').trim() : 'See job posting';

    seenUrls.add(url);
    jobs.push({
      id: `mcp-txt-${jobs.length + 1}`,
      title: title.slice(0, 120),
      company: company.slice(0, 80),
      location: location.slice(0, 80),
      url,
      matchReason: lines
        .filter((l) => l !== titleLine && !l.includes(url) && l !== locLine)
        .join(' ')
        .slice(0, 220),
      matchedSkills: [],
      source: 'alumnx_mcp',
    });
    if (jobs.length >= 15) break;
  }

  return jobs;
}

function extractJobsFromMcpResponse(
  result: Record<string, unknown> | undefined,
  combinedText: string
): JobRecommendation[] {
  const dedupe = (items: JobRecommendation[]) => {
    const seen = new Set<string>();
    const out: JobRecommendation[] = [];
    for (const j of items) {
      const key = `${j.title.toLowerCase()}|${j.company.toLowerCase()}|${j.url}`;
      if (!seen.has(key)) {
        seen.add(key);
        out.push(j);
      }
    }
    return out.slice(0, 15);
  };

  // 1. Inspect structuredContent deeply
  if (result?.structuredContent) {
    const arrays = findJobArraysDeep(result.structuredContent);
    const items: JobRecommendation[] = [];
    arrays.forEach((arr) => {
      arr.forEach((el, i) => {
        const job = normalizeJobObject(el, items.length + i);
        if (job) items.push(job);
      });
    });
    if (items.length > 0) return dedupe(items);
  }

  // 2. Inspect text block as JSON deeply
  if (combinedText) {
    try {
      const parsed = JSON.parse(combinedText) as unknown;
      const arrays = findJobArraysDeep(parsed);
      const items: JobRecommendation[] = [];
      arrays.forEach((arr) => {
        arr.forEach((el, i) => {
          const job = normalizeJobObject(el, items.length + i);
          if (job) items.push(job);
        });
      });
      if (items.length > 0) return dedupe(items);
    } catch {
      // Not raw JSON; try plain-text / markdown extraction below
    }

    // Also try extracting embedded JSON array/object inside prose
    const jsonMatch = /\{[\s\S]*\}|\[[\s\S]*\]/.exec(combinedText);
    if (jsonMatch) {
      try {
        const embedded = JSON.parse(jsonMatch[0]) as unknown;
        const arrays = findJobArraysDeep(embedded);
        const items: JobRecommendation[] = [];
        arrays.forEach((arr) => {
          arr.forEach((el, i) => {
            const job = normalizeJobObject(el, items.length + i);
            if (job) items.push(job);
          });
        });
        if (items.length > 0) return dedupe(items);
      } catch {
        // Ignore non-JSON brackets
      }
    }

    // 3. Parse markdown links or plain-text job listings
    return dedupe(extractJobsFromPlainText(combinedText));
  }

  return [];
}

async function callSingleMcpTool(
  toolName: 'search_jobs_by_keyword' | 'search_jobs_by_resume',
  value: string,
  session?: { endpoint: string; headers: Record<string, string>; schemas: Map<string, { required: string[]; properties: string[] }> }
): Promise<McpSearchResult> {
  if (!ALLOWED_MCP_TOOLS.has(toolName)) {
    return { status: 'error', message: 'Blocked disallowed MCP tool call.', jobs: [] };
  }

  const endpoint = session?.endpoint || getAlumnxMcpUrl();
  if (!endpoint) {
    return {
      status: 'not_configured',
      message:
        'Live Alumnx Jobs MCP is not configured in this environment (set ALUMNX_MCP_URL in Settings > Secrets using your personal link from https://alumnx.com/jobs).',
      jobs: [],
    };
  }

  if (!isValidMcpEndpoint(endpoint)) {
    return {
      status: 'error',
      message:
        'ALUMNX_MCP_URL must be a valid HTTPS URL pointing to api.alumnx.com or *.alumnx.com.',
      jobs: [],
    };
  }

  try {
    const headers = session?.headers || (await openMcpSession(endpoint));
    const schemas = session?.schemas || (await discoverToolSchemas(endpoint, headers));
    const args = buildToolArguments(toolName, value, schemas.get(toolName));

    const toolRes = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: Math.floor(Math.random() * 100000) + 100,
        method: 'tools/call',
        params: {
          name: toolName,
          arguments: args,
        },
      }),
      signal: AbortSignal.timeout(15000),
    });

    if (!toolRes.ok) {
      return {
        status: 'error',
        message: `Alumnx Jobs MCP responded with HTTP ${toolRes.status}.`,
        jobs: [],
      };
    }

    const rawBody = await toolRes.text();
    const rpcPayload = parseJsonOrSse(rawBody);
    if (!rpcPayload) {
      return {
        status: 'error',
        message: 'Received an unrecognized response format from Alumnx Jobs MCP.',
        jobs: [],
      };
    }

    if (rpcPayload.error && typeof rpcPayload.error === 'object') {
      const errObj = rpcPayload.error as Record<string, unknown>;
      return {
        status: 'error',
        message: String(errObj.message || 'MCP tool call returned an error.'),
        jobs: [],
      };
    }

    const result = rpcPayload.result as Record<string, unknown> | undefined;
    const contentBlocks = Array.isArray(result?.content) ? result.content : [];
    const textParts = contentBlocks
      .map((block) =>
        block && typeof block === 'object' && (block as Record<string, unknown>).type === 'text'
          ? String((block as Record<string, unknown>).text || '')
          : ''
      )
      .filter(Boolean);
    const combinedText = textParts.join('\n').trim();

    if (result?.isError === true) {
      return {
        status: 'error',
        message: combinedText || 'Alumnx Jobs MCP reported an error for this search.',
        jobs: [],
        rawText: combinedText,
      };
    }

    const jobs = extractJobsFromMcpResponse(result, combinedText);
    return {
      status: 'connected',
      jobs,
      rawText: combinedText,
      usedQuery: toolName === 'search_jobs_by_keyword' ? value : undefined,
      message:
        jobs.length > 0
          ? `Found ${jobs.length} matching job${jobs.length === 1 ? '' : 's'} from Alumnx Jobs.`
          : combinedText
            ? 'Received response from Alumnx Jobs MCP.'
            : 'No matching openings were returned for this query.',
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unable to reach Alumnx Jobs MCP.';
    return {
      status: 'error',
      message: `Could not query Alumnx Jobs MCP: ${message}`,
      jobs: [],
    };
  }
}

function buildKeywordVariants(rawKeyword: string): string[] {
  const cleaned = rawKeyword.replace(/\b(jobs?|roles?|openings?|positions?|hiring)\b/gi, '').trim();
  const base = cleaned || rawKeyword.trim();
  const variants: string[] = [base];

  // Expand slash-separated or multi-word phrases like "AI/ML" -> ["AI/ML", "AI", "ML", "Machine Learning"]
  if (/[/,&|]/.test(base)) {
    const parts = base
      .split(/[/,&|]+/)
      .map((p) => p.trim())
      .filter((p) => p.length >= 2);
    variants.push(...parts);
  }
  if (/\bai\b/i.test(base) && !variants.some((v) => /^ai$/i.test(v))) {
    variants.push('AI');
  }
  if (/\bai\b/i.test(base) && !variants.some((v) => /^genai$/i.test(v))) {
    variants.push('GenAI');
  }
  if (/\bml\b/i.test(base) && !variants.some((v) => /machine learning/i.test(v))) {
    variants.push('Machine Learning');
  }
  if (base.split(/\s+/).length >= 3) {
    variants.push(base.split(/\s+/).slice(0, 2).join(' '));
  }

  return Array.from(new Set(variants.map((v) => v.trim()).filter((v) => v.length >= 2))).slice(0, 5);
}

export async function searchJobsByKeyword(keyword: string): Promise<McpSearchResult> {
  const cleaned = keyword.trim().slice(0, 120);
  if (!cleaned) {
    return { status: 'error', message: 'Please provide a search keyword.', jobs: [] };
  }

  const endpoint = getAlumnxMcpUrl();
  if (!endpoint) {
    return {
      status: 'not_configured',
      message:
        'Live Alumnx Jobs MCP is not configured in this environment (set ALUMNX_MCP_URL in Settings > Secrets using your personal link from https://alumnx.com/jobs).',
      jobs: [],
    };
  }

  if (!isValidMcpEndpoint(endpoint)) {
    return {
      status: 'error',
      message:
        'ALUMNX_MCP_URL must be a valid HTTPS URL pointing to api.alumnx.com or *.alumnx.com.',
      jobs: [],
    };
  }

  const headers = await openMcpSession(endpoint);
  const schemas = await discoverToolSchemas(endpoint, headers);
  const session = { endpoint, headers, schemas };

  const variants = buildKeywordVariants(cleaned);
  let lastResult: McpSearchResult | null = null;
  const combinedJobs: JobRecommendation[] = [];
  const seenUrls = new Set<string>();
  const rawTexts: string[] = [];

  for (const variant of variants) {
    const res = await callSingleMcpTool('search_jobs_by_keyword', variant, session);
    lastResult = res;
    if (res.status === 'error' || res.status === 'not_configured') {
      if (combinedJobs.length === 0) return res;
      break;
    }
    if (res.rawText && !/no (matching )?jobs found|0 jobs/i.test(res.rawText)) {
      rawTexts.push(res.rawText);
    }
    for (const job of res.jobs) {
      const key = `${job.title.toLowerCase()}|${job.company.toLowerCase()}`;
      if (!seenUrls.has(key)) {
        seenUrls.add(key);
        combinedJobs.push(job);
      }
    }
    // Stop early once we have plenty of real matching openings
    if (combinedJobs.length >= 6) break;
  }

  if (combinedJobs.length > 0) {
    return {
      status: 'connected',
      jobs: combinedJobs.slice(0, 10),
      rawText: rawTexts.join('\n\n'),
      usedQuery: variants[0],
      message: `Found ${combinedJobs.length} matching job${combinedJobs.length === 1 ? '' : 's'} from Alumnx Jobs.`,
    };
  }

  const mergedRawText = rawTexts.join('\n\n') || lastResult?.rawText || '';
  if (lastResult) {
    return {
      ...lastResult,
      rawText: mergedRawText || undefined,
    };
  }

  return {
    status: 'connected',
    jobs: [],
    rawText: mergedRawText || undefined,
    usedQuery: cleaned,
    message: 'No matching openings were returned for this query.',
  };
}

export async function searchJobsByResumeText(resumeText: string): Promise<McpSearchResult> {
  const cleaned = resumeText.trim().slice(0, 8000);
  if (!cleaned) {
    return { status: 'error', message: 'No resume text available to match.', jobs: [] };
  }
  return callSingleMcpTool('search_jobs_by_resume', cleaned);
}
