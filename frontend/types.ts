export type QuestionCategory =
  | 'Programs & Courses'
  | 'Job Opportunities'
  | 'Admission & Cohorts'
  | 'Career Guidance'
  | 'Projects & Success Stories'
  | 'FDE Talent Hunt'
  | 'Others';

export type SentimentLabel = 'Happy' | 'Neutral' | 'Not happy';

export type FeedbackSource = 'Human Provided' | 'AI Evaluated';

export type TokenStage =
  | 'Tool Selection & Rewrite'
  | 'Vector Embedding'
  | 'Intent & Category'
  | 'KB Response'
  | 'Resume Extraction'
  | 'Job Ranking'
  | 'AI Sentiment Eval'
  | 'Interview Prep';

export type ApplicationStatus = 'Saved' | 'Applied' | 'Interviewing' | 'Offer' | 'Archived';

export interface StageTokenUsage {
  stage: TokenStage;
  model: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  costUsd: number;
  latencyMs: number;
  isEstimated: boolean;
}

export interface MessageUsageSummary {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  costUsd: number;
  stages: StageTokenUsage[];
}

export interface JobRecommendation {
  id: string;
  title: string;
  company: string;
  location: string;
  workMode?: string;
  url: string;
  matchReason: string;
  missingSkill?: string;
  matchedSkills: string[];
  matchScore?: number;
  source: 'alumnx_mcp';
}

export interface SavedJob extends JobRecommendation {
  savedAt: string;
  note?: string;
  status?: ApplicationStatus;
}

export interface JobPrepPlan {
  jobTitle: string;
  company: string;
  coverNote: string;
  interviewQuestions: Array<{
    question: string;
    focus: string;
    talkingPoint: string;
  }>;
  actionPlan: Array<{
    phase: string;
    goal: string;
  }>;
  usage: StageTokenUsage;
}

export interface HybridSearchChunkResult {
  id: string;
  headingPath: string;
  title: string;
  content: string;
  score: number;
  vectorScore: number;
  keywordScore: number;
}

export interface HybridSearchResponse {
  query: string;
  mode: 'hybrid_vector_keyword' | 'keyword_only';
  totalChunks: number;
  chunks: HybridSearchChunkResult[];
  embeddingUsage: StageTokenUsage | null;
}

export interface ResumeAnalysisSummary {
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  candidateName?: string;
  experienceYears?: string;
  summary: string;
  skills: string[];
  qualifications: string[];
  recommendedRoles: string[];
  skillsToHighlight: string[];
  skillGaps: string[];
  searchKeywords: string[];
  mcpStatus: 'connected' | 'not_configured' | 'error';
  mcpMessage?: string;
  jobs: JobRecommendation[];
}

export interface MessageFeedback {
  sentiment: SentimentLabel;
  source: 'Human Provided';
  comment?: string;
  submittedAt: string;
}

export interface AiSentimentResult {
  sentiment: SentimentLabel;
  source: 'AI Evaluated';
  confidence: number;
  rationale: string;
  evaluatedAt: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  category?: QuestionCategory;
  groundedSources?: string[];
  outOfScope?: boolean;
  usage?: MessageUsageSummary;
  attachment?: {
    fileName: string;
    fileSizeBytes: number;
    mimeType: string;
  };
  resumeAnalysis?: ResumeAnalysisSummary;
  jobs?: JobRecommendation[];
  jobSearchStatus?: {
    status: 'connected' | 'not_configured' | 'error';
    tool: 'search_jobs_by_keyword' | 'search_jobs_by_resume';
    query?: string;
    message?: string;
    suggestedKeywords?: string[];
  };
  feedback?: MessageFeedback;
  aiSentiment?: AiSentimentResult;
  followUpSuggestions?: string[];
}

export interface ConversationSummary {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  primaryCategory: QuestionCategory;
  messageCount: number;
  queryCount: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  totalTokens: number;
  totalCostUsd: number;
  lastMessagePreview: string;
  latestHumanFeedback?: {
    sentiment: SentimentLabel;
    submittedAt: string;
  };
  latestAiSentiment?: AiSentimentResult;
  pinned?: boolean;
}

export interface ConversationDetail extends ConversationSummary {
  messages: ChatMessage[];
}

export interface KnowledgeBaseSection {
  id: string;
  category: string;
  title: string;
  summary: string;
  keywords: string[];
  content: string;
  sampleQuestions: string[];
}

export interface PricingInfo {
  model: string;
  embeddingModel?: string;
  inputPerMillionUsd: number;
  outputPerMillionUsd: number;
  embeddingPerMillionUsd?: number;
  usdToInr?: number;
  currency: string;
  label: string;
}

export interface ConfigStatus {
  geminiConfigured: boolean;
  mcpConfigured: boolean;
  pricing: PricingInfo;
}

export interface AnalyticsOverview {
  range: string;
  pricing: PricingInfo;
  kpis: {
    totalConversations: number;
    totalQueries: number;
    totalResponses: number;
    totalInputTokens: number;
    totalOutputTokens: number;
    totalTokens: number;
    estimatedCostUsd: number;
    humanFeedbackCount: number;
    aiEvaluatedCount: number;
    avgLatencyMs?: number;
    outOfScopeCount?: number;
    savedJobsCount?: number;
  };
  questionTypes: Array<{
    category: QuestionCategory;
    count: number;
    percentage: number;
  }>;
  sentimentDistribution: Array<{
    sentiment: SentimentLabel;
    count: number;
    percentage: number;
  }>;
  feedbackSourceBreakdown: Array<{
    source: FeedbackSource;
    count: number;
    percentage: number;
    sentiments: Record<SentimentLabel, number>;
  }>;
  trend: Array<{
    date: string;
    tokens: number;
    costUsd: number;
    queries: number;
  }>;
  stageBreakdown: Array<{
    stage: TokenStage;
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
    costUsd: number;
    calls: number;
    percentage: number;
  }>;
  recentFeedbackComments?: Array<{
    conversationId: string;
    conversationTitle: string;
    messageId: string;
    sentiment: SentimentLabel;
    comment: string;
    submittedAt: string;
  }>;
  recentConversations: Array<{
    id: string;
    title: string;
    sampleQuestion: string;
    category: QuestionCategory;
    feedback: SentimentLabel;
    sentimentSource: FeedbackSource | null;
    humanFeedback: SentimentLabel | null;
    aiSentiment: SentimentLabel | null;
    queryCount: number;
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
    costUsd: number;
    updatedAt: string;
    hasResume: boolean;
  }>;
}
