import { Router } from 'express';
import { MODEL_PRICING } from '../config/env.ts';
import { listConversations, listSavedJobs } from '../services/store.ts';
import { asyncRoute } from '../utils/asyncRoute.ts';
import type { QuestionCategory, SentimentLabel, TokenStage } from '../types.ts';

export const analyticsRouter = Router();

const CATEGORIES: QuestionCategory[] = [
  'Programs & Courses',
  'Job Opportunities',
  'Admission & Cohorts',
  'Career Guidance',
  'Projects & Success Stories',
  'FDE Talent Hunt',
  'Others',
];

const SENTIMENTS: SentimentLabel[] = ['Happy', 'Neutral', 'Not happy'];

const STAGES: TokenStage[] = [
  'Tool Selection & Rewrite',
  'Vector Embedding',
  'Intent & Category',
  'KB Response',
  'Resume Extraction',
  'Job Ranking',
  'AI Sentiment Eval',
];

analyticsRouter.get('/overview', asyncRoute(async (req, res) => {
  const range = String(req.query.range || 'all');
  const nowMs = Date.now();
  const cutoffMs =
    range === '7d'
      ? nowMs - 7 * 24 * 60 * 60 * 1000
      : range === '30d'
        ? nowMs - 30 * 24 * 60 * 60 * 1000
        : 0;

  const allConversations = await listConversations();
  const conversations = allConversations.filter(
    (c) => new Date(c.updatedAt).getTime() >= cutoffMs
  );

  let totalQueries = 0;
  let totalResponses = 0;
  let totalInputTokens = 0;
  let totalOutputTokens = 0;
  let totalCostUsd = 0;

  const categoryCounts = new Map<QuestionCategory, number>();
  for (const cat of CATEGORIES) categoryCounts.set(cat, 0);

  const combinedSentimentCounts = new Map<SentimentLabel, number>();
  const humanSentimentCounts = new Map<SentimentLabel, number>();
  const aiSentimentCounts = new Map<SentimentLabel, number>();
  for (const s of SENTIMENTS) {
    combinedSentimentCounts.set(s, 0);
    humanSentimentCounts.set(s, 0);
    aiSentimentCounts.set(s, 0);
  }

  let humanFeedbackCount = 0;
  let aiEvaluatedCount = 0;
  let outOfScopeCount = 0;
  let totalLatencyMs = 0;
  let latencyRepliesCount = 0;
  const recentFeedbackComments: Array<{
    conversationId: string;
    conversationTitle: string;
    messageId: string;
    sentiment: SentimentLabel;
    comment: string;
    submittedAt: string;
  }> = [];

  const stageTotals = new Map<
    TokenStage,
    { inputTokens: number; outputTokens: number; totalTokens: number; costUsd: number; calls: number }
  >();
  for (const st of STAGES) {
    stageTotals.set(st, { inputTokens: 0, outputTokens: 0, totalTokens: 0, costUsd: 0, calls: 0 });
  }

  const dailyMap = new Map<
    string,
    { date: string; tokens: number; costUsd: number; queries: number }
  >();

  for (const conv of conversations) {
    for (const msg of conv.messages) {
      if (msg.role === 'user') {
        totalQueries += 1;
        const cat = msg.category || conv.primaryCategory || 'Others';
        categoryCounts.set(cat, (categoryCounts.get(cat) || 0) + 1);

        const dayKey = msg.createdAt.slice(0, 10);
        const day = dailyMap.get(dayKey) || { date: dayKey, tokens: 0, costUsd: 0, queries: 0 };
        day.queries += 1;
        dailyMap.set(dayKey, day);
      }

      if (msg.role === 'assistant') {
        totalResponses += 1;

        if (msg.outOfScope) {
          outOfScopeCount += 1;
        }

        if (msg.usage) {
          totalInputTokens += msg.usage.inputTokens;
          totalOutputTokens += msg.usage.outputTokens;
          totalCostUsd += msg.usage.costUsd;

          const msgLatency = msg.usage.stages.reduce((s, st) => s + (st.latencyMs || 0), 0);
          if (msgLatency > 0) {
            totalLatencyMs += msgLatency;
            latencyRepliesCount += 1;
          }

          const dayKey = msg.createdAt.slice(0, 10);
          const day = dailyMap.get(dayKey) || { date: dayKey, tokens: 0, costUsd: 0, queries: 0 };
          day.tokens += msg.usage.totalTokens;
          day.costUsd = Number((day.costUsd + msg.usage.costUsd).toFixed(8));
          dailyMap.set(dayKey, day);

          for (const st of msg.usage.stages) {
            const current = stageTotals.get(st.stage) || {
              inputTokens: 0,
              outputTokens: 0,
              totalTokens: 0,
              costUsd: 0,
              calls: 0,
            };
            current.inputTokens += st.inputTokens;
            current.outputTokens += st.outputTokens;
            current.totalTokens += st.totalTokens;
            current.costUsd = Number((current.costUsd + st.costUsd).toFixed(8));
            current.calls += 1;
            stageTotals.set(st.stage, current);
          }
        }

        // Track Human Provided and AI Evaluated separately (never conflated!)
        if (msg.feedback) {
          humanFeedbackCount += 1;
          if (msg.feedback.comment && msg.feedback.comment.trim()) {
            recentFeedbackComments.push({
              conversationId: conv.id,
              conversationTitle: conv.title,
              messageId: msg.id,
              sentiment: msg.feedback.sentiment,
              comment: msg.feedback.comment.trim(),
              submittedAt: msg.feedback.submittedAt,
            });
          }
          humanSentimentCounts.set(
            msg.feedback.sentiment,
            (humanSentimentCounts.get(msg.feedback.sentiment) || 0) + 1
          );
          combinedSentimentCounts.set(
            msg.feedback.sentiment,
            (combinedSentimentCounts.get(msg.feedback.sentiment) || 0) + 1
          );
        } else if (msg.aiSentiment) {
          aiEvaluatedCount += 1;
          combinedSentimentCounts.set(
            msg.aiSentiment.sentiment,
            (combinedSentimentCounts.get(msg.aiSentiment.sentiment) || 0) + 1
          );
        }

        if (msg.aiSentiment) {
          aiSentimentCounts.set(
            msg.aiSentiment.sentiment,
            (aiSentimentCounts.get(msg.aiSentiment.sentiment) || 0) + 1
          );
        }
      }
    }
  }

  const totalTokens = totalInputTokens + totalOutputTokens;
  const totalFeedbackSource = humanFeedbackCount + aiEvaluatedCount;

  const questionTypes = CATEGORIES.map((category) => {
    const count = categoryCounts.get(category) || 0;
    return {
      category,
      count,
      percentage: totalQueries > 0 ? Math.round((count / totalQueries) * 100) : 0,
    };
  }).sort((a, b) => b.count - a.count);

  const sentimentDistribution = SENTIMENTS.map((sentiment) => {
    const count = combinedSentimentCounts.get(sentiment) || 0;
    return {
      sentiment,
      count,
      percentage: totalFeedbackSource > 0 ? Math.round((count / totalFeedbackSource) * 100) : 0,
    };
  });

  const feedbackSourceBreakdown = [
    {
      source: 'Human Provided' as const,
      count: humanFeedbackCount,
      percentage:
        totalFeedbackSource > 0 ? Math.round((humanFeedbackCount / totalFeedbackSource) * 100) : 0,
      sentiments: {
        Happy: humanSentimentCounts.get('Happy') || 0,
        Neutral: humanSentimentCounts.get('Neutral') || 0,
        'Not happy': humanSentimentCounts.get('Not happy') || 0,
      },
    },
    {
      source: 'AI Evaluated' as const,
      count: aiEvaluatedCount,
      percentage:
        totalFeedbackSource > 0 ? Math.round((aiEvaluatedCount / totalFeedbackSource) * 100) : 0,
      sentiments: {
        Happy: aiSentimentCounts.get('Happy') || 0,
        Neutral: aiSentimentCounts.get('Neutral') || 0,
        'Not happy': aiSentimentCounts.get('Not happy') || 0,
      },
    },
  ];

  const trend = [...dailyMap.values()].sort((a, b) => a.date.localeCompare(b.date));

  const stageBreakdown = STAGES.map((stage) => {
    const stats = stageTotals.get(stage)!;
    return {
      stage,
      ...stats,
      percentage: totalTokens > 0 ? Math.round((stats.totalTokens / totalTokens) * 100) : 0,
    };
  }).filter((s) => s.calls > 0);

  const recentConversations = conversations.slice(0, 50).map((c) => {
    const firstUserMsg = c.messages.find((m) => m.role === 'user');
    const resolvedSource = c.latestHumanFeedback
      ? 'Human Provided'
      : c.latestAiSentiment
        ? 'AI Evaluated'
        : 'AI Evaluated';
    const resolvedSentiment =
      c.latestHumanFeedback?.sentiment || c.latestAiSentiment?.sentiment || 'Neutral';

    return {
      id: c.id,
      title: c.title,
      sampleQuestion: firstUserMsg?.content || c.lastMessagePreview || c.title,
      category: c.primaryCategory,
      feedback: resolvedSentiment,
      sentimentSource: c.messages.some((m) => m.role === 'assistant') ? resolvedSource : null,
      humanFeedback: c.latestHumanFeedback?.sentiment || null,
      aiSentiment: c.latestAiSentiment?.sentiment || null,
      queryCount: c.queryCount,
      inputTokens: c.totalInputTokens,
      outputTokens: c.totalOutputTokens,
      totalTokens: c.totalTokens,
      costUsd: c.totalCostUsd,
      updatedAt: c.updatedAt,
      hasResume: c.messages.some((m) => Boolean(m.attachment)),
    };
  });

  recentFeedbackComments.sort(
    (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
  );

  res.json({
    range,
    pricing: MODEL_PRICING,
    kpis: {
      totalConversations: conversations.length,
      totalQueries,
      totalResponses,
      totalInputTokens,
      totalOutputTokens,
      totalTokens,
      estimatedCostUsd: Number(totalCostUsd.toFixed(8)),
      humanFeedbackCount,
      aiEvaluatedCount,
      avgLatencyMs: latencyRepliesCount > 0 ? Math.round(totalLatencyMs / latencyRepliesCount) : 0,
      outOfScopeCount,
      savedJobsCount: (await listSavedJobs()).length,
    },
    questionTypes,
    sentimentDistribution,
    feedbackSourceBreakdown,
    trend,
    stageBreakdown,
    recentFeedbackComments: recentFeedbackComments.slice(0, 20),
    recentConversations,
  });
}));
