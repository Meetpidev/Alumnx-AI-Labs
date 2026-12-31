import type {
  AnalyticsOverview,
  ApplicationStatus,
  ChatMessage,
  ConfigStatus,
  ConversationDetail,
  ConversationSummary,
  HybridSearchResponse,
  JobPrepPlan,
  JobRecommendation,
  KnowledgeBaseSection,
  SavedJob,
  SentimentLabel,
} from '../types.ts';

async function parseResponse<T>(res: Response): Promise<T> {
  const text = await res.text();
  let data: Record<string, unknown> = {};
  if (text) {
    try {
      data = JSON.parse(text) as Record<string, unknown>;
    } catch {
      if (!res.ok) {
        throw new Error(`Request failed (${res.status}).`);
      }
    }
  }
  if (!res.ok) {
    throw new Error(String(data.error || `Request failed (${res.status}).`));
  }
  return data as T;
}

export async function fetchConfigStatus(): Promise<ConfigStatus> {
  const res = await fetch('/api/config/status');
  return parseResponse<ConfigStatus>(res);
}

export async function fetchKnowledgeBase(): Promise<{
  sections: KnowledgeBaseSection[];
  totalChunks: number;
}> {
  const res = await fetch('/api/knowledge-base');
  const data = await parseResponse<{ sections: KnowledgeBaseSection[]; totalChunks?: number }>(res);
  return {
    sections: data.sections,
    totalChunks: data.totalChunks ?? data.sections.length,
  };
}

export async function searchKnowledgeBase(
  query: string,
  topK = 4
): Promise<HybridSearchResponse> {
  const res = await fetch('/api/knowledge-base/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, topK }),
  });
  return parseResponse<HybridSearchResponse>(res);
}

export async function fetchConversations(): Promise<ConversationSummary[]> {
  const res = await fetch('/api/conversations');
  const data = await parseResponse<{ conversations: ConversationSummary[] }>(res);
  return data.conversations;
}

export async function fetchConversation(id: string): Promise<ConversationDetail> {
  const res = await fetch(`/api/conversations/${encodeURIComponent(id)}`);
  const data = await parseResponse<{ conversation: ConversationDetail }>(res);
  return data.conversation;
}

export async function createConversation(title?: string): Promise<ConversationDetail> {
  const res = await fetch('/api/conversations', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title }),
  });
  const data = await parseResponse<{ conversation: ConversationDetail }>(res);
  return data.conversation;
}

export async function renameConversation(id: string, title: string): Promise<ConversationDetail> {
  const res = await fetch(`/api/conversations/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title }),
  });
  const data = await parseResponse<{ conversation: ConversationDetail }>(res);
  return data.conversation;
}

export async function togglePinConversation(
  id: string,
  pinned: boolean
): Promise<ConversationDetail> {
  const res = await fetch(`/api/conversations/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pinned }),
  });
  const data = await parseResponse<{ conversation: ConversationDetail }>(res);
  return data.conversation;
}

export async function deleteConversation(id: string): Promise<void> {
  const res = await fetch(`/api/conversations/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  await parseResponse<{ deleted: boolean }>(res);
}

export async function sendChatMessage(
  conversationId: string,
  text: string
): Promise<{
  conversation: ConversationDetail;
  userMessage: ChatMessage;
  assistantMessage: ChatMessage;
}> {
  const res = await fetch(`/api/conversations/${encodeURIComponent(conversationId)}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
    signal: AbortSignal.timeout(45000),
  });
  return parseResponse(res);
}

export async function uploadResume(
  conversationId: string,
  file: File,
  note?: string
): Promise<{
  conversation: ConversationDetail;
  userMessage: ChatMessage;
  assistantMessage: ChatMessage;
}> {
  const form = new FormData();
  form.append('resume', file);
  if (note) {
    form.append('note', note);
  }
  const res = await fetch(`/api/conversations/${encodeURIComponent(conversationId)}/resume`, {
    method: 'POST',
    body: form,
    signal: AbortSignal.timeout(60000),
  });
  return parseResponse(res);
}

export async function submitFeedback(
  conversationId: string,
  messageId: string,
  sentiment: SentimentLabel,
  comment?: string
): Promise<{ message: ChatMessage; conversation: ConversationDetail }> {
  const res = await fetch(`/api/conversations/${encodeURIComponent(conversationId)}/feedback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messageId, sentiment, comment }),
  });
  return parseResponse(res);
}

export async function fetchAnalytics(range: '7d' | '30d' | 'all'): Promise<AnalyticsOverview> {
  const res = await fetch(`/api/analytics/overview?range=${encodeURIComponent(range)}`);
  return parseResponse<AnalyticsOverview>(res);
}

export async function fetchSavedJobs(): Promise<SavedJob[]> {
  const res = await fetch('/api/jobs/saved');
  const data = await parseResponse<{ jobs: SavedJob[] }>(res);
  return data.jobs;
}

export async function saveJob(job: JobRecommendation): Promise<SavedJob[]> {
  const res = await fetch('/api/jobs/saved', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id: job.id,
      title: job.title,
      company: job.company,
      location: job.location,
      workMode: job.workMode,
      url: job.url,
      matchReason: job.matchReason,
      missingSkill: job.missingSkill,
      matchedSkills: job.matchedSkills,
      matchScore: job.matchScore,
    }),
  });
  const data = await parseResponse<{ jobs: SavedJob[] }>(res);
  return data.jobs;
}

export async function updateSavedJobDetails(
  id: string,
  updates: { status?: ApplicationStatus; note?: string }
): Promise<SavedJob[]> {
  const res = await fetch(`/api/jobs/saved/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates),
  });
  const data = await parseResponse<{ jobs: SavedJob[] }>(res);
  return data.jobs;
}

export async function deleteSavedJob(id: string): Promise<SavedJob[]> {
  const res = await fetch(`/api/jobs/saved/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  const data = await parseResponse<{ jobs: SavedJob[] }>(res);
  return data.jobs;
}

export async function generateJobPrep(
  job: JobRecommendation,
  conversationId?: string
): Promise<JobPrepPlan> {
  const res = await fetch('/api/jobs/prep', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: job.title,
      company: job.company,
      location: job.location,
      matchReason: job.matchReason,
      missingSkill: job.missingSkill,
      matchedSkills: job.matchedSkills,
      conversationId,
    }),
    signal: AbortSignal.timeout(40000),
  });
  const data = await parseResponse<{ plan: JobPrepPlan }>(res);
  return data.plan;
}

export async function transcribeAudio(
  blob: Blob,
  fileName = 'recording.webm'
): Promise<{ text: string; model: string; latencyMs: number }> {
  const form = new FormData();
  form.append('audio', blob, fileName);
  const res = await fetch('/api/transcribe', {
    method: 'POST',
    body: form,
    signal: AbortSignal.timeout(30000),
  });
  return parseResponse(res);
}
